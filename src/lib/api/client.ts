import { COOKIE_KEYS, STORAGE_KEYS } from "@/lib/constants";

/**
 * Lớp lỗi chuẩn hoá cho mọi API call.
 * Tránh ném Error thuần – mang theo status, code, message có cấu trúc
 * để component dễ rẽ nhánh (rule §7).
 */
export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details?: unknown;

  constructor(params: {
    status: number;
    code: string;
    message: string;
    details?: unknown;
  }) {
    super(params.message);
    this.name = "ApiError";
    this.status = params.status;
    this.code = params.code;
    this.details = params.details;
  }

  /**
   * Custom toString để console.error({ error }) in ra thông tin thay vì
   * '[object Error]'. Format: '[ApiError <code> <status>]: <message>'.
   *
   * Lý do: khi code gọi `console.error("[ctx]", { error, vars })` mà error
   * là Error instance, DevTools gọi .toString() để format. Mặc định của
   * Error class chỉ trả '[object Error]' → mất hết context debug. Override
   * để grep-able theo code+status.
   */
  toString(): string {
    return `[ApiError ${this.code} ${this.status}]: ${this.message}`;
  }
}

/** Đọc JWT từ localStorage (client-only). */
export function getAccessToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN);
}

/** Ghi JWT vào cả localStorage và cookie (để SSR/middleware đọc được). */
export function setAccessToken(token: string): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEYS.ACCESS_TOKEN, token);
  // Cookie không HttpOnly: chỉ dùng cho Next.js middleware đọc phân quyền.
  // Server KHÔNG tin cookie này để xác thực – backend vẫn kiểm tra Bearer.
  document.cookie = `${COOKIE_KEYS.ACCESS_TOKEN}=${encodeURIComponent(
    token
  )}; Path=/; SameSite=Lax; Max-Age=86400`;
}

/** Xoá token khỏi cả localStorage lẫn cookie. */
export function clearAccessToken(): void {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(STORAGE_KEYS.ACCESS_TOKEN);
  document.cookie = `${COOKIE_KEYS.ACCESS_TOKEN}=; Path=/; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT`;
}

/** Refresh token – lưu localStorage đồng bộ cùng access_token */
export function getRefreshToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(STORAGE_KEYS.REFRESH_TOKEN);
}

export function setRefreshToken(token: string): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEYS.REFRESH_TOKEN, token);
}

export function clearRefreshToken(): void {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(STORAGE_KEYS.REFRESH_TOKEN);
}

import {
  getMockServerTime,
  getMockSlots,
  mockFlashSaleItems,
  mockUpcomingItems,
  handleMockBuyNow,
  getMockAdminDashboard,
  mockAdminCampaigns,
  getMockRealtimeMonitoringData,
} from "@/lib/mocks";
import type {
  FlashSaleSlot,
  FlashSaleItem,
  BuyNowRequest,
  BuyNowResponse,
} from "@/types/flash-sale";
import type {
  AdminDashboardData,
  AdminCampaign,
  AdminCampaignFormData,
  AdminRealtimeMonitorData,
} from "@/types/admin";
import type { ServerTimeResponse } from "@/types/api";

/** Lấy User ID tạm thời cho header X-User-Id theo quy ước đồ án (an toàn với SSR) */
export function getCurrentUserId(): string {
  if (typeof window === "undefined") {
    return "1001";
  }
  try {
    const saved = window.localStorage.getItem("fs_mock_user_id");
    return saved || "1001";
  } catch {
    // Bỏ qua lỗi truy cập localStorage (chế độ ẩn danh, restricted iframe hoặc cookie disabled)
    return "1001";
  }
}

/** Đặt User ID tạm thời để kiểm thử (chỉ chạy phía client) */
export function setMockUserId(userId: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem("fs_mock_user_id", userId);
  } catch {
    // Bỏ qua lỗi ghi localStorage phía client
  }
}

