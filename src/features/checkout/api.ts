/**
 * Checkout API layer – maps frontend domain types → real backend API.
 *
 * Backend endpoints discovered from http://180.93.137.28/swagger-ui/:
 *
 * | Frontend need            | Backend endpoint                        |
 * |--------------------------|-----------------------------------------|
 * | Checkout snapshot         | GET  /api/v1/cart                      |
 * | Addresses                | GET  /api/v1/users/addresses           |
 * | Submit multi-order       | POST /api/v1/orders/checkout            |
 * | Apply voucher            | POST /api/v1/vouchers/apply            |
 * | Platform vouchers list   | GET  /api/v1/vouchers/platform         |
 * | Shop vouchers list       | GET  /api/v1/vouchers/store/{storeId}  |
 *
 * NOTE: Backend has NO separate /checkout endpoints. Cart IS the checkout
 * snapshot. Payment method is NOT in submit body — ZaloPay handles it.
 */
import Decimal from "decimal.js";
import { selectCartItems } from "@/features/cart/selection";
import { apiFetch } from "@/lib/api";
import { formatVND } from "@/lib/format";
import type {
  Address,
  ApplyVoucherResponse,
  CheckoutData,
  CheckoutItem,
  CheckoutShopGroup,
  OrderSubmitResponse,
  SubmitOrderRequest,
  Voucher,
} from "./types";

// ─── Backend DTO types (matching live spec docs/api-research/swagger.json, 2026-12-16) ──

/** CartItemResponse. */
interface BackendCartItem {
  id: number;
  productId: number;
  variantId: number;
  sku?: string;
  productName: string;
  variantName: string;
  imageUrl: string;
  price: number;
  /** Thêm trong Swagger 2026-10-17: stock tồn kho của variant (M.4). */
  stockQuantity?: number;
  quantity: number;
  /** Batch A #13: spec dùng `itemSubtotal` (không phải `subtotal`). */
  itemSubtotal: number;
  storeId?: number;
  storeName?: string;
}

interface BackendCartStoreGroup {
  storeId: number;
  storeName: string;
  storeBadge?: "Mall" | "OfficialMall" | "";
  estimatedDeliveryLabel: string;
  shippingMethodLabel: string;
  shippingFee: number;
  items: BackendCartItem[];
  /**
   * BE Swagger 2026-10-18 đổi tên từ `shopSubtotal` (cũ) → `storeSubtotal`.
   * Fix Bug #1 (2026-10-18): "giá = 0" trên /checkout do FE đọc
   * `g.shopSubtotal` (undefined).
   */
  storeSubtotal: number;
}

interface BackendCartResponse {
  id: number;
  userId: number;
  storeGroups: BackendCartStoreGroup[];
  subtotal: number;
  totalShippingFee: number;
  totalItems: number;
  /** Thêm trong Swagger 2026-10-17: tổng tiền hàng (subtotal). Optional cho backward compat. */
  totalAmount?: number;
  /** Thêm trong Swagger 2026-10-17: tổng cuối (subtotal + ship - discount). Optional. */
  grandTotal?: number;
  /** BE-4 (chờ BE, handoff 2026-12-16): phí VibeCare/đơn. Vắng = chưa hỗ trợ. */
  vibeCareFeePerOrder?: number;
}

/** AddressResponse (Batch A #11). */
interface BackendAddress {
  id: number;
  contactName: string;
  phone: string;
  province: string;
  district: string;
  ward: string;
  detailAddress: string;
  latitude?: number;
  longitude?: number;
  isDefault: boolean;
  createdAt?: string;
  updatedAt?: string;
}

/**
 * VoucherResponse (Batch A #12).
 * Giá trị live (xác minh 2026-12-16): discountType ∈ FIXED | FIXED_AMOUNT |
 * PERCENT (PERCENT thang 0–100); status ACTIVE (BE còn INACTIVE/EXPIRED).
 */
