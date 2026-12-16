/**
 * SessionExpiryListener – nghe SESSION_EXPIRED_EVENT do apiFetch phát khi
 * refresh token hết hạn/bị thu hồi (rule auth-jwt §4.4: refresh fail →
 * logout + redirect /login).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, render } from "@testing-library/react";
import { SessionExpiryListener } from "./SessionExpiryListener";
import { SESSION_EXPIRED_EVENT } from "@/lib/api/client";
import { useAuthStore } from "@/stores/auth.store";

const ORIGINAL_LOCATION = window.location;
let assign: ReturnType<typeof vi.fn>;

function stubLocation(pathname: string, search = "") {
  assign = vi.fn();
  Object.defineProperty(window, "location", {
    configurable: true,
    writable: true,
    value: { pathname, search, origin: "http://localhost:3000", assign },
  });
}

beforeEach(() => {
  useAuthStore.getState().setUser({ id: "1", email: "buyer@test.local", role: "BUYER" });
});

afterEach(() => {
  Object.defineProperty(window, "location", {
    configurable: true,
    writable: true,
    value: ORIGINAL_LOCATION,
  });
});

describe("SessionExpiryListener", () => {
  it("reset auth store + chuyển /login?redirect=<trang hiện tại>", () => {
    stubLocation("/orders", "?tab=all");
    render(<SessionExpiryListener />);
    act(() => {
      window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
    });
    expect(useAuthStore.getState().user).toBeNull();
    expect(assign).toHaveBeenCalledWith("/login?redirect=%2Forders%3Ftab%3Dall");
  });

  it("đang ở /login thì chỉ reset store, không điều hướng (tránh vòng lặp)", () => {
    stubLocation("/login", "?redirect=%2Forders");
    render(<SessionExpiryListener />);
    act(() => {
      window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
    });
    expect(useAuthStore.getState().user).toBeNull();
    expect(assign).not.toHaveBeenCalled();
  });

  it("gỡ listener khi unmount", () => {
    stubLocation("/orders");
    const { unmount } = render(<SessionExpiryListener />);
    unmount();
    act(() => {
      window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
    });
    expect(assign).not.toHaveBeenCalled();
  });
});
