/**
 * Cờ bật các field checkout mà BE chưa hỗ trợ (Batch D, "đợi sẵn").
 * Xem docs/handoffs/2026-12-16-fe-request-be-checkout-contract.md:
 *  - BE-2 `platformVoucherCode` → NEXT_PUBLIC_CHECKOUT_PLATFORM_VOUCHER
 *  - BE-3 `buyerNote`           → NEXT_PUBLIC_CHECKOUT_BUYER_NOTE
 *  - BE-4 `vibeCare`            → NEXT_PUBLIC_CHECKOUT_VIBECARE
 * Mặc định TẮT: FE không hiển thị/tính khoản mà BE không nhận.
 */
export interface CheckoutFeatureFlags {
  platformVoucher: boolean;
  buyerNote: boolean;
  vibeCare: boolean;
}

export function getCheckoutFeatureFlags(): CheckoutFeatureFlags {
  // Truy cập trực tiếp từng biến để Next inline NEXT_PUBLIC_* vào bundle client.
  return {
    platformVoucher: process.env.NEXT_PUBLIC_CHECKOUT_PLATFORM_VOUCHER === "true",
    buyerNote: process.env.NEXT_PUBLIC_CHECKOUT_BUYER_NOTE === "true",
    vibeCare: process.env.NEXT_PUBLIC_CHECKOUT_VIBECARE === "true",
  };
}
