/**
 * Trang Thanh toán (Storefront) — `/checkout`.
 *
 * Theo Stitch design (docs/superpowers/handoffs/2026-10-13-ui-code-dump.md).
 * Layout: Header + Stepper (do `(checkout)/layout.tsx` render chung) + Content (2 cột) + mobile sticky bar.
 *
 * Lưu ý:
 *  - Page nằm trong route group `(checkout)/layout.tsx` (move từ `(storefront)`
 *    để tách khỏi header/footer Storefront mặc định — tránh render trùng).
 *  - Layout cha render `<CheckoutHeader />` + `<CheckoutStepper />` + `<CheckoutFooter />` chung.
 *  - Page này chỉ render nội dung chính.
 *
 * Updated 2026-10-18 (Subplan C): useMockData=false mặc định. Khi cart rỗng → render
 * empty state tại /checkout (không redirect /cart, theo quyết định user 2026-10-18).
 */
import { CheckoutPageContent } from "@/components/storefront/checkout/CheckoutPageContent";
import { parseSelectedItemIds } from "@/features/cart/selection";

export const metadata = {
  title: "Thanh toán – Vibe Mart",
  description: "Hoàn tất đơn hàng Vibe Mart của bạn.",
};

type SearchParams = Promise<{ items?: string | string[] }>;

/**
 * 2026-12-17: `?items=<cartItemId,...>` từ /cart = chỉ thanh toán các item đã
 * chọn. Thiếu/không hợp lệ → null = cả giỏ (hành vi cũ). Next 16: searchParams
 * là Promise.
 */
export default async function CheckoutPage({
  searchParams,
}: {
  searchParams?: SearchParams;
}) {
  const params = searchParams ? await searchParams : undefined;
  return (
    <CheckoutPageContent selectedItemIds={parseSelectedItemIds(params?.items)} />
  );
}
