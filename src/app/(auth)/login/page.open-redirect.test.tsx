/**
 * Auth flow audit (2026-12-17) — LoginContent tự chuyển hướng khi đã đăng nhập
 * bằng `router.replace(redirect)`; trước đây lấy thẳng từ query, KHÔNG sanitize
 * (src/app/(auth)/login/page.tsx) – đã sửa: effect của page giờ cũng
 * sanitize như LoginForm.
 * Test hồi quy cho bản sửa auth (nhánh fix/auth-flow).
 */
import { render, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { TestWrapper } from "@/__tests__/test-wrapper";

const replace = vi.fn();
let search = "";

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace,
    refresh: vi.fn(),
    back: vi.fn(),
    forward: vi.fn(),
    prefetch: vi.fn(),
  }),
  useSearchParams: () => new URLSearchParams(search),
}));

vi.mock("@/features/auth", async () => {
  const actual = await vi.importActual<typeof import("@/features/auth")>("@/features/auth");
  return {
    ...actual,
    useLoginMutation: () => ({ mutate: vi.fn(), isPending: false, isError: false, error: null }),
  };
});

import DangNhapPage from "./page";
import { useAuthStore } from "@/stores/auth.store";

function renderPage() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <TestWrapper>
        <DangNhapPage />
      </TestWrapper>
    </QueryClientProvider>,
  );
}

describe("Trang /login – redirect khi đã đăng nhập", () => {
  beforeEach(() => {
    replace.mockClear();
    window.localStorage.setItem("fs_access_token", "header.payload.sig");
    useAuthStore.getState().setUser({ id: "1", email: "buyer@test.local", role: "BUYER" });
  });

  it.each(["https://evil.com", "//evil.com", "/\\evil.com"])(
    "?redirect=%s → KHÔNG được điều hướng ra ngoài",
    async (bad) => {
      search = `redirect=${encodeURIComponent(bad)}`;
      renderPage();
      await waitFor(() => expect(replace).toHaveBeenCalled());
      expect(replace).not.toHaveBeenCalledWith(bad);
      expect(replace).toHaveBeenCalledWith("/");
    },
  );

  it("?redirect=/cart hợp lệ → về /cart", async () => {
    search = "redirect=%2Fcart";
    renderPage();
    await waitFor(() => expect(replace).toHaveBeenCalledWith("/cart"));
  });
});

function fakeJwt(expSeconds: number): string {
  const enc = (o: object) => btoa(JSON.stringify(o)).replace(/=+$/, "");
  return `${enc({ alg: "HS256" })}.${enc({ sub: "buyer@test.local", authorities: ["ROLE_BUYER"], exp: expSeconds })}.sig`;
}

// Auth audit 2026-12-17 (ca 4b): proxy đá /orders → /login vì cookie hết hạn.
// Trang login KHÔNG được router.replace('/orders') ngay (proxy lại đá về) mà
// phải refresh trước; refresh hỏng → reset store, ở lại /login.
describe("Trang /login – access token hết hạn", () => {
  beforeEach(() => {
    replace.mockClear();
    search = "redirect=%2Forders";
    window.localStorage.setItem("fs_access_token", fakeJwt(Math.floor(Date.now() / 1000) - 60));
    window.localStorage.setItem("fs_refresh_token", "rt-1");
    useAuthStore.getState().setUser({ id: "1", email: "buyer@test.local", role: "BUYER" });
  });

  it("refresh thành công → mới chuyển về redirect", async () => {
    globalThis.fetch = vi.fn(async () =>
      new Response(
        JSON.stringify({ data: { accessToken: fakeJwt(Math.floor(Date.now() / 1000) + 3600), refreshToken: "rt-2" } }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      ),
    ) as unknown as typeof fetch;

    renderPage();
    await waitFor(() => expect(replace).toHaveBeenCalledWith("/orders"));
    expect(window.localStorage.getItem("fs_refresh_token")).toBe("rt-2");
  });

  it("refresh thất bại → reset store, không chuyển trang", async () => {
    globalThis.fetch = vi.fn(async () =>
      new Response(JSON.stringify({ code: "AUTH_401_REFRESH_TOKEN" }), { status: 401 }),
    ) as unknown as typeof fetch;

    renderPage();
    await waitFor(() => expect(useAuthStore.getState().user).toBeNull());
    expect(replace).not.toHaveBeenCalled();
  });
});
