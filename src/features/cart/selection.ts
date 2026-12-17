/**
 * Chọn một phần giỏ hàng để thanh toán (pure functions).
 *
 * Dùng chung bởi `/cart` (summary theo item đã tick) và `/checkout`
 * (snapshot chỉ gồm item đã chọn, truyền qua `?items=<cartItemId,...>`),
 * để 2 trang luôn hiển thị cùng một con số.
 *
 * BE (`POST /orders/checkout`) nhận danh sách item tường minh và chỉ xoá khỏi
 * giỏ đúng các variant đã đặt → đặt một phần giỏ là hợp lệ.
 */
import Decimal from "decimal.js";

/**
 * Quy tắc phí ship — MIRROR `app.checkout.*` của BE (CheckoutProperties.java).
 * BE chưa trả các giá trị này trong CartResponse nên FE buộc phải giữ bản sao;
 * chỉ dùng khi chọn MỘT PHẦN item của shop (chọn đủ shop → dùng phí BE trả).
 * Khi BE đổi cấu hình phải cập nhật ở đây.
 */
export const SHIPPING_RULE = {
  feePerOrder: 30_000,
  freeShippingThreshold: 300_000,
} as const;

/** Phí ship 1 đơn shop theo tạm tính (giá gốc × SL, trước voucher). */
export function shippingFeeFor(storeSubtotal: number | Decimal): number {
  const subtotal = new Decimal(storeSubtotal);
  if (SHIPPING_RULE.feePerOrder <= 0) return 0;
  if (subtotal.gte(SHIPPING_RULE.freeShippingThreshold)) return 0;
  return SHIPPING_RULE.feePerOrder;
}

/**
 * Parse `?items=12,21` → `[12, 21]`. Thiếu/rỗng/không hợp lệ → `null`
 * (= chọn tất cả, hành vi cũ của /checkout).
 */
export function parseSelectedItemIds(
  raw: string | string[] | null | undefined,
): number[] | null {
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (!value) return null;
  const ids: number[] = [];
  for (const part of value.split(",")) {
    const trimmed = part.trim();
    if (!/^\d+$/.test(trimmed)) continue;
    const id = Number(trimmed);
    if (id > 0 && !ids.includes(id)) ids.push(id);
  }
  return ids.length > 0 ? ids : null;
}

export function serializeSelectedItemIds(ids: Iterable<number>): string {
  return Array.from(ids).join(",");
}

// Shape tối thiểu — cả BackendCartResponse của cart lẫn của checkout đều khớp.
interface SelectableItem {
  id: number;
  quantity: number;
  itemSubtotal: number;
}
interface SelectableGroup<I extends SelectableItem> {
  items: I[];
  storeSubtotal: number;
  shippingFee: number;
}
interface SelectableCart<I extends SelectableItem, G extends SelectableGroup<I>> {
  storeGroups: G[];
  totalItems: number;
  subtotal: number;
  totalShippingFee: number;
  totalAmount?: number;
  grandTotal?: number;
}

/**
 * Lọc giỏ hàng theo các cart item id được chọn và tính lại tổng.
 * - `null` → trả nguyên giỏ.
 * - Shop chọn đủ → giữ nguyên số BE (phí ship chính xác).
 * - Shop chọn một phần → tạm tính = Σ itemSubtotal, phí ship theo SHIPPING_RULE.
 * - Shop không còn item → bỏ.
 */
export function selectCartItems<
  I extends SelectableItem,
  G extends SelectableGroup<I>,
  C extends SelectableCart<I, G>,
>(cart: C, selectedIds: ReadonlySet<number> | null): C {
  if (selectedIds === null) return cart;

  const storeGroups: G[] = [];
  for (const group of cart.storeGroups) {
    const items = group.items.filter((it) => selectedIds.has(it.id));
    if (items.length === 0) continue;
    if (items.length === group.items.length) {
      storeGroups.push(group);
      continue;
    }
    const storeSubtotal = items.reduce(
      (acc, it) => acc.plus(it.itemSubtotal),
      new Decimal(0),
    );
    storeGroups.push({
      ...group,
      items,
      storeSubtotal: storeSubtotal.toNumber(),
      shippingFee: shippingFeeFor(storeSubtotal),
    });
  }

  const subtotal = storeGroups.reduce(
    (acc, g) => acc.plus(g.storeSubtotal),
    new Decimal(0),
  );
  const totalShippingFee = storeGroups.reduce(
    (acc, g) => acc.plus(g.shippingFee ?? 0),
    new Decimal(0),
  );
  const totalItems = storeGroups.reduce(
    (acc, g) => acc + g.items.reduce((s, it) => s + it.quantity, 0),
    0,
  );

  return {
    ...cart,
    storeGroups,
    totalItems,
    subtotal: subtotal.toNumber(),
    totalShippingFee: totalShippingFee.toNumber(),
    totalAmount: subtotal.plus(totalShippingFee).toNumber(),
    // BE semantics: grandTotal = subtotal (chưa gồm ship).
    grandTotal: subtotal.toNumber(),
  };
}