interface BackendVoucher {
  id: number;
  code: string;
  storeId?: number | null;
  discountType: string;
  discountValue: number;
  minOrderAmount?: number | null;
  maxDiscountAmount?: number | null;
  totalQuantity?: number | null;
  usedQuantity?: number | null;
  userUsageLimit?: number | null;
  startTime?: string | null;
  endTime?: string | null;
  status: string;
  createdAt?: string;
}

/**
 * Request body cho POST /vouchers/apply theo Swagger 2026-10-17.
 * Required: code, subtotalAmount. Optional: storeId.
 * (Trước đây FE gửi { orderAmount, voucherCode, storeId? } — đã refactor.)
 */
interface BackendApplyVoucherRequest {
  code: string;
  subtotalAmount: number;
  storeId?: number;
}

/**
 * Response từ POST /vouchers/apply theo Swagger 2026-10-17.
 * BE trả ApiResponse<VoucherCalculationResponse>, apiFetch unwrap 1 lần
 * → FE nhận trực tiếp VoucherCalculationResponse.
 * KHÔNG còn full voucher object — chỉ có id + code + 2 số tiền.
 */
interface BackendVoucherCalculation {
  voucherId: number;
  code: string;
  discountAmount: number;
  finalAmount: number;
}

/** OrderItemResponse (Batch A #14). */
interface BackendOrderItem {
  id: number;
  variantId: number;
  flashSaleItemId?: number | null;
  productName: string;
  variantName: string;
  imageUrl: string;
  priceAtPurchase: number;
  quantity: number;
  itemSubtotal: number;
}

/** OrderResponse — subset FE dùng (Batch A #14). */
interface BackendOrder {
  id: number;
  orderCode: string;
  storeId: number;
  storeName: string;
  status: string;
  paymentMethod?: string | null;
  paymentStatus: string | null;
  items: BackendOrderItem[];
  subtotalAmount: number;
  voucherDiscountAmount: number;
  totalAmount: number;
  paymentUrl?: string | null;
  qrCodeUrl?: string | null;
  expiresAt?: string | null;
}

// ─── Adapters ──────────────────────────────────────────────────────────────

function adaptAddress(a: BackendAddress): Address {
  return {
    id: a.id,
    recipientName: a.contactName,
    phone: a.phone,
    street: a.detailAddress,
    ward: a.ward,
    district: a.district,
    city: a.province,
    isDefault: a.isDefault,
  };
}

function adaptCartItem(i: BackendCartItem): CheckoutItem {
  return {
    id: i.id,
    variantId: i.variantId,
    productName: i.productName,
    variantName: i.variantName,
    imageUrl: i.imageUrl,
    price: i.price,
    quantity: i.quantity,
    itemSubtotal: i.itemSubtotal,
  };
}

function adaptShopGroup(g: BackendCartStoreGroup): CheckoutShopGroup {
  return {
    storeId: g.storeId,
    storeName: g.storeName,
    storeBadge: g.storeBadge,
    estimatedDeliveryLabel: g.estimatedDeliveryLabel,
    shippingMethodLabel: g.shippingMethodLabel,
    shippingFee: g.shippingFee,
    items: g.items.map(adaptCartItem),
    // Fix Bug #1: map từ BE `storeSubtotal` → FE domain `shopSubtotal`.
    shopSubtotal: g.storeSubtotal,
  };
}