/** Kiểm tra chế độ Mock data (chỉ bật khi NEXT_PUBLIC_USE_MOCKS === "true" hoặc NEXT_PUBLIC_USE_MOCK === "true") */
export function isMockMode(): boolean {
  return (
    process.env.NEXT_PUBLIC_USE_MOCKS === "true" ||
    process.env.NEXT_PUBLIC_USE_MOCK === "true"
  );
}

export type ApiFetchOptions = Omit<RequestInit, "body"> & {
  /** Query params (sẽ stringify an toàn). */
  query?: Record<string, string | number | boolean | undefined | null>;
  /** JSON body – sẽ được JSON.stringify. */
  json?: unknown;
  /** Raw body (FormData, Blob, etc.) khi không dùng JSON */
  body?: BodyInit | null;
  /** Bỏ qua refresh khi 401 (mặc định: cho phép). */
  withAuth?: boolean;
  /** Tự retry khi 5xx (mặc định: 0). */
  retries?: number;
  /** Bỏ qua mock data ngay cả khi mock mode đang bật */
  skipMock?: boolean;
  /**
   * Nhận `timestamp` (ISO, giờ server) của envelope khi request thành công —
   * dùng tính offset đồng hồ server (docs/CLAUDE.md §8.1). Không gọi nếu thiếu.
   */
  onServerTime?: (serverTime: string) => void;
};

interface BackendEnvelope<T> {
  success?: boolean;
  data?: T;
  message?: string;
  code?: string;
  error?: { code?: string; message?: string; details?: unknown };
  // Một số backend trả thẳng object
  [k: string]: unknown;
}

/** Lấy base URL – chấp nhận cả absolute (http://...) và relative (/api/v1).
 *
 * - Absolute (vd `http://localhost:8080`, `https://api.example.com`):
 *   dev mode hoặc khi FE cùng origin với backend, gọi thẳng tới backend.
 * - Relative (vd `/api/v1`, `""`):
 *   production với Nginx reverse proxy: buildUrl() tự ghép với
 *   `window.location.origin` để tạo absolute URL.
 *   Khi không có `window` (SSR/Node), trả về `""` và để buildUrl()
 *   ném lỗi có thông báo rõ ràng.
 */
function getBaseUrl(): string {
  const raw = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8080";
  return raw.replace(/\/$/, "");
}

/** True nếu chuỗi là absolute URL (có scheme http:// hoặc https://). */
function isAbsoluteUrl(value: string): boolean {
  return /^https?:\/\//i.test(value);
}

function buildUrl(path: string, query?: ApiFetchOptions["query"]): string {
  const base = getBaseUrl();
  // Backend Spring Boot uses /api/v1 prefix for all endpoints
  // (rule flash-sale-b2c-api). Prepend it unless caller already included.
  const cleanPath = path.startsWith("/") ? path : `/${path}`;
  const withVersion = cleanPath.startsWith("/api/") || cleanPath.startsWith("/api/v")
    ? cleanPath
    : `/api/v1${cleanPath}`;

  // Nếu base rỗng hoặc relative (vd "/api/v1", ""), ghép với
  // window.location.origin để tạo absolute URL. Yêu cầu môi trường
  // client (window có sẵn). Nếu gọi từ server, ném lỗi rõ ràng.
  let fullBase: string;
  if (!base || !isAbsoluteUrl(base)) {
    if (typeof window === "undefined") {
      throw new Error(
        "buildUrl: NEXT_PUBLIC_API_URL is relative but called from a " +
        "server context. Use an absolute URL (e.g. https://api.example.com) " +
        "for SSR, or call apiFetch from a Client Component."
      );
    }
    fullBase = window.location.origin;
  } else {
    fullBase = base;
  }

  // Khử trùng lặp: nếu fullBase đã chứa đuôi /api hoặc /api/v1 (do NEXT_PUBLIC_API_URL cấu hình thừa),
  // ta bỏ đuôi này để tránh bị lặp thành /api/v1/api/v1/...
  const sanitizedBase = fullBase.replace(/\/api(\/v\d+)?$/, "");
  const url = new URL(`${sanitizedBase}${withVersion}`);
  if (query) {
    for (const [k, v] of Object.entries(query)) {
      if (v === undefined || v === null) continue;
      url.searchParams.set(k, String(v));
    }
  }
  return url.toString();
}

