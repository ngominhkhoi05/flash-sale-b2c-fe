/**
 * Auth flow audit (2026-12-17) — WS dùng token nào khi STOMP tự reconnect?
 * Trước đây createFlashSaleStompClient chốt token lúc tạo client; webSocketFactory
 * (được STOMP gọi lại mỗi lần auto-reconnect sau reconnectDelay) luôn dùng
 * token cũ. Nay factory đọc token mới nhất mỗi lần handshake (tránh gửi token
 * hết hạn → BE coi là anonymous → mất /user/queue/**).
 * Test hồi quy cho bản sửa auth (nhánh fix/auth-flow).
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

let factory: (() => unknown) | null = null;
const sockUrls: string[] = [];

vi.mock("@stomp/stompjs", () => ({
  Client: vi.fn().mockImplementation((config: Record<string, unknown>) => {
    factory = config.webSocketFactory as () => unknown;
    return { activate: vi.fn(), deactivate: vi.fn(), subscribe: vi.fn(), connected: false };
  }),
}));

vi.mock("sockjs-client", () => ({
  default: vi.fn().mockImplementation((url: string) => {
    sockUrls.push(url);
    return { url };
  }),
}));

beforeEach(() => {
  vi.resetModules();
  factory = null;
  sockUrls.length = 0;
  process.env.NEXT_PUBLIC_WS_URL = "http://localhost:8080";
  window.localStorage.clear();
});

describe("createFlashSaleStompClient – token khi auto-reconnect", () => {
  it("reconnect sau khi token được refresh → dùng access token MỚI", async () => {
    const { createFlashSaleStompClient } = await import("./stomp");
    window.localStorage.setItem("fs_access_token", "token-A");
    createFlashSaleStompClient("token-A");
    factory!();
    expect(sockUrls.at(-1)).toContain("token=token-A");

    // apiFetch refresh → localStorage có token mới
    window.localStorage.setItem("fs_access_token", "token-B");
    factory!(); // STOMP auto-reconnect gọi lại factory
    expect(sockUrls.at(-1)).toContain("token=token-B");
  });
});