function adaptVoucher(
  v: BackendVoucher,
  scope: "SHOP" | "PLATFORM" = "PLATFORM",
): Voucher {
  const endDate = v.endTime ? new Date(v.endTime) : null;
  const isPercent = v.discountType?.toUpperCase() === "PERCENT";
  const maxDiscount = v.maxDiscountAmount ?? undefined;

  // Thứ tự ưu tiên: BE tắt/hết hạn → quá endTime → hết lượt.
  // Live: voucher quá endTime vẫn trả status ACTIVE → phải tự xét endTime.
  const beStatus = v.status?.toUpperCase();
  let status: NonNullable<Voucher["status"]> = "ACTIVE";
  if (beStatus === "EXPIRED") status = "EXPIRED";
  else if (beStatus !== "ACTIVE") status = "DISABLED";
  else if (endDate && endDate < new Date()) status = "EXPIRED";
  else if (
    v.totalQuantity != null &&
    v.usedQuantity != null &&
    v.usedQuantity >= v.totalQuantity
  )
    status = "EXHAUSTED";
  const isDisabled = status !== "ACTIVE";

  let discountLabel = "";
  if (isPercent) {
    // PERCENT thang 0–100 (vd 10 = 10%) — không nhân 100.
    discountLabel = `${new Decimal(v.discountValue).toString()}%`;
    if (maxDiscount) {
      discountLabel += ` (tối đa ${formatVND(maxDiscount)})`;
    }
  } else if (v.discountValue) {
    discountLabel = formatVND(v.discountValue);
  }

  return {
    id: v.id,
    code: v.code,
    // VoucherResponse không có label/description → hiển thị mã.
    label: v.code,
    scope,
    discountAmount: isPercent ? undefined : v.discountValue,
    // Domain FE: phân số (0.1 = 10%).
    discountPercent: isPercent
      ? new Decimal(v.discountValue).div(100).toNumber()
      : undefined,
    maxDiscount,
    minOrderValue: v.minOrderAmount ?? undefined,
    expiresAt: v.endTime ?? undefined,
    expiresAtLabel: endDate
      ? endDate.toLocaleDateString("vi-VN", {
          day: "2-digit",
          month: "2-digit",
          year: "numeric",
        })
      : undefined,
    status,
    discountLabel,
    isDisabled,
    // Chỉ giữ chuỗi cũ cho EXPIRED; trạng thái khác để component tự fallback
    // (không thêm text hard-code mới — i18n.mdc).
    disabledReason: status === "EXPIRED" ? "Mã đã hết hạn" : undefined,
  };
}

function adaptOrderResponse(
  orders: BackendOrder[],
  paymentMethod: "ZALOPAY" | "COD",
): OrderSubmitResponse {
  // Primary order = the one with the highest amount (first in list)
  const primary = orders[0] ?? orders[0];
  return {
    // Batch A #14: nối "," không khoảng trắng (consumer split(",")).
    orderCode: orders.map((o) => o.orderCode).join(","),
    paymentUrl: primary?.paymentUrl ?? undefined,
    qrCodeUrl: primary?.qrCodeUrl ?? undefined,
    expiresAt: primary?.expiresAt ?? undefined,
    status:
      paymentMethod === "COD"
        ? ("PENDING_PAYMENT" as const)
        : primary?.paymentStatus === "SUCCESS"
          ? ("PAID" as const)
          : ("PENDING_PAYMENT" as const),
    orderIds: orders.map((o) => o.id),
    orders: orders.map((o) => ({
      id: o.id,
      orderCode: o.orderCode,
      status: o.status,
    })),
  };
}

/** Cart → CheckoutData adapter. Assumes default address will be set by caller. */
function adaptCartToCheckout(
  cart: BackendCartResponse,
  addresses: Address[],
  paymentMethod: "ZALOPAY" | "COD" = "ZALOPAY",
): CheckoutData {
  const defaultAddr = addresses.find((a) => a.isDefault) ?? addresses[0] ?? null;
  const shopGroups = cart.storeGroups.map(adaptShopGroup);
  const goodsSubtotal = cart.subtotal;
  const shippingFee = cart.totalShippingFee;
  const totalDiscount = 0; // No vouchers applied yet
  // M.3: Ưu tiên grandTotal từ BE (Swagger 2026-10-17). Fallback tính local
  // nếu BE response chưa có (backward compat với version cũ).
  const grandTotal =
    cart.grandTotal !== undefined
      ? cart.grandTotal
      : goodsSubtotal + shippingFee - totalDiscount;

  return {
    id: String(cart.id),
    userId: cart.userId,
    selectedAddress: defaultAddr,
    addresses,
    shopGroups,
    goodsSubtotal,
    shippingFee,
    totalDiscount,
    grandTotal,
    appliedPlatformVoucher: null,
    paymentMethod,
    totalItems: cart.totalItems,
    totalOrders: shopGroups.length,
    vibeCareFeePerOrder: cart.vibeCareFeePerOrder ?? 0,
  };
}