function delay(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

/**
 * Sự kiện phát trên `window` khi phiên đăng nhập hết hiệu lực (có refresh
 * token nhưng refresh thất bại). `lib/` không được import `stores/`
 * (layer-convention) nên việc reset auth store + chuyển /login do
 * `providers/SessionExpiryListener` đảm nhận.
 */
export const SESSION_EXPIRED_EVENT = "fs:session-expired";

/** Refresh đang chạy – mọi nơi gọi cùng lúc dùng chung 1 promise (single-flight). */
let refreshInFlight: Promise<string | null> | null = null;

/**
 * requestNewAccessToken – gọi POST /api/v1/auth/refresh-token
 * Cập nhật access_token và refresh_token mới vào localStorage (+ cookie).
 * Trả về access token mới hoặc null nếu thất bại.
 *
 * Single-flight: apiFetch, SessionCookieBridge, trang /login có thể gọi cùng
 * lúc → chỉ 1 request, tránh dùng một refresh token 2 lần (BE xoay vòng).
 */
export function requestNewAccessToken(): Promise<string | null> {
  if (!refreshInFlight) {
    refreshInFlight = refreshAccessToken().finally(() => {
      refreshInFlight = null;
    });
  }
  return refreshInFlight;
}

const REFRESH_LOCK_NAME = "fs-auth-refresh";

/**
 * Xếp hàng refresh giữa các tab cùng origin (localStorage dùng chung).
 * Trình duyệt không có Web Locks → chạy thẳng (single-flight trong tab vẫn áp dụng).
 */
function withCrossTabRefreshLock<T>(fn: () => T | Promise<T>): Promise<T> {
  const locks = typeof navigator !== "undefined" ? navigator.locks : undefined;
  if (!locks?.request) return Promise.resolve().then(fn);
  return locks.request(REFRESH_LOCK_NAME, () => fn()) as Promise<T>;
}

async function refreshAccessToken(): Promise<string | null> {
  const refreshToken = getRefreshToken();
  if (!refreshToken) {
    clearAccessToken();
    clearRefreshToken();
    return null;
  }

  const token = await withCrossTabRefreshLock(() => {
    // Chờ lock xong, tab khác có thể đã xoay token (BE-7 chỉ cho 1 lần dùng
    // mỗi refresh token) → dùng luôn cặp token mới, không gọi BE nữa.
    const latest = getRefreshToken();
    if (!latest) return null;
    const access = getAccessToken();
    if (latest !== refreshToken && access) return access;
    return exchangeRefreshToken(latest);
  });
  if (!token && typeof window !== "undefined") {
    window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
  }
  return token;
}

/**
 * Refresh thất bại. Nếu refresh token trong storage đã khác token vừa gửi thì
 * tab khác vừa xoay vòng thành công (BE chỉ cho 1 request thắng; localStorage
 * dùng chung giữa các tab) → KHÔNG xoá cặp token mới đó, dùng luôn access
 * token hiện tại. Ngược lại mới coi là hết phiên: xoá token, trả null.
 */
function onRefreshFailed(sentRefreshToken: string): string | null {
  const currentRefresh = getRefreshToken();
  const currentAccess = getAccessToken();
  if (currentRefresh && currentRefresh !== sentRefreshToken && currentAccess) {
    return currentAccess;
  }
  clearAccessToken();
  clearRefreshToken();
  return null;
}

async function exchangeRefreshToken(refreshToken: string): Promise<string | null> {
  try {
    const url = buildUrl("/api/v1/auth/refresh-token");
    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({ refreshToken }),
    });

    if (!res.ok) return onRefreshFailed(refreshToken);

    const payload = (await res.json()) as BackendEnvelope<{
      accessToken?: string;
      refreshToken?: string;
    }>;
    const data =
      payload.data ??
      (payload as unknown as { accessToken?: string; refreshToken?: string });
    const newAccessToken = data?.accessToken;
    const newRefreshToken = data?.refreshToken;

    if (newAccessToken) {
      setAccessToken(newAccessToken);
      if (newRefreshToken) {
        setRefreshToken(newRefreshToken);
      }
      return newAccessToken;
    }

    return onRefreshFailed(refreshToken);
  } catch {
    return onRefreshFailed(refreshToken);
  }
}

