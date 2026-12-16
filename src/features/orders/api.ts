/**
 * Orders API layer.
 *
 * Backend endpoints (from http://180.93.137.28/swagger-ui):
 * - GET    /api/v1/orders                    → Danh sách đơn hàng của user (query: page, size, status)
 * - GET    /api/v1/orders/{id}              → Chi tiết đơn hàng (dùng id int64)
 * - PATCH  /api/v1/orders/{id}/cancel      → Hủy đơn hàng (dùng id int64)
 *
 * Convention:
 * - Pure function, throw ApiError
 * - Trả về DTO khớp với backend
 */

import Decimal from "decimal.js";
import { apiFetch } from "@/lib/api";

// ─── Backend Response Types ────────────────────────────────────────────────────

/** Order item trong response (khớp Swagger OrderItemResponse) */
export interface BackendOrderItem {
  id: number;
  variantId: number;
  flashSaleItemId: number | null;
  productName: string;
  variantName: string;
  priceAtPurchase: number;
  quantity: number;
  itemSubtotal: number;
  imageUrl?: string | null;
}

/** Shipping address snapshot trong đơn */
export interface BackendOrderAddress {
  recipientName: string;
  phone: string;
  fullAddress: string;
  province: string;
  district: string;
  ward: string;
  detailAddress: string;
}

/** Order detail từ backend */
export interface BackendOrderDetail {
  id: number;
  orderCode: string;
  buyerId: number;
  storeId: number;
  storeName: string;
  status: string;
  paymentStatus: string;
  paymentMethod: "ZALOPAY" | "COD";
  shippingAddress: BackendOrderAddress;
  items: BackendOrderItem[];
  subtotal: number;
  shippingFee: number;
  discountAmount: number;
  voucherCode: string | null;
  totalAmount: number;
  paymentUrl: string | null;
  qrCodeUrl: string | null;
  /** Thời điểm hết hạn giữ chỗ / thanh toán (từ backend, BE dùng field `expiresAt`) */
  expiresAt: string | null;
  createdAt: string;
  confirmedAt: string | null;
  shippedAt: string | null;
  completedAt: string | null;
  cancelledAt: string | null;
  cancelReason: string | null;
}

/** Order summary (danh sách) */
export interface BackendOrderSummary {
  id: number;
  orderCode: string;
  status: string;
  paymentStatus: string;
  paymentMethod?: string;
  totalAmount: number;
  totalItems?: number;
  storeName: string;
  thumbnail?: string | null;
  items?: BackendOrderItem[];
  createdAt: string;
  /** Thời điểm hết hạn (từ backend field `expiresAt`) */
  expiresAt: string | null;
}

/** Page response cho orders list */
export interface BackendOrderPageResponse {
  items: BackendOrderSummary[];
  pageNumber: number;
  pageSize: number;
  totalElements: number;
  totalPages: number;
  isFirst: boolean;
  isLast: boolean;
  hasNext: boolean;
  hasPrevious: boolean;
}

/** Cancel order response */
export interface BackendCancelOrderResponse {
  success: boolean;
  orderCode: string;
  message: string;
}

// ─── Request Types ────────────────────────────────────────────────────────────

/** Query params cho GET /api/v1/orders */
export interface GetOrdersParams {
  page?: number;
  size?: number;
  status?: string;
}

/** Request body cho cancel order */
export interface CancelOrderRequest {
  reason?: string;
}

// ─── API Functions ────────────────────────────────────────────────────────────

/**
 * GET /api/v1/orders
 *
 * Lấy danh sách đơn hàng của user hiện tại.
 *
 * Query params:
 * - page: trang (0-index, mặc định 0)
 * - size: số item trên trang (mặc định 10)
 * - status: lọc theo trạng thái (PENDING_PAYMENT, PAID, etc.)
 */
export async function getOrders(
  params: GetOrdersParams = {}
): Promise<BackendOrderPageResponse> {
  return apiFetch<BackendOrderPageResponse>("/api/v1/orders", {
    method: "GET",
    query: {
      page: params.page ?? 0,
      size: params.size ?? 10,
      ...(params.status ? { status: params.status } : {}),
    },
  });
}

/**
 * GET /api/v1/orders/{id}
 *
 * Lấy chi tiết đơn hàng theo id (int64).
 *
 * Error codes:
 * - 404 ORDER_404 → Không tìm thấy đơn hàng
 * - 403 ORDER_403 → Không có quyền truy cập đơn hàng này
 */
export async function getOrderById(
  orderId: number
): Promise<BackendOrderDetail> {
  const raw = await apiFetch<RawOrderDetail>(`/api/v1/orders/${orderId}`, {
    method: "GET",
  });
  return normalizeOrderDetail(raw);
}

/**
 * Shape `OrderResponse` BE thật trả cho `GET /orders/{id}`: địa chỉ phẳng
 * (`recipientName`, `recipientPhone`, `shippingAddressText`) và
 * `subtotalAmount` / `voucherDiscountAmount` / `platformVoucherDiscountAmount`.
 * Các field cũ (`shippingAddress`, `subtotal`, `discountAmount`) giữ để tương thích.
 */
