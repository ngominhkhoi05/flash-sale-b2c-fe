/**
 * Auth flow audit (2026-12-17) — open redirect qua biến thể "/\" và ký tự
 * điều khiển. Trình duyệt chuẩn hoá "\" thành "/" và bỏ tab/newline trong URL,
 * nên "/\evil.com" hay "/\t/evil.com" thực chất là "//evil.com".
 * Test hồi quy cho bản sửa auth (nhánh fix/auth-flow).
 */
import { describe, expect, it } from "vitest";
import { sanitizeRedirectPath } from "./require-auth";
import { ROUTES } from "@/lib/constants";

describe("sanitizeRedirectPath – biến thể open redirect", () => {
  it("chặn '/\\evil.com' (backslash → protocol-relative)", () => {
    expect(sanitizeRedirectPath("/\\evil.com")).toBe(ROUTES.HOME);
  });

  it("chặn '/\\t/evil.com' (tab bị trình duyệt bỏ → //evil.com)", () => {
    expect(sanitizeRedirectPath("/\t/evil.com")).toBe(ROUTES.HOME);
  });

  it("vẫn giữ path nội bộ hợp lệ", () => {
    expect(sanitizeRedirectPath("/orders/12?tab=all")).toBe("/orders/12?tab=all");
  });
});
