/**
 * Checkout hooks – TanStack Query wrappers (rule api-data + testing-required).
 *
 * Query keys: ["checkout", ...]
 *
 * Wired to real backend endpoints:
 *  - GET /api/v1/cart           → checkout snapshot
 *  - GET /api/v1/users/addresses
 *  - GET /api/v1/vouchers/platform, /vouchers/store/{id}
 *  - POST /api/v1/vouchers/apply
 *  - POST /api/v1/orders/checkout
 */
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  applyVoucher as applyVoucherApi,
  getAddresses as getAddressesApi,
  getAvailableVouchers as getAvailableVouchersApi,
  getCheckout as getCheckoutApi,
  getOrderForQr as getOrderForQrApi,
  submitOrder as submitOrderApi,
} from "./api";
import { confirmCodPayment } from "./payment.api";
import type {
  Address,
  ApplyVoucherResponse,
  CheckoutData,
  OrderSubmitResponse,
  QrOrderDetail,
  SubmitOrderRequest,
  Voucher,
} from "./types";

export const checkoutKeys = {
  all: ["checkout"] as const,
  /** itemIds = item chọn ở /cart; null/undefined = cả giỏ. */
  detail: (itemIds?: number[] | null) =>
    [...checkoutKeys.all, "detail", itemIds?.join(",") ?? "all"] as const,
  addresses: () => [...checkoutKeys.all, "addresses"] as const,
  vouchers: (scope: "SHOP" | "PLATFORM", storeId?: number) =>
    [...checkoutKeys.all, "vouchers", scope, storeId] as const,
  qrOrder: (orderCode: string) =>
    [...checkoutKeys.all, "qrOrder", orderCode] as const,
};

/**
 * useCheckout – lấy snapshot checkout (address, grouped items, totals).
 * TanStack Query cached 30s, invalidate khi có mutation.
 * `itemIds`: chỉ thanh toán các cart item đã chọn ở /cart (null = cả giỏ).
 */
export function useCheckout(enabled = true, itemIds: number[] | null = null) {
  return useQuery<CheckoutData>({
    queryKey: checkoutKeys.detail(itemIds),
    queryFn: () => getCheckoutApi(itemIds),
    enabled,
    staleTime: 30_000,
  });
}

/** useAddresses – danh sách địa chỉ đã lưu. */
export function useAddresses(enabled = true) {
  return useQuery<Address[]>({
    queryKey: checkoutKeys.addresses(),
    queryFn: () => getAddressesApi(),
    enabled,
    staleTime: 60_000,
  });
}

/** useAvailableVouchers – vouchers có thể chọn theo scope. */
export function useAvailableVouchers(
  scope: "SHOP" | "PLATFORM",
  storeId?: number,
  enabled = true,
) {
  return useQuery<Voucher[]>({
    queryKey: checkoutKeys.vouchers(scope, storeId),
    queryFn: () => getAvailableVouchersApi({ scope, storeId }),
    enabled,
    staleTime: 60_000,
  });
}

/**
 * useApplyVoucherMutation – áp dụng voucher (shop hoặc sàn) qua
 * POST /api/v1/vouchers/apply. Caller kiểm tra result.applied trước
 * khi update UI.
 */
export function useApplyVoucherMutation() {
  return useMutation({
    mutationFn: (input: {
      voucherCode: string;
      orderAmount: number;
      storeId?: number;
    }) => applyVoucherApi(input),
  });
}

/**
 * Đơn đã tạo nhưng xác nhận COD thất bại (Batch D #5). Đơn tồn tại ở BE với
 * trạng thái chờ thanh toán — caller hướng user tới danh sách đơn hàng.
 */
export class CodConfirmationError extends Error {
  readonly orderCode: string;
  readonly cause: unknown;

  constructor(orderCode: string, cause: unknown) {
    super(`COD confirmation failed for ${orderCode}`);
    this.name = "CodConfirmationError";
    this.orderCode = orderCode;
    this.cause = cause;
  }
}

/**
 * BE `POST /orders/checkout` KHÔNG tự xác nhận COD (handoff 2026-12-16 BE-1)
 * → gọi `POST /orders/{id}/payment/cod` cho đơn còn PENDING_PAYMENT.
 * Đơn BE đã CONFIRMED (sau khi BE sửa) thì bỏ qua.
 */
async function confirmPendingCodOrders(res: OrderSubmitResponse) {
  for (const order of res.orders) {
    if (order.status !== "PENDING_PAYMENT") continue;
    try {
      await confirmCodPayment(order.id);
    } catch (err) {
      throw new CodConfirmationError(res.orderCode, err);
    }
  }
}

/**
 * useSubmitOrderMutation – đặt đơn (+ xác nhận COD). Caller truyền
 * idempotencyKey ổn định cho 1 lần checkout (rule §7 + §8 mục 3).
 */
export function useSubmitOrderMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      payload,
      idempotencyKey,
    }: {
      payload: SubmitOrderRequest;
      idempotencyKey: string;
    }) => {
      const res = await submitOrderApi(payload, idempotencyKey);
      if (payload.paymentMethod === "COD") {
        await confirmPendingCodOrders(res);
      }
      return res;
    },
    onSettled: () => {
      // Đơn có thể đã tạo (kể cả khi xác nhận COD lỗi) → cart & snapshot stale.
      qc.invalidateQueries({ queryKey: ["cart"] });
      qc.invalidateQueries({ queryKey: checkoutKeys.all });
    },
  });
}

// Re-export ApplyVoucherResponse for backwards compatibility
export type { ApplyVoucherResponse };

/**
 * useOrderForQr – fetch the held order detail for the ZaloPay QR
 * payment page (`/checkout/qr`). Pass an empty `orderCode` to skip
 * the fetch (e.g. before the URL param is parsed).
 */
export function useOrderForQr(
  orderCode: string,
  options?: { refetchInterval?: number | false },
) {
  return useQuery<QrOrderDetail>({
    queryKey: checkoutKeys.qrOrder(orderCode),
    queryFn: () => getOrderForQrApi(orderCode),
    enabled: orderCode.length > 0,
    staleTime: 3_000,
    refetchInterval: options?.refetchInterval ?? false,
  });
}
