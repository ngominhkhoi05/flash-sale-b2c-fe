/**
 * Orders – types dùng cho trang đặt hàng thành công (`/checkout/success`).
 *
 * OrderSuccessView là aggregate nhiều BackendOrderDetail (1 đơn / shop)
 * thành 1 view duy nhất hiển thị trên trang success.
 *
 * - orderCodes: mảng mã đơn BE trả (thường là ["FS-...", "TZ-..."])
 * - grandTotal: tổng cộng tất cả đơn (sum totalAmount)
 * - address: shipping address từ 1 trong các orders (giống nhau)
 * - orders: 1 row / shop, hiển thị tóm tắt trong breakdown card
 */

import type {
  BackendOrderAddress,
  BackendOrderDetail,
  BackendOrderItem,
} from "./api";

/** Tóm tắt 1 đơn trong OrderSuccessView. */
export interface OrderSuccessRow {
  /** Id số của đơn — route `/orders/[id]` cần id, không nhận orderCode. Mock có thể thiếu. */
  orderId?: number;
  orderCode: string;
  storeId: number;
  storeName: string;
  storeBadge?: "Mall" | "OfficialMall" | "";
  amount: number;
  paymentStatus: string;
  paymentMethod: "ZALOPAY" | "COD";
  /** Trạng thái đơn từ BE (vd CONFIRMED) — dùng để xác nhận COD (Batch E #9). */
  status: string;
}

/** Address snapshot cho trang success. */
export interface OrderSuccessAddress {
  recipientName: string;
  phone: string;
  fullAddress: string;
}

/** Top-level view cho trang `/checkout/success`. */
export interface OrderSuccessView {
  orderCodes: string[];
  grandTotal: number;
  totalItems: number;
  totalOrders: number;
  address: OrderSuccessAddress;
  orders: OrderSuccessRow[];
  /** UI-only label đã format sẵn, vd: "Dự kiến giao ngày mai". */
  estimatedDeliveryLabel: string;
}

/**
 * Adapter: chuyển 1+ OrderResponse (`GET /orders/by-codes`) thành OrderSuccessView.
 *
 * Logic:
 *  - Địa chỉ lấy từ field phẳng của đơn đầu tiên (`recipientName`,
 *    `recipientPhone`, `shippingAddressText` — spec live, Batch E).
 *  - Tổng tiền = sum totalAmount (số BE trả, không tự tính lại).
 *  - Tổng sản phẩm = sum items.length.
 *  - estimatedDeliveryLabel: mặc định "Dự kiến giao ngày mai"
 *    (sau này có thể tính từ confirmedAt + shipping sla).
 */
export function adaptOrdersToSuccessView(
  orders: OrderResponse[],
): OrderSuccessView {
  const first = orders[0];
  const grandTotal = orders.reduce((sum, o) => sum + o.totalAmount, 0);
  const totalItems = orders.reduce((sum, o) => sum + (o.items?.length ?? 0), 0);

  return {
    orderCodes: orders.map((o) => o.orderCode),
    grandTotal,
    totalItems,
    totalOrders: orders.length,
    address: {
      recipientName: first?.recipientName ?? "",
      phone: first?.recipientPhone ?? "",
      fullAddress: first?.shippingAddressText ?? "",
    },
    orders: orders.map((o) => ({
      orderId: o.id,
      orderCode: o.orderCode,
      storeId: o.storeId,
      storeName: o.storeName,
      amount: o.totalAmount,
      paymentStatus: o.paymentStatus ?? "",
      paymentMethod: o.paymentMethod === "COD" ? "COD" : "ZALOPAY",
      status: o.status,
    })),
    estimatedDeliveryLabel: "Dự kiến giao ngày mai",
  };
}

// ─── Batch E (2026-12-17) — trạng thái trang QR + Success ───────────────────

/** Trạng thái đơn đã được xác nhận (đã trả ZaloPay hoặc COD đã xác nhận) trở về sau. */
const SETTLED_ORDER_STATUSES: ReadonlySet<string> = new Set([
  "PAID",
  "CONFIRMED",
  "SHIPPING",
  "SHIPPED",
  "COMPLETED",
]);

function isCancelledStatus(status: string): boolean {
  return status.startsWith("CANCELLED");
}

type OrderStatusFields = Pick<OrderResponse, "status" | "paymentStatus">;

/** Đơn không cần thanh toán thêm: payment SUCCESS hoặc đơn đã CONFIRMED+. */
export function isOrderSettled(order: OrderStatusFields): boolean {
  return order.paymentStatus === "SUCCESS" || SETTLED_ORDER_STATUSES.has(order.status);
}

