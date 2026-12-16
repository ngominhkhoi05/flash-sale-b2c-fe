# Plan: Disable Unreleased Buyer Features (Làm mờ & Khóa tương tác)

- **Branch**: `feature/disable-unreleased-buyer-features` (branched from `origin/dev` `a3e27ca`)
- **Date**: 2026-12-16
- **Scope**: Làm mờ (`opacity-50`) và vô hiệu hóa tương tác (`disabled`, `aria-disabled="true"`, `cursor-not-allowed`, `pointer-events-none`, `title="Tính năng sắp ra mắt"`) cho toàn bộ các nút, link, input/checkbox phía **người mua (storefront)** chưa có xử lý thật hoặc chưa có endpoint backend tương ứng.
- **References**:
  - `AGENTS.md`
  - `.cursor/rules/workflow-process.mdc`
  - `.cursor/rules/testing-required.mdc`
  - `.cursor/rules/git-workflow.mdc`

## Subplans

1. **Subplan 1 — Header, Footer & Auth**
   - `src/components/storefront/StorefrontHeader.tsx`: disable các link `/maintenance` ở topbar (`becomeSeller`, `downloadApp`, `Facebook`, `Zalo`, `language`) và nav pills (`newArrivals`, `featuredBrands`, `bestSellers`).
   - `src/components/storefront/StorefrontFooter.tsx`: disable `App Store` và `Google Play` (trỏ `/maintenance`).
   - `src/components/auth/SocialLoginButtons.tsx` & `src/components/auth/RegisterForm.tsx`: disable nút OAuth `Facebook` và `GitHub`.
   - `src/components/auth/LoginForm.tsx`: disable checkbox `Ghi nhớ đăng nhập` và link `Quên mật khẩu?`.
   - Tests: `StorefrontHeader.test.tsx`, `StorefrontFooter.test.tsx`, `SocialLoginButtons.test.tsx`, `RegisterForm.test.tsx`, `LoginForm.test.tsx`.

2. **Subplan 2 — Homepage, Shop & Flash Sale**
   - `src/components/storefront/sections/QuickActionsSection.tsx`: disable 3 lối tắt slug không tồn tại (`authentic-brands`, `new-stores`, `electronics`).
   - `src/components/storefront/sections/FeaturedStoresSection.tsx`: disable `Xem tất cả` (`/categories/authentic-stores`).
   - `src/components/storefront/sections/VoucherGridSection.tsx`: disable nút `Lưu` voucher (local state only).
   - `src/components/storefront/store/StorefrontShopView.tsx`: disable nút `+ Theo dõi` (local state only).
   - `src/components/storefront/flash-sale/FlashSaleUpcomingSection.tsx` & `FlashSaleReminderButton.tsx`: disable link `Xem tất cả` (`href="#"`) và nút `Nhắc tôi` (local state only).
   - Tests: `VoucherGridSection.test.tsx`, `FeaturedStoresSection.test.tsx`, `FlashSaleReminderButton.test.tsx`, `FlashSaleUpcomingSection.test.tsx`.

3. **Subplan 3 — Product Detail**
   - `src/components/product-detail/ProductStoreCard.tsx`: disable `Xem Shop` và `Chat ngay`.
   - `src/components/product-detail/ProductShareBar.tsx`: disable `Facebook`, `Messenger` và khối `Đã thích`.
   - `src/components/product-detail/ProductVouchers.tsx`: disable nút `Lưu` voucher.
   - `src/components/product-detail/ProductShipping.tsx`: disable `Đổi địa chỉ`.
   - `src/components/product-detail/ProductReviewsCard.tsx`: disable các filter chips và nút phân trang.
   - `src/components/product-detail/ProductBestSellers.tsx` & `ProductRelatedStores.tsx`: disable link `Xem hết` (`href="#"`).
   - `src/components/product-detail/ProductBreadcrumb.tsx`: disable link danh mục (`/products?category=...`).
   - Tests: `ProductStoreCard.test.tsx`, `ProductShareBar.test.tsx`, `ProductVouchers.test.tsx`, `ProductShipping.test.tsx`, `ProductReviewsCard.test.tsx`, `ProductBestSellers.test.tsx`, `ProductRelatedStores.test.tsx`, `ProductBreadcrumb.test.tsx`.

4. **Subplan 4 — Checkout, Orders, Account & Misc**
   - `src/components/storefront/checkout/ConfirmOrderContent.tsx`: disable phương thức `CREDIT_CARD`.
   - `src/components/storefront/checkout/CheckoutPageContent.tsx` & `CheckoutVibeCareBanner.tsx` & `CheckoutShopCard.tsx`: disable `VibeCare` toggle và input `Lời nhắn cho shop` khi chưa có handler lưu.
   - `src/components/storefront/checkout/CheckoutFooter.tsx`, `FailedModule.tsx`, `ExpiredModule.tsx`: disable `/payment-guide` và các link `href="#"`.
   - `src/app/(storefront)/orders/OrdersPageClient.tsx` & `src/features/orders/components/OrderCard.tsx`: disable bộ lọc thời gian, nút `Liên hệ shop`, `Mua lại`, `Đánh giá`.
   - `src/app/orders/[id]/OrderDetailClient.tsx`: disable `Liên hệ shop`, `Mua lại`, `Đánh giá`.
   - `src/features/user/components/ProfileTab.tsx`: disable `Giới tính`, `Ngày sinh`, `Đổi` email, `Chọn ảnh` avatar.
   - `src/features/user/components/LinkedAccountsTab.tsx`: disable nút `Liên kết` / `Hủy`.
   - `src/components/storefront/notifications/NotificationsView.tsx`: disable `Đánh dấu tất cả đã đọc`.
   - `src/components/storefront/search/SearchMallBanner.tsx`: disable `Xem Shop` (`/shops/...`).
   - `src/components/not-found/NotFoundPage.tsx`: disable `#support` và `#search`.
   - Tests: `CheckoutFooter.test.tsx`, `FailedModule.test.tsx`, `ExpiredModule.test.tsx`, `OrderDetailClient.test.tsx`, `orders/page.test.tsx`, `account/page.test.tsx`, `NotFoundPage.test.tsx`.

## Test Strategy
- Chạy `npm run test` làm baseline trước khi sửa.
- Theo TDD: cập nhật / bổ sung test assertions (kiểm tra `disabled` / `aria-disabled="true"`, không điều hướng hoặc không trigger click) -> xác nhận RED -> sửa component -> xác nhận GREEN.
- Cuối cùng chạy `npm run test`, `npm run lint`, và `npm run tsc`.