/**
 * apiFetch – client chính cho mọi request (rule §7, rule api-data).
 * - Gắn Authorization từ localStorage (fs_access_token).
 * - Tự động refresh token khi gặp 401 với queue chống race condition.
 * - Gắn X-User-Id theo quy ước đồ án.
 * - Tự set Content-Type cho JSON.
 * - Hỗ trợ mock data tự động trong dev mode khi BE chưa sẵn sàng.
 * - Chuẩn hoá response về data hoặc ném ApiError.
 */
export async function apiFetch<T>(
  path: string,
  options: ApiFetchOptions = {}
): Promise<T> {
  const {
    query,
    json,
    headers,
    retries = 0,
    withAuth = true,
    skipMock = false,
    onServerTime,
    ...init
  } = options;
  const reportServerTime = (p: BackendEnvelope<T> | null) => {
    if (onServerTime && p && typeof p.timestamp === "string") onServerTime(p.timestamp);
  };

  // Nếu bật mock mode và không bị ép skip, kiểm tra mock data
  if (isMockMode() && !skipMock) {
    const mockData = dispatchMock<T>(path, init.method || "GET", json, query as Record<string, unknown>);
    if (mockData !== null) {
      await delay(120); // Giả lập độ trễ mạng nhẹ
      return mockData;
    }
  }

  const finalHeaders: Record<string, string> = {
    Accept: "application/json",
    "X-User-Id": getCurrentUserId(), // Quy ước theo yêu cầu
    ...(headers as Record<string, string> | undefined),
  };

  // Token thực sự gắn vào request – để nhận ra 401 "đến muộn" (token đã được
  // refresh bởi request khác trong lúc request này đang bay).
  let sentToken: string | null = null;
  if (withAuth) {
    sentToken = getAccessToken();
    if (sentToken) finalHeaders["Authorization"] = `Bearer ${sentToken}`;
  }

  let body: BodyInit | undefined = (init as { body?: BodyInit }).body;
  if (json !== undefined) {
    finalHeaders["Content-Type"] = "application/json";
    body = JSON.stringify(json);
  }

  const url = buildUrl(path, query);
  let attempt = 0;
  let lastError: unknown;

  while (attempt <= retries) {
    try {
      const res = await fetch(url, { ...init, headers: finalHeaders, body });
      // Không có body (204)
      if (res.status === 204) return undefined as T;

      const text = await res.text();
      let payload: BackendEnvelope<T> | null = null;
      if (text) {
        try {
          payload = JSON.parse(text) as BackendEnvelope<T>;
        } catch {
          // Không phải JSON – coi như text thuần
          payload = { message: text } as BackendEnvelope<T>;
        }
      }

      let currentStatus = res.status;
      let currentStatusText = res.statusText;

      if (!res.ok) {
        // Tự động refresh token khi gặp 401
        if (
          res.status === 401 &&
          withAuth &&
          !path.includes("/auth/refresh-token") &&
          !path.includes("/auth/login")
        ) {
          // Token hiện tại đã khác token đã gửi → nơi khác vừa refresh xong:
          // gọi lại bằng token hiện tại, không xoay refresh token thêm lần nữa.
          const currentToken = getAccessToken();
          const newToken =
            currentToken && currentToken !== sentToken
              ? currentToken
              : await requestNewAccessToken();

          if (newToken) {
            finalHeaders["Authorization"] = `Bearer ${newToken}`;
            const retryRes = await fetch(url, { ...init, headers: finalHeaders, body });
            if (retryRes.status === 204) return undefined as T;

            const retryText = await retryRes.text();
            let retryPayload: BackendEnvelope<T> | null = null;
            if (retryText) {
              try {
                retryPayload = JSON.parse(retryText) as BackendEnvelope<T>;
              } catch {
                retryPayload = { message: retryText } as BackendEnvelope<T>;
              }
            }

            if (retryRes.ok) {
              reportServerTime(retryPayload);
              if (
                retryPayload &&
                typeof retryPayload === "object" &&
                "data" in retryPayload &&
                retryPayload.data !== undefined
              ) {
                return retryPayload.data as T;
              }
              return retryPayload as T;
            }

            payload = retryPayload;
            currentStatus = retryRes.status;
            currentStatusText = retryRes.statusText;
          }
        }

        const errCode =
          payload?.code ?? payload?.error?.code ?? `HTTP_${currentStatus}`;
        const errMsg =
          payload?.message ?? payload?.error?.message ?? currentStatusText;
        throw new ApiError({
          status: currentStatus,
          code: errCode,
          message: errMsg,
          details: payload?.error?.details ?? payload,
        });
      }

      reportServerTime(payload);
      // Một số backend bọc { data }, một số trả thẳng T.
      if (
        payload &&
        typeof payload === "object" &&
        "data" in payload &&
        payload.data !== undefined
      ) {
        return payload.data as T;
      }
      return payload as T;
    } catch (err) {
      lastError = err;
      if (err instanceof ApiError && err.status < 500) throw err; // 4xx không retry
      attempt += 1;
      if (attempt > retries) break;
      await delay(500 * attempt);
    }
  }

  // Wrap plain Error thành ApiError ở exit point. Theo error-handling.mdc mục 2:
  // "apiFetch throw ApiError khi response không OK" — bao gồm cả network fail
  // (không phải response, là không có response). Phân biệt abort (component
  // unmount, user navigate away) vs network error (BE down, CORS, DNS fail).
  //
  // Lưu ý: check name === "AbortError" TRƯỚC instanceof Error vì DOMException
  // trong một số môi trường (jsdom) không instanceof Error — name check vẫn work.
  if (lastError instanceof ApiError) throw lastError;
  if (lastError) {
    const errName = (lastError as { name?: string }).name;
    if (errName === "AbortError") {
      throw new ApiError({
        status: 0,
        code: "REQUEST_ABORTED",
        message: "Yêu cầu đã bị huỷ",
      });
    }
    if (lastError instanceof Error) {
      throw new ApiError({
        status: 0,
        code: "NETWORK_ERROR",
        message: `Mất kết nối mạng hoặc máy chủ không phản hồi: ${lastError.message}`,
        details: {
          originalName: lastError.name,
          originalMessage: lastError.message,
        },
      });
    }
    // Fallback cho throw non-Error (vd DOMException không phải Error instance).
    throw new ApiError({
      status: 0,
      code: "NETWORK_ERROR",
      message: "Mất kết nối mạng hoặc máy chủ không phản hồi",
    });
  }
  throw new ApiError({
    status: 0,
    code: "NETWORK_ERROR",
    message: "Mất kết nối mạng hoặc máy chủ không phản hồi",
  });
}

