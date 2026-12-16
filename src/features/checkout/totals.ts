/**
 * Tổng tiền trang /checkout (Batch D #6, #7) — tính bằng decimal.js.
 *
 * Khớp công thức BE (`OrderServiceImpl.createOrders`):
 *   totalAmount_i = max(0, subtotal_i − voucherDiscount_i)
 * Mức giảm voucher lấy từ BE (`POST /vouchers/apply`), FE chỉ cộng/trừ để hiển thị.
 * Voucher sàn / VibeCare chỉ truyền vào khi cờ bật (BE đã nhận field).
 */
import Decimal from "decimal.js";
import type { CheckoutShopGroup } from "./types";

export interface CheckoutTotalsInput {
  shopGroups: Array<
    Pick<CheckoutShopGroup, "shopSubtotal" | "shippingFee" | "appliedShopVoucher">
  >;
  platformVoucherDiscount?: number;
  vibeCareFeePerOrder?: number;
}

export interface CheckoutTotals {
  subtotal: number;
  shippingFee: number;
  shopVoucherDiscount: number;
  platformVoucherDiscount: number;
  vibeCareFee: number;
  grandTotal: number;
}

const sum = (values: Array<number | undefined>) =>
  values.reduce<Decimal>((acc, v) => acc.plus(v ?? 0), new Decimal(0));

export function computeCheckoutTotals({
  shopGroups,
  platformVoucherDiscount = 0,
  vibeCareFeePerOrder = 0,
}: CheckoutTotalsInput): CheckoutTotals {
  const subtotal = sum(shopGroups.map((g) => g.shopSubtotal));
  const shippingFee = sum(shopGroups.map((g) => g.shippingFee));
  const shopVoucherDiscount = sum(
    shopGroups.map((g) => g.appliedShopVoucher?.discountAmount),
  );
  const platform = new Decimal(platformVoucherDiscount);
  const vibeCareFee = new Decimal(vibeCareFeePerOrder).times(shopGroups.length);

  const grandTotal = Decimal.max(
    0,
    subtotal
      .plus(shippingFee)
      .plus(vibeCareFee)
      .minus(shopVoucherDiscount)
      .minus(platform),
  );

  return {
    subtotal: subtotal.toNumber(),
    shippingFee: shippingFee.toNumber(),
    shopVoucherDiscount: shopVoucherDiscount.toNumber(),
    platformVoucherDiscount: platform.toNumber(),
    vibeCareFee: vibeCareFee.toNumber(),
    grandTotal: grandTotal.toNumber(),
  };
}
