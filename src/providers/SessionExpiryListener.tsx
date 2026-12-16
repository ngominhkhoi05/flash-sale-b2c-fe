"use client";

import { useEffect } from "react";
import { SESSION_EXPIRED_EVENT } from "@/lib/api/client";
import { buildLoginUrl } from "@/lib/auth/require-auth";
import { ROUTES } from "@/lib/constants";
import { useAuthStore } from "@/stores/auth.store";

/**
 * SessionExpiryListener – xử lý khi phiên hết hiệu lực (refresh token hết
 * hạn/bị thu hồi). apiFetch đã xoá token + cookie và phát SESSION_EXPIRED_EVENT;
 * component này:
 *  1. reset auth store (`fs_auth`) → UI không còn hiện "đã đăng nhập";
 *  2. chuyển /login?redirect=<trang hiện tại> bằng điều hướng toàn trang để
 *     xoá luôn cache TanStack Query và kết nối WS của phiên cũ.
 * Đang ở /login thì chỉ reset (tránh vòng lặp điều hướng).
 *
 * Rule auth-jwt §4: refresh fail → logout + redirect /login.
 */
export function SessionExpiryListener(): null {
  useEffect(() => {
    const onExpired = () => {
      useAuthStore.getState().reset();
      const { pathname, search } = window.location;
      if (pathname.startsWith(ROUTES.LOGIN)) return;
      window.location.assign(buildLoginUrl(`${pathname}${search}`));
    };
    window.addEventListener(SESSION_EXPIRED_EVENT, onExpired);
    return () => window.removeEventListener(SESSION_EXPIRED_EVENT, onExpired);
  }, []);

  return null;
}
