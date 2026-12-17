/**
 * Unit test cho selection.ts — chọn một phần giỏ hàng để thanh toán.
 * Dùng chung bởi /cart (summary) và /checkout (snapshot) → 2 trang cùng số.
 */
import { describe, expect, it } from "vitest";
import {
  parseSelectedItemIds,
  selectCartItems,
  serializeSelectedItemIds,
  shippingFeeFor,
} from "./selection";
import type { BackendCartResponse } from "./api";

function item(id: number, storeId: number, price: number, quantity: number) {
  return {
    id,
    productId: id * 10,
    variantId: id * 100,
    sku: `SKU-${id}`,
    storeId,
    storeName: `Store ${storeId}`,
    productName: `P${id}`,
    variantName: "V",
    imageUrl: null,
    price,
    stockQuantity: 99,
    quantity,
    itemSubtotal: price * quantity,
  };
}

/** Shop 1: 200k + 150k = 350k (freeship). Shop 2: 100k (ship 30k). */
const CART: BackendCartResponse = {
  id: 1,
  userId: 9,
  storeGroups: [
    {
      storeId: 1,
      storeName: "Store 1",
      storeBadge: "Mall",
      estimatedDeliveryLabel: "Giao vào 19 Th12 - 21 Th12",
      shippingMethodLabel: "Tiêu chuẩn",
      shippingFee: 0,
      items: [item(11, 1, 200_000, 1), item(12, 1, 75_000, 2)],
      storeSubtotal: 350_000,
    },
    {
      storeId: 2,
      storeName: "Store 2",
      storeBadge: "",
      estimatedDeliveryLabel: "Giao vào 19 Th12 - 21 Th12",
      shippingMethodLabel: "Tiêu chuẩn",
      shippingFee: 30_000,
      items: [item(21, 2, 100_000, 1)],
      storeSubtotal: 100_000,
    },
  ],
  totalItems: 4,
  subtotal: 450_000,
  totalShippingFee: 30_000,
  totalAmount: 480_000,
  grandTotal: 450_000,
  vibeCareFeePerOrder: 15_000,
};

describe("shippingFeeFor (mirror BE CheckoutProperties.shippingFeeFor)", () => {
  it("dưới ngưỡng 300k -> 30k", () => {
    expect(shippingFeeFor(299_999)).toBe(30_000);
  });
  it("từ 300k trở lên -> miễn phí", () => {
    expect(shippingFeeFor(300_000)).toBe(0);
  });
});

describe("parseSelectedItemIds / serializeSelectedItemIds", () => {
  it("thiếu param -> null (= chọn tất cả)", () => {
    expect(parseSelectedItemIds(undefined)).toBeNull();
    expect(parseSelectedItemIds("")).toBeNull();
  });
  it("CSV -> mảng id, bỏ giá trị rác/trùng", () => {
    expect(parseSelectedItemIds("12,abc,21,12,-3")).toEqual([12, 21]);
  });
  it("array param -> lấy phần tử đầu", () => {
    expect(parseSelectedItemIds(["5,6", "7"])).toEqual([5, 6]);
  });
  it("serialize -> CSV", () => {
    expect(serializeSelectedItemIds([21, 11])).toBe("21,11");
  });
});

describe("selectCartItems", () => {
  it("null -> giữ nguyên giỏ (chọn tất cả)", () => {
    expect(selectCartItems(CART, null)).toBe(CART);
  });

  it("chọn đủ cả shop -> giữ phí ship BE trả cho shop đó", () => {
    const res = selectCartItems(CART, new Set([21]));
    expect(res.storeGroups).toHaveLength(1);
    expect(res.storeGroups[0].shippingFee).toBe(30_000);
    expect(res.subtotal).toBe(100_000);
    expect(res.totalShippingFee).toBe(30_000);
    expect(res.totalAmount).toBe(130_000);
    expect(res.totalItems).toBe(1);
  });

  it("chọn một phần shop -> tính lại tạm tính + phí ship theo ngưỡng freeship", () => {
    // Shop 1 chỉ còn 200k (< 300k) -> mất freeship, phí 30k.
    const res = selectCartItems(CART, new Set([11]));
    expect(res.storeGroups[0].items.map((i) => i.id)).toEqual([11]);
    expect(res.storeGroups[0].storeSubtotal).toBe(200_000);
    expect(res.storeGroups[0].shippingFee).toBe(30_000);
    expect(res.totalAmount).toBe(230_000);
  });

  it("bỏ shop không còn item nào được chọn + cộng dồn đúng nhiều shop", () => {
    const res = selectCartItems(CART, new Set([12, 21]));
    expect(res.storeGroups.map((g) => g.storeId)).toEqual([1, 2]);
    expect(res.storeGroups[0].storeSubtotal).toBe(150_000);
    expect(res.subtotal).toBe(250_000);
    expect(res.totalShippingFee).toBe(60_000);
    expect(res.totalAmount).toBe(310_000);
    expect(res.grandTotal).toBe(250_000);
    expect(res.totalItems).toBe(3);
  });

  it("không chọn gì -> giỏ rỗng, tổng 0", () => {
    const res = selectCartItems(CART, new Set());
    expect(res.storeGroups).toEqual([]);
    expect(res.totalAmount).toBe(0);
    expect(res.totalItems).toBe(0);
  });
});