// ─── API functions ──────────────────────────────────────────────────────────

/**
 * GET /api/v1/cart – cart snapshot used as checkout data.
 * Backend does NOT have a separate /checkout endpoint.
 */
export async function getCart(): Promise<BackendCartResponse> {
  return apiFetch<BackendCartResponse>("/api/v1/cart");
}

/** GET /api/v1/users/addresses */
export async function getAddresses(): Promise<Address[]> {
  const res = await apiFetch<
    { data: BackendAddress[] } | BackendAddress[]
  >("/api/v1/users/addresses");
  const list = Array.isArray(res) ? res : res.data;
  return list.map(adaptAddress);
}

/**
 * GET /api/v1/vouchers/platform – platform vouchers available to user.
 */
export async function getPlatformVouchers(): Promise<Voucher[]> {
  const res = await apiFetch<{ data: BackendVoucher[] } | BackendVoucher[]>(
    "/api/v1/vouchers/platform",
  );
  const list = Array.isArray(res) ? res : res.data;
  return list.map((v) => adaptVoucher(v, "PLATFORM"));
}

/**
 * GET /api/v1/vouchers/store/{storeId} – shop vouchers for a specific store.
 */
export async function getShopVouchers(storeId: number): Promise<Voucher[]> {
  const res = await apiFetch<{ data: BackendVoucher[] } | BackendVoucher[]>(
    `/api/v1/vouchers/store/${storeId}`,
  );
  const list = Array.isArray(res) ? res : res.data;
  return list.map((v) => adaptVoucher(v, "SHOP"));
}

/**
 * getAvailableVouchers – alias for selecting between platform & shop voucher lists.
 * Used by useAvailableVouchers hook.
 */
export async function getAvailableVouchers(input: {
  scope: "SHOP" | "PLATFORM";
  storeId?: number;
}): Promise<Voucher[]> {
  if (input.scope === "PLATFORM") return getPlatformVouchers();
  if (input.storeId) return getShopVouchers(input.storeId);
  return [];
}

/**
 * POST /api/v1/vouchers/apply – validate and preview voucher application.
 *
 * Swagger 2026-10-17:
 * - Request:  { code, subtotalAmount, storeId? } (required: code, subtotalAmount)
 * - Response: { voucherId, code, discountAmount, finalAmount }
 *
 * FE tự build `applied` = (discountAmount > 0).
 * Caller cần match voucher trong cache theo `code` để có full Voucher object
 * cho UI (vì BE response KHÔNG trả full voucher).
 */
export async function applyVoucher(input: {
  voucherCode: string;
  orderAmount: number;
  storeId?: number;
}): Promise<ApplyVoucherResponse> {
  const body: BackendApplyVoucherRequest = {
    code: input.voucherCode,
    subtotalAmount: input.orderAmount,
  };
  if (input.storeId !== undefined) {
    body.storeId = input.storeId;
  }

  const calc = await apiFetch<BackendVoucherCalculation>(
    "/api/v1/vouchers/apply",
    {
      method: "POST",
      json: body,
    },
  );

  const applied = calc.discountAmount > 0;
  return {
    applied,
    voucherId: calc.voucherId,
    code: calc.code,
    discountAmount: calc.discountAmount,
    finalAmount: calc.finalAmount,
    // Backward-compat aliases:
    grandTotal: calc.finalAmount,
    totalDiscount: calc.discountAmount,
    // Stub Voucher tối thiểu để tránh null/undefined ở caller cũ.
    // Caller NÊN match voucher trong cache theo `code` để có full info.
    voucher: adaptVoucher(
      {
        id: calc.voucherId,
        code: calc.code,
        discountType: "FIXED",
        discountValue: calc.discountAmount,
        status: "ACTIVE",
      },
      input.storeId ? "SHOP" : "PLATFORM",
    ),
  };
}

