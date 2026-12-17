/**
 * Unit tests cho mapToProductCardProps.
 *
 * Rule: test phải cover các branch quan trọng:
 *  - minPrice < maxPrice là KHOẢNG GIÁ giữa các phân loại, KHÔNG phải giảm giá
 *    → chỉ price = minPrice, không originalPrice / discountPercent (BE không có giá gốc)
 *  - maxPrice = 0 (edge case) → tránh chia cho 0
 *  - totalSold null/undefined → soldCount undefined
 *  - location = storeName
 */

import { describe, expect, it } from "vitest";

import type { RecommendedProductResponse } from "@/features/homepage/api";
import { PLACEHOLDER_PRODUCT } from "@/lib/images/placeholders";

import { mapToProductCardProps } from "./map-to-product-card";

const baseProduct: RecommendedProductResponse = {
  id: 1,
  storeId: 10,
  storeName: "Sony Audio",
  name: "Sony WF-C500",
  imageUrl: "https://example.com/x.jpg",
  minPrice: 990000,
  maxPrice: 1520000,
  totalStock: 100,
  totalSold: 1800,
  label: null,
};

describe("mapToProductCardProps", () => {
  it("maps minPrice → price and does not invent a discount from the variant price range", () => {
    // 990.000₫ (50ml) .. 1.520.000₫ (200ml) is a price range, not a 35% sale.
    const props = mapToProductCardProps(baseProduct);
    expect(props.price).toBe(990000);
    expect(props.originalPrice).toBeUndefined();
    expect(props.discountPercent).toBeUndefined();
  });

  it("omits originalPrice when minPrice == maxPrice (no discount)", () => {
    const props = mapToProductCardProps({ ...baseProduct, minPrice: 1000000, maxPrice: 1000000 });
    expect(props.price).toBe(1000000);
    expect(props.originalPrice).toBeUndefined();
    expect(props.discountPercent).toBeUndefined();
  });

  it("handles maxPrice = 0 without division by zero (no discount)", () => {
    const props = mapToProductCardProps({ ...baseProduct, minPrice: 0, maxPrice: 0 });
    expect(props.price).toBe(0);
    expect(props.originalPrice).toBeUndefined();
    expect(props.discountPercent).toBeUndefined();
  });

  it("maps totalSold → soldCount", () => {
    const props = mapToProductCardProps({ ...baseProduct, totalSold: 4500 });
    expect(props.soldCount).toBe(4500);
  });

  it("handles totalSold = 0 → soldCount = 0", () => {
    const props = mapToProductCardProps({ ...baseProduct, totalSold: 0 });
    expect(props.soldCount).toBe(0);
  });

  it("maps storeName → location", () => {
    const props = mapToProductCardProps({ ...baseProduct, storeName: "Apple Flagship Store" });
    expect(props.location).toBe("Apple Flagship Store");
  });

  it("maps name → imageAlt + title", () => {
    const props = mapToProductCardProps(baseProduct);
    expect(props.title).toBe("Sony WF-C500");
    expect(props.imageAlt).toBe("Sony WF-C500");
  });

  it("falls back to placeholder image when imageUrl is empty", () => {
    const props = mapToProductCardProps({ ...baseProduct, imageUrl: "" });
    expect(props.imageUrl).toBe(PLACEHOLDER_PRODUCT);
  });

  it("does not set rating (BE chưa trả)", () => {
    const props = mapToProductCardProps(baseProduct);
    expect(props.rating).toBeUndefined();
  });
});
