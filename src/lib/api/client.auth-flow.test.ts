/**
 * Auth flow audit (2026-12-17) — apiFetch 401 → refresh → retry.
 *
 * Ban đầu viết để ĐỎ làm bằng chứng kiểm thử auth; nay là test hồi quy
 * cho bản sửa trên nhánh fix/auth-flow.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const API = "http://localhost:8080";

type FetchInit = { headers?: Record<string, string>; body?: string; method?: string };

function json(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function authHeader(init?: FetchInit): string | undefined {
  return init?.headers?.Authorization;
}

function deferred<T>() {
  let resolve!: (v: T) => void;
  const promise = new Promise<T>((r) => {
    resolve = r;
  });
  return { promise, resolve };
}

async function load() {
  const client = await import("./client");
  const { useAuthStore } = await import("@/stores/auth.store");
  return { client, useAuthStore };
}

function refreshCalls(fetchMock: ReturnType<typeof vi.fn>): number {
  return fetchMock.mock.calls.filter(([url]) =>
    String(url).includes("/auth/refresh-token"),
  ).length;
}

const ORIGINAL_LOCATION = window.location;
let locationMock: {
  href: string;
  pathname: string;
  search: string;
  origin: string;
  assign: ReturnType<typeof vi.fn>;
  replace: ReturnType<typeof vi.fn>;
};

beforeEach(() => {
  vi.resetModules();
  process.env.NEXT_PUBLIC_API_URL = API;
  window.localStorage.clear();
  document.cookie = "access_token=; Path=/; Max-Age=0";
  locationMock = {
    href: "http://localhost:3000/orders",
    pathname: "/orders",
    search: "",
    origin: "http://localhost:3000",
    assign: vi.fn(),
    replace: vi.fn(),
  };
  Object.defineProperty(window, "location", {
    configurable: true,
    writable: true,
    value: locationMock,
  });
});

afterEach(() => {
  Object.defineProperty(window, "location", {
    configurable: true,
    writable: true,
    value: ORIGINAL_LOCATION,
  });
});

describe("apiFetch – refresh song song", () => {
  it("3 request 401 cùng lúc → chỉ 1 lần gọi refresh-token, cả 3 retry bằng token mới", async () => {
    const { client } = await load();
    client.setAccessToken("old-access");
    client.setRefreshToken("rt-1");

    const fetchMock = vi.fn(async (url: string, init?: FetchInit) => {
      if (url.includes("/auth/refresh-token")) {
        await new Promise((r) => setTimeout(r, 10));
        return json(200, { data: { accessToken: "new-access", refreshToken: "rt-2" } });
      }
      if (authHeader(init) === "Bearer new-access") return json(200, { data: url });
      return json(401, { code: "UNAUTHORIZED" });
    });
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const results = await Promise.all([
      client.apiFetch<string>("/api/v1/cart"),
      client.apiFetch<string>("/api/v1/orders"),
      client.apiFetch<string>("/api/v1/users/me"),
    ]);

    expect(results).toHaveLength(3);
    expect(refreshCalls(fetchMock)).toBe(1);
    expect(client.getRefreshToken()).toBe("rt-2");
  });

  it("401 về SAU khi refresh khác đã xong (request gửi bằng token cũ) → không refresh lần 2", async () => {
    const { client } = await load();
    client.setAccessToken("old-access");
    client.setRefreshToken("rt-1");

    const slowB = deferred<Response>();
    let refreshCount = 0;
    const fetchMock = vi.fn(async (url: string, init?: FetchInit) => {
      if (url.includes("/auth/refresh-token")) {
        refreshCount += 1;
        return json(200, {
          data: { accessToken: `new-access-${refreshCount}`, refreshToken: `rt-${refreshCount + 1}` },
        });
      }
      const auth = authHeader(init);
      if (url.includes("/slow") && auth === "Bearer old-access") return slowB.promise;
      if (auth?.startsWith("Bearer new-access")) return json(200, { data: "ok" });
      return json(401, { code: "UNAUTHORIZED" });
    });
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    // B gửi đi bằng token cũ, phản hồi chậm
    const pB = client.apiFetch<string>("/api/v1/slow");
    // A gặp 401 → refresh xong
    await client.apiFetch<string>("/api/v1/fast");
    expect(refreshCount).toBe(1);
    // Giờ B mới nhận 401 (do token cũ)
    slowB.resolve(json(401, { code: "UNAUTHORIZED" }));
    await pB;

    // Kỳ vọng: B nhận ra token đã đổi → retry bằng token hiện tại, không xoay refresh lần 2
    expect(refreshCalls(fetchMock)).toBe(1);
  });
});

describe("apiFetch – refresh throw / retry 1 lần / bỏ qua /auth/*", () => {
  it("refresh-token bị lỗi mạng (fetch throw) → isRefreshing không kẹt: lần 401 sau vẫn gọi refresh", async () => {
    const { client } = await load();
    client.setAccessToken("old-access");
    client.setRefreshToken("rt-1");

    let refreshAttempt = 0;
    const fetchMock = vi.fn(async (url: string, init?: FetchInit) => {
      if (url.includes("/auth/refresh-token")) {
        refreshAttempt += 1;
        if (refreshAttempt === 1) throw new TypeError("Failed to fetch");
        return json(200, { data: { accessToken: "new-access", refreshToken: "rt-2" } });
      }
      if (authHeader(init) === "Bearer new-access") return json(200, { data: "ok" });
      return json(401, { code: "UNAUTHORIZED" });
    });
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    await expect(client.apiFetch("/api/v1/cart")).rejects.toMatchObject({ status: 401 });

    // Đăng nhập lại (token mới) rồi gặp 401 lần nữa → phải refresh được, không treo
    client.setAccessToken("old-access-2");
    client.setRefreshToken("rt-x");
    const result = await Promise.race([
      client.apiFetch<string>("/api/v1/cart"),
      new Promise((_, rej) => setTimeout(() => rej(new Error("TREO: subscriber không được resolve")), 500)),
    ]);
    expect(result).toBe("ok");
    expect(refreshAttempt).toBe(2);
  });

  it("retry sau refresh vẫn 401 → ném ApiError 401, chỉ retry đúng 1 lần (không vòng lặp)", async () => {
    const { client } = await load();
    client.setAccessToken("old-access");
    client.setRefreshToken("rt-1");

    const fetchMock = vi.fn(async (url: string) => {
      if (url.includes("/auth/refresh-token")) {
        return json(200, { data: { accessToken: "new-access", refreshToken: "rt-2" } });
      }
      return json(401, { code: "UNAUTHORIZED" });
    });
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    await expect(client.apiFetch("/api/v1/orders")).rejects.toMatchObject({ status: 401 });
    // gốc + refresh + 1 retry
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it.each(["/api/v1/auth/login", "/api/v1/auth/refresh-token"])(
    "401 ở %s → không tự gọi refresh",
    async (path) => {
      const { client } = await load();
      client.setAccessToken("old-access");
      client.setRefreshToken("rt-1");
      const fetchMock = vi.fn(async () => json(401, { code: "AUTH_401" }));
      globalThis.fetch = fetchMock as unknown as typeof fetch;

      await expect(client.apiFetch(path, { method: "POST", json: {} })).rejects.toMatchObject({
        status: 401,
      });
      expect(fetchMock).toHaveBeenCalledTimes(1);
      expect(client.getRefreshToken()).toBe("rt-1");
    },
  );
});

describe("apiFetch – cookie access_token sau refresh", () => {
  it("refresh thành công → cookie access_token = token mới (cho proxy/Server Component)", async () => {
    const { client } = await load();
    client.setAccessToken("old-access");
    client.setRefreshToken("rt-1");
    const fetchMock = vi.fn(async (url: string, init?: FetchInit) => {
      if (url.includes("/auth/refresh-token")) {
        return json(200, { data: { accessToken: "new-access", refreshToken: "rt-2" } });
      }
      if (authHeader(init) === "Bearer new-access") return json(200, { data: "ok" });
      return json(401, {});
    });
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    await client.apiFetch("/api/v1/orders");
    expect(document.cookie).toContain("access_token=new-access");
  });
});

describe("apiFetch – refresh thất bại", () => {
  async function failRefresh() {
    const { client, useAuthStore } = await load();
    useAuthStore.getState().setUser({ id: "1", email: "buyer@test.local", role: "BUYER" });
    client.setAccessToken("old-access");
    client.setRefreshToken("revoked-rt");
    const fetchMock = vi.fn(async (url: string) => {
      if (url.includes("/auth/refresh-token")) {
        return json(401, { code: "AUTH_401_REFRESH_TOKEN" });
      }
      return json(401, { code: "UNAUTHORIZED" });
    });
    globalThis.fetch = fetchMock as unknown as typeof fetch;
    await expect(client.apiFetch("/api/v1/orders")).rejects.toMatchObject({ status: 401 });
    return { client, useAuthStore, fetchMock };
  }

  it("xoá access + refresh token + cookie", async () => {
    const { client } = await failRefresh();
    expect(client.getAccessToken()).toBeNull();
    expect(client.getRefreshToken()).toBeNull();
    expect(document.cookie).not.toContain("access_token=old-access");
  });

  // lib/ không được import stores/ (layer-convention) → client phát sự kiện
  // SESSION_EXPIRED_EVENT; SessionExpiryListener (providers/) reset store +
  // chuyển /login?redirect=… (xem SessionExpiryListener.test.tsx).
  it("phát sự kiện session-expired đúng 1 lần khi refresh thất bại (dù nhiều request cùng 401)", async () => {
    const handler = vi.fn();
    window.addEventListener("fs:session-expired", handler);
    try {
      const { client } = await load();
      client.setAccessToken("old-access");
      client.setRefreshToken("revoked-rt");
      globalThis.fetch = vi.fn(async (url: string) =>
        url.includes("/auth/refresh-token")
          ? json(401, { code: "AUTH_401_REFRESH_TOKEN" })
          : json(401, { code: "UNAUTHORIZED" }),
      ) as unknown as typeof fetch;

      await Promise.allSettled([
        client.apiFetch("/api/v1/orders"),
        client.apiFetch("/api/v1/cart"),
      ]);
      expect(handler).toHaveBeenCalledTimes(1);
    } finally {
      window.removeEventListener("fs:session-expired", handler);
    }
  });

  it("KHÔNG phát session-expired khi khách chưa đăng nhập (không có refresh token)", async () => {
    const handler = vi.fn();
    window.addEventListener("fs:session-expired", handler);
    try {
      const { client } = await load();
      const fetchMock = vi.fn(async () => json(401, { code: "UNAUTHORIZED" }));
      globalThis.fetch = fetchMock as unknown as typeof fetch;
      await expect(client.apiFetch("/api/v1/orders")).rejects.toMatchObject({ status: 401 });
      expect(handler).not.toHaveBeenCalled();
      expect(fetchMock).toHaveBeenCalledTimes(1);
    } finally {
      window.removeEventListener("fs:session-expired", handler);
    }
  });
});

describe("requestNewAccessToken – single-flight", () => {
  it("2 nơi gọi đồng thời (vd SessionCookieBridge + trang /login) → chỉ 1 request refresh-token", async () => {
    const { client } = await load();
    client.setRefreshToken("rt-1");
    const fetchMock = vi.fn(async () => {
      await new Promise((r) => setTimeout(r, 10));
      return json(200, { data: { accessToken: "new-access", refreshToken: "rt-2" } });
    });
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const [a, b] = await Promise.all([
      client.requestNewAccessToken(),
      client.requestNewAccessToken(),
    ]);
    expect(a).toBe("new-access");
    expect(b).toBe("new-access");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});

// BE-7 (xoay vòng nguyên tử): 2 tab refresh cùng lúc → tab thua nhận 401.
// localStorage dùng chung → tab thua KHÔNG được xoá token mới mà tab thắng vừa
// lưu, cũng không phát session-expired; dùng token hiện tại để gọi lại.
describe("apiFetch – 2 tab cùng refresh (tab này thua)", () => {
  it("refresh 401 nhưng tab khác đã xoay token → giữ token mới, retry thành công, không session-expired", async () => {
    const handler = vi.fn();
    window.addEventListener("fs:session-expired", handler);
    try {
      const { client } = await load();
      client.setAccessToken("old-access");
      client.setRefreshToken("rt-1");

      const fetchMock = vi.fn(async (url: string, init?: FetchInit) => {
        if (url.includes("/auth/refresh-token")) {
          // Tab kia thắng race: lưu cặp token mới vào localStorage dùng chung
          window.localStorage.setItem("fs_access_token", "other-tab-access");
          window.localStorage.setItem("fs_refresh_token", "rt-2");
          return json(401, { code: "AUTH_401_REFRESH_TOKEN" });
        }
        if (authHeader(init) === "Bearer other-tab-access") return json(200, { data: "ok" });
        return json(401, { code: "UNAUTHORIZED" });
      });
      globalThis.fetch = fetchMock as unknown as typeof fetch;

      await expect(client.apiFetch<string>("/api/v1/orders")).resolves.toBe("ok");
      expect(client.getAccessToken()).toBe("other-tab-access");
      expect(client.getRefreshToken()).toBe("rt-2");
      expect(handler).not.toHaveBeenCalled();
    } finally {
      window.removeEventListener("fs:session-expired", handler);
    }
  });

  it("refresh 401 và refresh token KHÔNG đổi → vẫn coi là hết phiên (xoá token + session-expired)", async () => {
    const handler = vi.fn();
    window.addEventListener("fs:session-expired", handler);
    try {
      const { client } = await load();
      client.setAccessToken("old-access");
      client.setRefreshToken("rt-1");
      globalThis.fetch = vi.fn(async (url: string) =>
        url.includes("/auth/refresh-token")
          ? json(401, { code: "AUTH_401_REFRESH_TOKEN" })
          : json(401, { code: "UNAUTHORIZED" }),
      ) as unknown as typeof fetch;

      await expect(client.apiFetch("/api/v1/orders")).rejects.toMatchObject({ status: 401 });
      expect(client.getRefreshToken()).toBeNull();
      expect(handler).toHaveBeenCalledTimes(1);
    } finally {
      window.removeEventListener("fs:session-expired", handler);
    }
  });
});

// Race thật trên trình duyệt (BE-7 đã deploy): tab thua nhận 401 TRƯỚC khi tab
// thắng kịp lưu refresh token mới → onRefreshFailed không thấy token đổi và
// xoá phiên của cả 2 tab. Xếp hàng refresh giữa các tab bằng Web Locks.
describe("requestNewAccessToken – xếp hàng giữa các tab (Web Locks)", () => {
  const ORIGINAL_LOCKS = Object.getOwnPropertyDescriptor(navigator, "locks");

  function installFakeLocks() {
    const queues = new Map<string, Promise<unknown>>();
    const locks = {
      request: (name: string, cb: () => unknown) => {
        const prev = queues.get(name) ?? Promise.resolve();
        const run = prev.then(() => cb());
        queues.set(name, run.catch(() => undefined));
        return run;
      },
    };
    Object.defineProperty(navigator, "locks", { configurable: true, value: locks });
    return locks;
  }

  afterEach(() => {
    if (ORIGINAL_LOCKS) Object.defineProperty(navigator, "locks", ORIGINAL_LOCKS);
    else delete (navigator as unknown as { locks?: unknown }).locks;
  });

  it("tab khác đang refresh và đã xoay token → tab này dùng token mới, KHÔNG gọi refresh-token", async () => {
    const locks = installFakeLocks();
    const handler = vi.fn();
    window.addEventListener("fs:session-expired", handler);
    try {
      const { client } = await load();
      client.setAccessToken("expired-access");
      client.setRefreshToken("rt-1");
      const fetchMock = vi.fn(async () => json(401, { code: "AUTH_401_REFRESH_TOKEN" }));
      globalThis.fetch = fetchMock as unknown as typeof fetch;

      // Tab kia giữ lock trước, xoay token xong mới nhả
      const otherTab = locks.request("fs-auth-refresh", async () => {
        await new Promise((r) => setTimeout(r, 10));
        window.localStorage.setItem("fs_access_token", "other-tab-access");
        window.localStorage.setItem("fs_refresh_token", "rt-2");
      });

      const token = await client.requestNewAccessToken();
      await otherTab;
      expect(token).toBe("other-tab-access");
      expect(refreshCalls(fetchMock)).toBe(0);
      expect(client.getRefreshToken()).toBe("rt-2");
      expect(handler).not.toHaveBeenCalled();
    } finally {
      window.removeEventListener("fs:session-expired", handler);
    }
  });

  it("có Web Locks nhưng không tab nào xoay token → vẫn refresh bình thường", async () => {
    installFakeLocks();
    const { client } = await load();
    client.setRefreshToken("rt-1");
    const fetchMock = vi.fn(async () =>
      json(200, { data: { accessToken: "new-access", refreshToken: "rt-2" } }),
    );
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    await expect(client.requestNewAccessToken()).resolves.toBe("new-access");
    expect(refreshCalls(fetchMock)).toBe(1);
    expect(client.getRefreshToken()).toBe("rt-2");
  });
});