/**
 * Dispatcher dữ liệu Mock cho các endpoint trọng tâm
 */
function dispatchMock<T>(
  endpoint: string,
  method: string,
  body?: unknown,
  params?: Record<string, unknown>
): T | null {
  const path = endpoint.split("?")[0].replace(/^\/api\/v1/, "").replace(/^\/api/, "");

  // 1. Endpoint lấy giờ server
  if (path === "/time" || endpoint.includes("/time")) {
    return getMockServerTime() as unknown as T;
  }

  // 2. Danh sách khung giờ Flash Sale
  if (path === "/flash-sale/slots") {
    return getMockSlots() as unknown as T;
  }

  // 3. Khung giờ Flash Sale đang ACTIVE
  if (path === "/flash-sale/slots/active") {
    const slots = getMockSlots();
    const active = slots.find((s) => s.status === "ACTIVE") || slots[1];
    return active as unknown as T;
  }

  // 4. Danh sách sản phẩm Flash Sale theo slot
  if (path.startsWith("/flash-sale/items") || endpoint.includes("/flash-sale/items")) {
    const slotId = Number(params?.slotId) || 102;
    const items = slotId === 103 ? mockUpcomingItems : mockFlashSaleItems;
    return items as unknown as T;
  }

  // 5. Mua ngay Flash Sale
  if (path === "/flash-sale/orders" && method === "POST") {
    const result = handleMockBuyNow(body as BuyNowRequest);
    return result as unknown as T;
  }

  // 6. Admin KPI Dashboard
  if (path === "/admin/dashboard/kpi" || path === "/admin/dashboard") {
    return getMockAdminDashboard() as unknown as T;
  }

  // 7. Admin Campaigns (Khung giờ)
  if (path === "/admin/flash-sale/campaigns") {
    if (method === "POST") {
      const form = body as AdminCampaignFormData;
      const newCampaign: AdminCampaign = {
        id: Date.now(),
        name: form.name,
        slotName: "Chiến dịch mới tạo",
        startTime: form.startTime,
        endTime: form.endTime,
        status: "UPCOMING",
        productCount: 1,
        totalAllocatedStock: form.allocatedStock,
        totalSoldStock: 0,
        revenue: 0,
      };
      mockAdminCampaigns.push(newCampaign);
      return newCampaign as unknown as T;
    }
    return mockAdminCampaigns as unknown as T;
  }

  // 8. Admin Giám sát realtime
  if (path === "/admin/flash-sale/monitoring") {
    return getMockRealtimeMonitoringData() as unknown as T;
  }

  return null;
}