/**
 * POST /api/v1/orders/checkout – submit multi-shop cart as separate orders.
 *
 * Backend request (from Swagger 2026-10-18):
 * {
 *   shippingAddressId: number,
 *   storeOrders: [{
 *     storeId: number,
 *     items: [{ variantId: number, quantity: number }],   // REQUIRED
 *     voucherCode?: string
 *   }]
 * }
 *
 * Idempotency-Key sent via header (rule §8 mục 3).
 *
 * Bug #2 (2026-10-18): FE trước đây chỉ gửi { storeId, voucherCode } — thiếu
 * `items[]` → BE trả 400 do `items` là required. Fix: caller phải truyền
 * `items` trong `shopSelections`, FE build sang `items[]` cho mỗi storeOrder.
 *
 * Batch D (2026-12-16): `platformVoucherCode`, `storeOrders[].buyerNote`,
 * `storeOrders[].vibeCare` chưa có ở BE (handoff
 * docs/handoffs/2026-12-16-fe-request-be-checkout-contract.md). Chỉ gửi khi
 * caller truyền — caller chỉ truyền khi cờ tương ứng bật (feature-flags.ts).
 */
export async function submitOrder(
  payload: SubmitOrderRequest,
  idempotencyKey: string,
): Promise<OrderSubmitResponse> {
  const storeOrders = payload.shopSelections.map((s) => ({
    storeId: s.storeId,
    items: s.items.map((it) => ({
      variantId: it.variantId,
      quantity: it.quantity,
    })),
    voucherCode: s.shopVoucherCode,
    // Batch D: field BE chưa có (handoff 2026-12-16) — chỉ gửi khi caller truyền.
    ...(s.buyerNote ? { buyerNote: s.buyerNote } : {}),
    ...(s.vibeCare ? { vibeCare: true } : {}),
  }));

  const body = {
    shippingAddressId: payload.addressId,
    storeOrders,
    paymentMethod: payload.paymentMethod,
    ...(payload.platformVoucherCode
      ? { platformVoucherCode: payload.platformVoucherCode }
      : {}),
  };

  const res = await apiFetch<BackendOrder[]>(
    "/api/v1/orders/checkout",
    {
      method: "POST",
      json: body,
      // Batch A #15: BE đọc header "Idempotency-Key".
      headers: {
        "Idempotency-Key": idempotencyKey,
      },
    },
  );

  // 2026-10-19 fix: apiFetch (client.ts:295-304) auto-unwrap `payload.data`,
  // nên `res` đã là BackendOrder[] chứ không phải `{ data: BackendOrder[] }`.
  // Bug trước: `res.data` = undefined → adaptOrderResponse crash.
  return adaptOrderResponse(res, payload.paymentMethod);
}

/**
 * getCheckout – builds CheckoutData from cart + addresses.
 * This replaces the non-existent /checkout endpoint.
 *
 * 2026-12-17: `itemIds` = cart item id user chọn ở /cart (`?items=`).
 * `null`/không truyền → cả giỏ. Lọc + tính lại tổng bằng `selectCartItems`
 * (dùng chung với /cart để 2 trang cùng số).
 */
export async function getCheckout(
  itemIds: number[] | null = null,
): Promise<CheckoutData> {
  const [cart, addresses] = await Promise.all([
    getCart(),
    getAddresses(),
  ]);
  const selected = selectCartItems(cart, itemIds ? new Set(itemIds) : null);
  return adaptCartToCheckout(selected, addresses, "ZALOPAY");
}

// ─── QR payment page data layer ───────────────────────────────────────────

import type { QrOrderDetail } from "./types";

export type { QrOrderDetail } from "./types";

/**
 * GET /api/v1/orders/{orderCode}/qr – fetch the held order detail used
 * to render the QR payment page. Falls back to a mock if the backend
 * route is not yet available (rule §7 — wire to real API when ready).
 */
export async function getOrderForQr(orderCode: string): Promise<QrOrderDetail> {
  return apiFetch<QrOrderDetail>(
    `/api/v1/orders/${encodeURIComponent(orderCode)}/qr`,
  );
}

// ─── Re-export types for external use ──────────────────────────────────────
export type {
  BackendCartResponse,
  BackendCartItem,
  BackendCartStoreGroup,
  BackendAddress,
  BackendVoucher,
};