type RawOrderDetail = Partial<BackendOrderDetail> &
  Pick<BackendOrderDetail, "id" | "orderCode" | "status" | "totalAmount"> & {
    recipientName?: string | null;
    recipientPhone?: string | null;
    shippingAddressText?: string | null;
    subtotalAmount?: number | null;
    voucherDiscountAmount?: number | null;
    platformVoucherDiscountAmount?: number | null;
  };

function normalizeOrderDetail(raw: RawOrderDetail): BackendOrderDetail {
  const shippingAddress: BackendOrderAddress = raw.shippingAddress ?? {
    recipientName: raw.recipientName ?? "",
    phone: raw.recipientPhone ?? "",
    fullAddress: raw.shippingAddressText ?? "",
    province: "",
    district: "",
    ward: "",
    detailAddress: "",
  };
  const discountAmount =
    raw.discountAmount ??
    new Decimal(raw.voucherDiscountAmount ?? 0)
      .plus(raw.platformVoucherDiscountAmount ?? 0)
      .toNumber();
  return {
    ...raw,
    shippingAddress,
    subtotal: raw.subtotal ?? raw.subtotalAmount ?? 0,
    discountAmount,
    shippingFee: raw.shippingFee ?? 0,
  } as BackendOrderDetail;
}

/**
 * PATCH /api/v1/orders/{id}/cancel
 *
 * Hủy đơn hàng (chỉ áp dụng cho đơn chưa thanh toán).
 * Dùng id int64 thay vì orderCode.
 *
 * Request:
 * - reason: lý do hủy (optional)
 *
 * Error codes:
 * - 404 ORDER_404 → Không tìm thấy đơn hàng
 * - 403 ORDER_403 → Không có quyền hủy đơn này
 * - 400 ORDER_400_3 (INVALID_STATUS_TRANSITION) → Đơn không thể hủy ở trạng thái hiện tại
 */
export async function cancelOrderById(
  orderId: number,
  request: CancelOrderRequest = {}
): Promise<BackendCancelOrderResponse> {
  return apiFetch<BackendCancelOrderResponse>(
    `/api/v1/orders/${orderId}/cancel`,
    {
      method: "PATCH",
      json: request,
    }
  );
}

import {
  adaptOrdersToSuccessView,
  type ConfirmOrdersData,
  type OrderExpiredView,
  type OrderResponse,
  type OrderFailedView,
  type OrderSuccessView,
} from "./types";

/**
 * GET nhiều order detail theo orderCode (CSV) qua 1 request duy nhất:
 * `GET /api/v1/orders/by-codes?codes=FS-001,TZ-002`.
 */
export async function getOrdersByCode(
  orderCode: string
): Promise<OrderSuccessView> {
  const codes = orderCode
    .split(",")
    .map((c) => c.trim())
    .filter(Boolean);
  if (codes.length === 0) {
    return adaptOrdersToSuccessView([]);
  }

  const details = await apiFetch<OrderResponse[]>(
    "/api/v1/orders/by-codes",
    {
      method: "GET",
      query: { codes: codes.join(",") },
    }
  );

  return adaptOrdersToSuccessView(details);
}

/** GET /api/v1/orders/{orderCode}/failed-detail */
export async function getOrderFailedDetailByCode(
  orderCode: string
): Promise<OrderFailedView> {
  return apiFetch<OrderFailedView>(
    `/api/v1/orders/${encodeURIComponent(orderCode)}/failed-detail`,
    { method: "GET" }
  );
}

/** GET /api/v1/orders/{orderCode}/expired-detail */
export async function getOrderExpiredDetailByCode(
  orderCode: string
): Promise<OrderExpiredView> {
  return apiFetch<OrderExpiredView>(
    `/api/v1/orders/${encodeURIComponent(orderCode)}/expired-detail`,
    { method: "GET" }
  );
}

/** PATCH /api/v1/orders/{orderId}/payment-method */
export async function updateOrderPaymentMethod(
  orderId: number,
  paymentMethod: "COD" | "ZALOPAY" | "CREDIT_CARD"
): Promise<void> {
  await apiFetch<unknown>(`/api/v1/orders/${orderId}/payment-method`, {
    method: "PATCH",
    json: { paymentMethod },
  });
}

/**
 * GET /api/v1/orders/by-codes?codes=... – dữ liệu trang xác nhận đơn Flash Sale.
 * Đọc `timestamp` của envelope để tính offset giờ server (docs/CLAUDE.md §8.1).
 */
export async function getConfirmOrders(
  orderCode: string
): Promise<ConfirmOrdersData> {
  const codes = orderCode
    .split(",")
    .map((c) => c.trim())
    .filter(Boolean);
  let serverOffsetMs = 0;
  const orders = await apiFetch<OrderResponse[]>("/api/v1/orders/by-codes", {
    method: "GET",
    query: { codes: codes.join(",") },
    onServerTime: (serverTime) => {
      const parsed = Date.parse(serverTime);
      if (!Number.isNaN(parsed)) serverOffsetMs = parsed - Date.now();
    },
  });
  return { orders: Array.isArray(orders) ? orders : [], serverOffsetMs };
}
