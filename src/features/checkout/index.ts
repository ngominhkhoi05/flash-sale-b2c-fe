// Checkout feature public API (rule features-migration)
export type {
  Address,
  PaymentMethod,
  CheckoutItem,
  CheckoutShopGroup,
  Voucher,
  CheckoutData,
  ApplyVoucherResponse,
  SubmitOrderRequest,
  OrderSubmitResponse,
  SubmittedOrder,
  QrOrderDetail,
} from "./types";
export type {
  PaymentResponse,
  PaymentStatus,
  PaymentStatusEvent,
  ApiResponse as PaymentApiResponse,
} from "./payment.types";
export {
  getCheckout,
  getAddresses,
  applyVoucher,
  submitOrder,
  getAvailableVouchers,
  getPlatformVouchers,
  getShopVouchers,
  getOrderForQr,
} from "./api";
export {
  paymentEndpoints,
  createZaloPayPayment,
  getOrderPayment as getOrderPaymentApi,
  queryZaloPayPayment as queryZaloPayPaymentApi,
  queryZaloPayPaymentByCode as queryZaloPayPaymentByCodeApi,
  confirmCodPaymentByCode as confirmCodPaymentByCodeApi,
  confirmCodPaymentByCode,
} from "./payment.api";
export {
  checkoutKeys,
  useCheckout,
  useAddresses,
  useAvailableVouchers,
  useApplyVoucherMutation,
  useSubmitOrderMutation,
  useOrderForQr,
  CodConfirmationError,
} from "./hooks";
export { computeCheckoutTotals } from "./totals";
export type { CheckoutTotals } from "./totals";
export { getCheckoutFeatureFlags } from "./feature-flags";
export type { CheckoutFeatureFlags } from "./feature-flags";
export {
  paymentKeys,
  useCreateZaloPayPayment,
  useOrderPayment,
  useQueryZaloPayPayment,
  useQueryZaloPayPaymentByCode,
  useZaloPayStatusSync,
  ZALOPAY_SYNC_INTERVAL_MS,
  useOrderPaymentByCode,
} from "./usePayment";
export {
  isPendingPaymentStatus,
  isSucceededPaymentStatus,
  isFailedPaymentStatus,
} from "./payment.types";
export {
  mockCheckoutData,
  mockAddresses,
  mockShopVouchers,
  mockPlatformVouchers,
  mockQrOrderDetail,
} from "./mocks";