export type QrPaymentState =
  | { kind: "empty" }
  | { kind: "success" }
  | { kind: "failed"; orderCode: string }
  | { kind: "expired"; orderCode: string }
  | {
      kind: "pending";
      /** Đơn chưa thanh toán đầu tiên — hiển thị QR của đơn này. */
      current: OrderResponse;
      /** Vị trí (1-based) của `current` trong danh sách đơn. */
      position: number;
      total: number;
      unpaidOrderIds: number[];
    };

/**
 * Trạng thái trang `/checkout/qr` từ dữ liệu BE (chỉ tin backend, §8.5).
 * Thứ tự: hết đơn → tất cả đã trả → có đơn FAILED → hết hạn (giờ server) → chờ.
 */
export function resolveQrPaymentState(
  orders: OrderResponse[],
  serverNowMs: number,
): QrPaymentState {
  if (orders.length === 0) return { kind: "empty" };
  const unpaid = orders.filter((o) => !isOrderSettled(o));
  if (unpaid.length === 0) return { kind: "success" };

  const failed = unpaid.find(
    (o) => o.paymentStatus === "FAILED" || o.status === "PAYMENT_FAILED",
  );
  if (failed) return { kind: "failed", orderCode: failed.orderCode };

  const expired = unpaid.find(
    (o) =>
      isCancelledStatus(o.status) ||
      (o.expiresAt !== null && Date.parse(o.expiresAt) <= serverNowMs),
  );
  if (expired) return { kind: "expired", orderCode: expired.orderCode };

  const current = unpaid[0];
  return {
    kind: "pending",
    current,
    position: orders.indexOf(current) + 1,
    total: orders.length,
    unpaidOrderIds: unpaid.map((o) => o.id),
  };
}

export type SuccessGate = "ok" | "awaitingPayment" | "codNotConfirmed";

/**
 * Trang success chỉ hiển thị "thành công" khi BE xác nhận (Batch E #9):
 *  - ZaloPay: paymentStatus SUCCESS, chưa thì quay lại trang QR.
 *  - COD: đơn đã CONFIRMED trở về sau.
 */
export function resolveSuccessGate(rows: OrderSuccessRow[]): SuccessGate {
  if (rows.some((r) => r.paymentMethod === "ZALOPAY" && r.paymentStatus !== "SUCCESS")) {
    return "awaitingPayment";
  }
  if (rows.some((r) => r.paymentMethod === "COD" && !SETTLED_ORDER_STATUSES.has(r.status))) {
    return "codNotConfirmed";
  }
  return "ok";
}

// ─── OrderFailedView (trang `/checkout/failed`) ─────────────────────────────

/**
 * Voucher warning hiển thị trên trang failed khi user chưa thanh toán
 * nhưng có voucher Flash Sale sắp hết hạn.
 */
export interface OrderFailedVoucherWarning {
  /** Mô tả voucher, vd: "voucher Flash Sale giảm 80K" */
  description: string;
  /** ISO datetime — deadline giữ voucher */
  expiresAt: string;
}

/** Top-level view cho trang `/checkout/failed`. */
export interface OrderFailedView {
  orderCodes: string[];
  /** Mã giao dịch từ payment gateway, vd: "261001_000245" */
  transactionId: string;
  /** Tổng tiền (hiển thị đỏ) */
  grandTotal: number;
  /** Thời điểm hết hạn giữ chỗ (ISO datetime từ BE) */
  heldUntil: string;
  /** Lý do từ chối từ BE, vd: "Tài khoản không đủ số dư..." */
  rejectionReason: string;
  /** Voucher sắp hết hạn (optional) */
  voucherWarning?: OrderFailedVoucherWarning;
  /** Snapshot địa chỉ giao hàng (giống success view) */
  address: OrderSuccessAddress;
  /** Phương thức thanh toán user đang thử (để hiện icon + label) */
  paymentMethod: "ZALOPAY" | "COD";
}

/**
 * Adapter: tạo OrderFailedView từ 1+ BackendOrderDetail.
 *
 * - transactionId: tổng hợp từ orderCode đầu tiên (placeholder khi BE chưa có field riêng)
 * - heldUntil: lấy từ `expiresAt` của order đầu tiên
 * - rejectionReason: lấy từ `cancelReason` (BE tạm dùng để note lý do từ chối) — TODO(api)
 * - grandTotal: sum totalAmount
 * - paymentMethod: lấy từ order đầu tiên
 */
