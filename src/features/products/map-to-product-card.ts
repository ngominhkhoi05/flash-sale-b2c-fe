/**
 * mapToProductCardProps – shared mapper từ BE shape (RecommendedProductResponse)
 * sang FE shape (ProductCardBaseProps) để render ProductCard.
 *
 * Được dùng bởi:
 *  - Homepage (RecommendedSection)
 *  - Search page (SearchProductGrid)
 *
 * Lưu ý:
 *  - `RecommendedProductResponse` ở đây là FE type trong `src/features/homepage/api.ts`
 *    (id, storeId, storeName, name, imageUrl, minPrice, maxPrice, totalStock,
 *    totalSold, label). Cùng shape với BE `RecommendedProductResponse`.
 *  - `ProductCardBaseProps` ở `src/components/storefront/ProductCard/ProductCard.types.ts`
 *    (imageUrl, imageAlt, title, price, originalPrice, discountPercent, rating,
 *    soldCount, location, ...).
 *
 * Mapping:
 *  - minPrice → price (giá thấp nhất trong các phân loại)
 *  - minPrice..maxPrice là khoảng giá giữa các phân loại (vd 50ml / 200ml), KHÔNG phải
 *    giảm giá → không set originalPrice / discountPercent. BE không trả giá gốc cho
 *    sản phẩm thường; giảm giá thật (Flash Sale) hiển thị ở section riêng.
 *  - totalSold → soldCount
 *  - storeName → location
 *  - rating: BE chưa trả → undefined
 */

import type { ProductCardBaseProps } from "@/components/storefront/ProductCard/ProductCard.types";
import type { RecommendedProductResponse } from "@/features/homepage/api";
import { imageUrlWithFallback } from "@/lib/images/with-fallback";

export function mapToProductCardProps(
  product: RecommendedProductResponse,
): ProductCardBaseProps {
  return {
    imageUrl: imageUrlWithFallback(product.imageUrl, "product"),
    imageAlt: product.name,
    title: product.name,
    price: product.minPrice,
    rating: undefined, // BE chưa trả rating
    soldCount: product.totalSold ?? undefined,
    location: product.storeName,
  };
}
