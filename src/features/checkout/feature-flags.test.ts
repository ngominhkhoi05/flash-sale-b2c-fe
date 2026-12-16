/**
 * Batch D — cờ cấu hình "đợi sẵn" các field BE chưa hỗ trợ
 * (docs/handoffs/2026-12-16-fe-request-be-checkout-contract.md BE-2/3/4).
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { getCheckoutFeatureFlags } from "./feature-flags";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("getCheckoutFeatureFlags", () => {
  it("mặc định tắt hết khi chưa cấu hình env (BE chưa hỗ trợ)", () => {
    vi.stubEnv("NEXT_PUBLIC_CHECKOUT_PLATFORM_VOUCHER", "");
    vi.stubEnv("NEXT_PUBLIC_CHECKOUT_BUYER_NOTE", "");
    vi.stubEnv("NEXT_PUBLIC_CHECKOUT_VIBECARE", "");

    expect(getCheckoutFeatureFlags()).toEqual({
      platformVoucher: false,
      buyerNote: false,
      vibeCare: false,
    });
  });

  it('chỉ bật khi env đúng bằng "true"', () => {
    vi.stubEnv("NEXT_PUBLIC_CHECKOUT_PLATFORM_VOUCHER", "true");
    vi.stubEnv("NEXT_PUBLIC_CHECKOUT_BUYER_NOTE", "1");
    vi.stubEnv("NEXT_PUBLIC_CHECKOUT_VIBECARE", "true");

    expect(getCheckoutFeatureFlags()).toEqual({
      platformVoucher: true,
      buyerNote: false,
      vibeCare: true,
    });
  });
});