export function adaptOrdersToFailedView(
  orders: BackendOrderDetail[],
  options?: {
    transactionId?: string;
    rejectionReason?: string;
    voucherWarning?: OrderFailedVoucherWarning;
    fallbackAddress?: BackendOrderAddress;
  },
): OrderFailedView {
  const first = orders[0];
  const addressSource = first?.shippingAddress ?? options?.fallbackAddress;
  const grandTotal = orders.reduce((sum, o) => sum + o.totalAmount, 0);
  const firstCode = first?.orderCode ?? "UNKNOWN";

  return {
    orderCodes: orders.map((o) => o.orderCode),
    transactionId:
      options?.transactionId ?? `${firstCode.replace(/-/g, "")}_${Date.now().toString().slice(-6)}`,
    grandTotal,
    heldUntil: first?.expiresAt ?? new Date(Date.now() + 5 * 60 * 1000).toISOString(),
    rejectionReason:
      options?.rejectionReason ??
      first?.cancelReason ??
      "Giao dịch bị từ chối hoặc bị gián đoạn.",
    voucherWarning: options?.voucherWarning,
    address: addressSource
      ? {
          recipientName: addressSource.recipientName,
          phone: addressSource.phone,
          fullAddress: addressSource.fullAddress,
        }
      : { recipientName: "", phone: "", fullAddress: "" },
    paymentMethod: first?.paymentMethod ?? "ZALOPAY",
  };
}

// ─── OrderExpiredView (trang `/checkout/expired`) ──────────────────────────

/**
 * Top-level view cho trang `/checkout/expired` (đơn hết hạn thanh toán).
 *
 * Sau khi hold timeout (5 phút mặc định), BE tự huỷ đơn + restore:
 *  - Voucher VibeMart → trả về ví voucher user
 *  - Voucher shop → mở khoá lại
 *  - Stock sản phẩm → hoàn về kho shop
 *  - Cart items → khôi phục (nếu còn hàng)
 */
export interface OrderExpiredView {
  /** Mã các đơn đã bị huỷ tự động. */
  orderCodes: string[];
  /** Số sản phẩm trong giỏ sau khi restore (dùng cho CTA "Xem lại giỏ hàng (N sản phẩm)"). */
  cartItemCount: number;
  /** Chuỗi tóm tắt cart items, vd: "Áo Polo Oversize (UTC) & Cáp C-to-C (TechZone)". */
  cartItemSummary: string;
  /** Danh sách quyền lợi đã được phục hồi (mỗi phần tử là 1 câu tiếng Việt). */
  restoredBenefits: string[];
  /** Thời điểm hết hạn (ISO datetime từ BE). */
  expiredAt: string;
  /** Thời gian giữ chỗ (phút) — mặc định 5. */
  holdDurationMinutes: number;
}

/**
 * Adapter: tạo OrderExpiredView từ 1+ BackendOrderDetail.
 *
 * - cartItemCount = sum items.length
 * - cartItemSummary = mặc định "(empty)" — BE sẽ trả về chuỗi thật
 * - restoredBenefits = rỗng (BE sẽ build từ cancelled vouchers)
 */
export function adaptOrdersToExpiredView(
  orders: BackendOrderDetail[],
  options?: {
    cartItemSummary?: string;
    restoredBenefits?: string[];
    holdDurationMinutes?: number;
  },
): OrderExpiredView {
  const cartItemCount = orders.reduce((sum, o) => sum + o.items.length, 0);
  return {
    orderCodes: orders.map((o) => o.orderCode),
    cartItemCount,
    cartItemSummary:
      options?.cartItemSummary ??
      (orders.flatMap((o) => o.items.map((it) => it.productName)).join(" & ") ||
        "(không có sản phẩm)"),
    restoredBenefits: options?.restoredBenefits ?? [],
    expiredAt: orders[0]?.cancelledAt ?? new Date().toISOString(),
    holdDurationMinutes: options?.holdDurationMinutes ?? 5,
  };
}

// ─── Batch C (2026-12-16) — OrderResponse phẳng (spec live) ────────────────

/**
 * Subset `OrderResponse` (spec live `docs/api-research/openapi-index.md`) mà
 * trang xác nhận đơn Flash Sale dùng. Địa chỉ là field PHẲNG
 * (`recipientName`, `recipientPhone`, `shippingAddressText`).
 */
export interface OrderResponse {
  id: number;
  orderCode: string;
  storeId: number;
  storeName: string;
  recipientName: string | null;
  recipientPhone: string | null;
  shippingAddressText: string | null;
  subtotalAmount: number;
  voucherDiscountAmount: number | null;
  /** Phí vận chuyển của đơn (BE `shippingFee`). */
  shippingFee?: number | null;
  /** Phần giảm của voucher sàn phân bổ cho đơn này. */
  platformVoucherDiscountAmount?: number | null;
  /** Phí VibeCare (bảo hiểm) của đơn. */
  vibeCareFeeAmount?: number | null;
  totalAmount: number;
  status: string;
  paymentMethod: string | null;
  paymentStatus: string | null;
  /** Hạn giữ chỗ / thanh toán (ISO, backend). */
  expiresAt: string | null;
  items: BackendOrderItem[];
}

/** Dữ liệu trang `/checkout/confirm`: đơn + độ lệch giờ server. */
export interface ConfirmOrdersData {
  orders: OrderResponse[];
  /** serverTime - Date.now() (ms) lúc nhận response; 0 nếu BE không trả timestamp. */
  serverOffsetMs: number;
}
