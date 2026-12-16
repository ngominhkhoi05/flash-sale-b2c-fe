/**
 * Tổng tiền trang /checkout (Batch D #6, #7) — tính bằng decimal.js.
 *
 * Khớp công thức BE (handoff 2026-12-17, `OrderServiceImpl.createOrders`):
 *   base_i        = max(0, subtotal_i − voucherShop_i)
 *   totalAmount_i = max(0, base_i − platformShare_i) + shippingFee_i + vibeCare_i
 * Σ platformShare_i = mức giảm voucher sàn trên Σ base_i → FE trừ trên tổng base.
 * Voucher không giảm phí ship / VibeCare.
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
  /** Σ base_i — `subtotalAmount` gửi `POST /vouchers/apply` cho voucher sàn. */
  platformVoucherBase: number;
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
  const platformVoucherBase = shopGroups.reduce(
    (acc, g) =>
      acc.plus(
        Decimal.max(
          0,
          new Decimal(g.shopSubtotal ?? 0).minus(g.appliedShopVoucher?.discountAmount ?? 0),
        ),
      ),
    new Decimal(0),
  );
  const goodsAmount = Decimal.max(0, platformVoucherBase.minus(platform));
  const grandTotal = goodsAmount.plus(shippingFee).plus(vibeCareFee);

  return {
    subtotal: subtotal.toNumber(),
    shippingFee: shippingFee.toNumber(),
    shopVoucherDiscount: shopVoucherDiscount.toNumber(),
    platformVoucherDiscount: platform.toNumber(),
    vibeCareFee: vibeCareFee.toNumber(),
    platformVoucherBase: platformVoucherBase.toNumber(),
    grandTotal: grandTotal.toNumber(),
  };
}