// === Export các hàm gọi API tiện lợi ===
export const api = {
  get: <T>(url: string, opts?: ApiFetchOptions) => apiFetch<T>(url, { ...opts, method: "GET" }),
  post: <T>(url: string, json?: unknown, opts?: ApiFetchOptions) =>
    apiFetch<T>(url, { ...opts, method: "POST", json }),
  put: <T>(url: string, json?: unknown, opts?: ApiFetchOptions) =>
    apiFetch<T>(url, { ...opts, method: "PUT", json }),
  delete: <T>(url: string, opts?: ApiFetchOptions) =>
    apiFetch<T>(url, { ...opts, method: "DELETE" }),

  // Domain API functions
  getServerTime: () => api.get<ServerTimeResponse>("/api/time"),
  getFlashSaleSlots: () => api.get<FlashSaleSlot[]>("/api/v1/flash-sale/slots"),
  getActiveSlot: () => api.get<FlashSaleSlot>("/api/v1/flash-sale/slots/active"),
  getFlashSaleItems: (slotId: number) =>
    api.get<FlashSaleItem[]>("/api/v1/flash-sale/items", { query: { slotId } }),
  buyNow: (data: BuyNowRequest) => api.post<BuyNowResponse>("/api/v1/flash-sale/orders", data),

  // Admin API functions
  getAdminDashboard: () => api.get<AdminDashboardData>("/api/v1/admin/dashboard/kpi"),
  getAdminCampaigns: () => api.get<AdminCampaign[]>("/api/v1/admin/flash-sale/campaigns"),
  createAdminCampaign: (data: AdminCampaignFormData) =>
    api.post<AdminCampaign>("/api/v1/admin/flash-sale/campaigns", data),
  getAdminRealtimeMonitor: (slotId?: number) =>
    api.get<AdminRealtimeMonitorData>("/api/v1/admin/flash-sale/monitoring", {
      query: { slotId },
    }),
};
