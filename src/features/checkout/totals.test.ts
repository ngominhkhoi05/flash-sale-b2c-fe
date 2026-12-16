/**
 * Batch D #6, #7 — tổng tiền FE hiển thị PHẢI bằng tổng BE thu
 * (BE: totalAmount_i = subtotal_i − voucherDiscount_i; ship hiện = 0).
 * Khoản BE không nhận (voucher sàn, VibeCare) chỉ được tính khi bật cờ.
 */
import { describe, expect, it } from "vitest";
import { computeCheckoutTotals } from "./totals";

const group = (shopSubtotal: number, shippingFee = 0, shopDiscount?: number) => ({
  shopSubtotal,
  shippingFee,
  appliedShopVoucher:
    shopDiscount === undefined
      ? undefined
      : { id: 1, code: "SHOP", label: "SHOP", scope: "SHOP" as const, discountAmount: shopDiscount },
});

describe("computeCheckoutTotals", () => {
  it("chỉ gồm tiền hàng + ship − voucher shop khi không có khoản phụ", () => {
    const totals = computeCheckoutTotals({
      shopGroups: [group(1_290_000, 0, 50_000), group(310_000)],
    });

    expect(totals).toEqual({
      subtotal: 1_600_000,
      shippingFee: 0,
      shopVoucherDiscount: 50_000,
      platformVoucherDiscount: 0,
      vibeCareFee: 0,
      platformVoucherBase: 1_550_000,
      grandTotal: 1_550_000,
    });
  });

  it("không bao giờ âm", () => {
    const totals = computeCheckoutTotals({
      shopGroups: [group(10_000, 0, 50_000)],
    });
    expect(totals.grandTotal).toBe(0);
  });

  it("trừ voucher sàn và cộng VibeCare theo số đơn khi được truyền vào", () => {
    const totals = computeCheckoutTotals({
      shopGroups: [group(500_000), group(300_000)],
      platformVoucherDiscount: 30_000,
      vibeCareFeePerOrder: 15_000,
    });

    expect(totals.platformVoucherDiscount).toBe(30_000);
    expect(totals.vibeCareFee).toBe(30_000);
    expect(totals.grandTotal).toBe(800_000);
  });

  it("cộng bằng decimal, không lệch do float", () => {
    const totals = computeCheckoutTotals({
      shopGroups: [group(0.1), group(0.2)],
    });
    expect(totals.subtotal).toBe(0.3);
  });

  // BE 2026-12-17 (handoff BE-2/BE-5): base_i = max(0, subtotal_i − voucherShop_i);
  // voucher KHÔNG giảm phí ship / VibeCare.
  it("voucher shop lớn hơn tiền hàng không trừ vào phí ship (chặn theo từng đơn)", () => {
    const totals = computeCheckoutTotals({
      shopGroups: [group(20_000, 30_000, 50_000), group(100_000, 30_000)],
    });

    expect(totals.platformVoucherBase).toBe(100_000);
    // đơn 1: 0 + 30.000; đơn 2: 100.000 + 30.000
    expect(totals.grandTotal).toBe(160_000);
  });

  it("voucher sàn không trừ vào phí ship và VibeCare", () => {
    const totals = computeCheckoutTotals({
      shopGroups: [group(50_000, 30_000)],
      platformVoucherDiscount: 80_000,
      vibeCareFeePerOrder: 15_000,
    });

    expect(totals.grandTotal).toBe(45_000);
  });
});
