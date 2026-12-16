/**
 * Test cho src/proxy.ts (Next 16 proxy – phân quyền route).
 * Auth audit 2026-12-17: hành vi chính + 2 lỗi nhỏ (echo request headers vào
 * response redirect; bỏ mất ?redirect khi đã đăng nhập mở /login).
 */
import { describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { proxy } from "./proxy";

function jwt(payload: Record<string, unknown>): string {
  const enc = (o: object) =>
    btoa(JSON.stringify(o)).replace(/=+$/, "").replace(/\+/g, "-").replace(/\//g, "_");
  return `${enc({ alg: "HS256" })}.${enc(payload)}.sig`;
}

const future = () => Math.floor(Date.now() / 1000) + 3600;
const past = () => Math.floor(Date.now() / 1000) - 60;

function req(path: string, token?: string): NextRequest {
  const headers = new Headers();
  if (token) headers.set("cookie", `access_token=${encodeURIComponent(token)}`);
  return new NextRequest(new URL(path, "http://localhost:3000"), { headers });
}

function location(res: Response): string | null {
  const loc = res.headers.get("location");
  if (!loc) return null;
  const u = new URL(loc);
  return u.pathname + u.search;
}

const buyer = () => jwt({ sub: "buyer@test.local", authorities: ["ROLE_BUYER"], exp: future() });
const admin = () => jwt({ sub: "admin@test.local", authorities: ["ROLE_ADMIN"], exp: future() });

describe("proxy – route protection", () => {
  it("chưa đăng nhập mở /orders → /login?redirect=%2Forders", () => {
    expect(location(proxy(req("/orders")))).toBe("/login?redirect=%2Forders");
  });

  it("cookie hết hạn coi như chưa đăng nhập", () => {
    const expired = jwt({ sub: "b", authorities: ["ROLE_BUYER"], exp: past() });
    expect(location(proxy(req("/orders", expired)))).toBe("/login?redirect=%2Forders");
  });

  it("buyer mở /admin → /forbidden", () => {
    expect(location(proxy(req("/admin", buyer())))).toBe("/forbidden");
  });

  it("admin mở /admin → cho qua", () => {
    expect(location(proxy(req("/admin", admin())))).toBeNull();
  });

  it("buyer đã đăng nhập mở /login (không redirect param) → /", () => {
    expect(location(proxy(req("/login", buyer())))).toBe("/");
  });

  it("đã đăng nhập mở /login?redirect=/orders → về /orders (giữ đích đến)", () => {
    expect(location(proxy(req("/login?redirect=%2Forders", buyer())))).toBe("/orders");
  });

  it("đã đăng nhập mở /login?redirect=//evil.com → về portal, không ra ngoài", () => {
    expect(location(proxy(req("/login?redirect=%2F%2Fevil.com", buyer())))).toBe("/");
  });

  it("response redirect KHÔNG chép header request (Cookie) sang response", () => {
    const res = proxy(req("/admin", buyer()));
    expect(res.headers.get("cookie")).toBeNull();
  });
});
