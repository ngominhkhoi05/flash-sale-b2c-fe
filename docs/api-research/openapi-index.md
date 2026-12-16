# OpenAPI Index — Flash Sale B2C - UTC2 API Documentation

> Auto-generated từ `https://vibe-mart-utc2.canluaz.io.vn/v3/api-docs` (OpenAPI 3.1.0, API v1.0.0) ngày 2026-12-16.
> Spec đầy đủ: `docs/api-research/swagger.json`. **Không sửa tay** — regenerate khi BE đổi.
>
> Tổng: **169 operations**, **39 tags**, **236 schemas**. Auth mặc định: Bearer JWT (global). 🌐 = op khai báo public.
> Params: `:x` path, `?x` query, `H:x` header, `*` = required.

## Tags

- [Address Book](#address-book) (6)
- [Admin - Banners](#admin---banners) (5)
- [Admin Categories](#admin-categories) (3)
- [Admin Dashboard](#admin-dashboard) (1)
- [Admin Flash Sale](#admin-flash-sale) (17)
- [Admin Image Search](#admin-image-search) (2)
- [Admin Permissions & System](#admin-permissions--system) (7)
- [Admin Products](#admin-products) (2)
- [Admin Reconciliation](#admin-reconciliation) (4)
- [Admin Search](#admin-search) (2)
- [Admin Stores](#admin-stores) (2)
- [Admin Users](#admin-users) (2)
- [Admin Vouchers](#admin-vouchers) (7)
- [Admin Wallets](#admin-wallets) (3)
- [Authentication](#authentication) (6)
- [Banners](#banners) (1)
- [Cart](#cart) (5)
- [Categories](#categories) (3)
- [Customer Wallet](#customer-wallet) (3)
- [Flash Sale Reservation](#flash-sale-reservation) (3)
- [Images](#images) (6)
- [Order Payment](#order-payment) (6)
- [Orders Buyer](#orders-buyer) (9)
- [Orders Seller](#orders-seller) (3)
- [Product - Public API](#product---public-api) (5)
- [Product Image Search](#product-image-search) (2)
- [Public Flash Sale](#public-flash-sale) (3)
- [Review - Buyer API](#review---buyer-api) (1)
- [Review - Public API](#review---public-api) (1)
- [Seller - Product Management API](#seller---product-management-api) (8)
- [Seller Categories](#seller-categories) (1)
- [Seller Flash Sale](#seller-flash-sale) (4)
- [Seller Reviews](#seller-reviews) (3)
- [Seller Vouchers](#seller-vouchers) (6)
- [Seller Wallet](#seller-wallet) (5)
- [Stores](#stores) (12)
- [User Profile](#user-profile) (4)
- [Vouchers Public](#vouchers-public) (5)
- [ZaloPay Callback](#zalopay-callback) (1)

## Address Book

_Quản lý sổ địa chỉ giao hàng của người dùng_

| Method | Path | Summary | Params | Body | Response |
|---|---|---|---|---|---|
| `GET` | `/api/v1/users/addresses/{id}` | Xem chi tiết một địa chỉ | :id* |  | ApiResponseAddressResponse |
| `PUT` | `/api/v1/users/addresses/{id}` | Cập nhật địa chỉ | :id* | UpdateAddressRequest | ApiResponseAddressResponse |
| `DELETE` | `/api/v1/users/addresses/{id}` | Xóa địa chỉ | :id* |  | ApiResponseVoid |
| `GET` | `/api/v1/users/addresses` | Danh sách sổ địa chỉ |  |  | ApiResponseListAddressResponse |
| `POST` | `/api/v1/users/addresses` | Thêm mới địa chỉ |  | CreateAddressRequest | ApiResponseAddressResponse |
| `PATCH` | `/api/v1/users/addresses/{id}/default` | Thiết lập địa chỉ mặc định | :id* |  | ApiResponseAddressResponse |

## Admin - Banners

_Banner management for admin_

| Method | Path | Summary | Params | Body | Response |
|---|---|---|---|---|---|
| `PUT` | `/api/v1/admin/banners/{id}` | Update banner | :id* | BannerRequest | ApiResponseBannerListItem |
| `DELETE` | `/api/v1/admin/banners/{id}` | Delete banner (soft delete) | :id* |  | ApiResponseVoid |
| `GET` | `/api/v1/admin/banners` | List banners | ?type, ?isActive, ?page, ?size |  | ApiResponsePageBannerListItem |
| `POST` | `/api/v1/admin/banners` | Create banner |  | BannerRequest | ApiResponseBannerListItem |
| `PATCH` | `/api/v1/admin/banners/{id}/status` | Change banner status (activate/deactivate) | :id*, ?isActive* |  | ApiResponseBannerListItem |

## Admin Categories

_Quản trị viên quản lý ngành hàng sản phẩm_

| Method | Path | Summary | Params | Body | Response |
|---|---|---|---|---|---|
| `PUT` | `/api/v1/admin/categories/{id}` | Cập nhật ngành hàng | :id* | UpdateCategoryRequest | ApiResponseCategoryResponse |
| `DELETE` | `/api/v1/admin/categories/{id}` | Xóa ngành hàng | :id* |  | ApiResponseVoid |
| `POST` | `/api/v1/admin/categories` | Tạo mới ngành hàng |  | CreateCategoryRequest | ApiResponseCategoryResponse |

## Admin Dashboard

_APIs báo cáo & thống kê tổng quan sàn cho Quản trị viên_

| Method | Path | Summary | Params | Body | Response |
|---|---|---|---|---|---|
| `GET` | `/api/v1/admin/dashboard/summary` | Lấy báo cáo tổng quan sàn theo ngày/tháng/năm | ?periodType, ?year, ?month, ?date, ?startDate, ?endDate |  | ApiResponseAdminDashboardSummaryResponse |

## Admin Flash Sale

_APIs dành cho Quản trị viên quản lý phiên và duyệt mục Flash Sale_

| Method | Path | Summary | Params | Body | Response |
|---|---|---|---|---|---|
| `GET` | `/api/v1/admin/flash-sales/slots/{id}` | Lấy chi tiết phiên Flash Sale | :id* |  | ApiResponseFlashSaleSlotResponse |
| `PUT` | `/api/v1/admin/flash-sales/slots/{id}` | Cập nhật phiên Flash Sale | :id* | UpdateFlashSaleSlotRequest | ApiResponseFlashSaleSlotResponse |
| `DELETE` | `/api/v1/admin/flash-sales/slots/{id}` | Xóa phiên Flash Sale khỏi hệ thống | :id* |  | ApiResponseVoid |
| `GET` | `/api/v1/admin/flash-sales/slots` | Danh sách toàn bộ phiên Flash Sale |  |  | ApiResponseListFlashSaleSlotResponse |
| `POST` | `/api/v1/admin/flash-sales/slots` | Tạo phiên Flash Sale mới |  | CreateFlashSaleSlotRequest | ApiResponseFlashSaleSlotResponse |
| `POST` | `/api/v1/admin/flash-sales/slots/{id}/resume` | Tiếp tục phiên Flash Sale | :id* |  | ApiResponseFlashSaleSlotResponse |
| `POST` | `/api/v1/admin/flash-sales/slots/{id}/pre-warm` | Pre-warm nạp kho Redis trước phiên sale | :id* |  | ApiResponseVoid |
| `POST` | `/api/v1/admin/flash-sales/slots/{id}/emergency-pause` | Tạm dừng khẩn cấp phiên Flash Sale | :id* | EmergencyPauseRequest | ApiResponseEmergencyPauseResponse |
| `POST` | `/api/v1/admin/flash-sales/items/batch-approve` | Duyệt hàng loạt SKU Flash Sale |  | BatchApproveFlashSaleItemsRequest | ApiResponseBatchApproveFlashSaleItemsResponse |
| `PATCH` | `/api/v1/admin/flash-sales/items/{id}/reject` | Từ chối duyệt SKU Flash Sale | :id* | RejectFlashSaleItemRequest | ApiResponseFlashSaleItemResponse |
| `PATCH` | `/api/v1/admin/flash-sales/items/{id}/approve` | Duyệt sản phẩm Flash Sale | :id* | ApproveFlashSaleItemRequest | ApiResponseFlashSaleItemResponse |
| `GET` | `/api/v1/admin/flash-sales/slots/{slotId}/items` | Lấy danh sách SKU đăng ký theo slot | :slotId*, ?status, ?search, ?pageable* |  | ApiResponsePageResponseFlashSaleItemResponse |
| `GET` | `/api/v1/admin/flash-sales/slots/{id}/telemetry` | Giám sát Telemetry phiên Flash Sale Realtime | :id* |  | ApiResponseRealtimeTelemetryResponse |
| `GET` | `/api/v1/admin/flash-sales/slots/{id}/skus` | Lấy danh sách Live SKUs của phiên Flash Sale | :id* |  | ApiResponseListLiveSkuInventoryResponse |
| `GET` | `/api/v1/admin/flash-sales/slots/{id}/logs` | Lấy nhật ký kiểm toán phiên Flash Sale | :id* |  | ApiResponseListObject |
| `GET` | `/api/v1/admin/flash-sales/items` | Lấy danh sách SKU đăng ký | ?slotId, ?status, ?search, ?pageable* |  | ApiResponsePageResponseFlashSaleItemResponse |
| `GET` | `/api/v1/admin/flash-sales/items/counts` | Lấy thống kê trạng thái duyệt SKU | ?slotId |  | ApiResponseMapStringLong |

## Admin Image Search

_Quản trị vector chỉ mục tìm kiếm bằng hình ảnh (pgvector)_

| Method | Path | Summary | Params | Body | Response |
|---|---|---|---|---|---|
| `POST` | `/api/v1/admin/image-search/reindex` | Đồng bộ vector cho toàn bộ ảnh sản phẩm |  |  | ApiResponseImageReindexResponse |
| `GET` | `/api/v1/admin/image-search/status` | Kiểm tra trạng thái hệ thống vector search |  |  | ApiResponseMapStringObject |

## Admin Permissions & System

_Quản lý vai trò, nhóm quyền, cờ tính năng và kiểm duyệt cho Admin_

| Method | Path | Summary | Params | Body | Response |
|---|---|---|---|---|---|
| `PATCH` | `/api/v1/admin/reviews/{id}/moderation` | Kiểm duyệt đánh giá vi phạm | :id* | ModerateReviewRequest | ApiResponseReportedReviewResponse |
| `PATCH` | `/api/v1/admin/feature-flags/{code}` | Bật/Tắt cờ tính năng | :code* | ToggleFeatureFlagRequest | ApiResponseFeatureFlagResponse |
| `GET` | `/api/v1/admin/roles` | Lấy danh sách vai trò hệ thống |  |  | ApiResponseListSystemRoleResponse |
| `GET` | `/api/v1/admin/role-groups` | Lấy danh sách nhóm quyền nội bộ |  |  | ApiResponseListInternalRoleGroupResponse |
| `GET` | `/api/v1/admin/reviews/moderation` | Lấy danh sách đánh giá bị báo cáo |  |  | ApiResponseListReportedReviewResponse |
| `GET` | `/api/v1/admin/permissions` | Lấy danh sách chi tiết các quyền ACL |  |  | ApiResponseListAclPermissionResponse |
| `GET` | `/api/v1/admin/feature-flags` | Lấy danh sách cờ tính năng |  |  | ApiResponseListFeatureFlagResponse |

## Admin Products

_Quản trị viên kiểm soát và duyệt sản phẩm toàn sàn_

| Method | Path | Summary | Params | Body | Response |
|---|---|---|---|---|---|
| `PATCH` | `/api/v1/admin/products/{id}/status` | Cập nhật trạng thái sản phẩm | :id* | UpdateProductStatusRequest | ApiResponseAdminProductResponse |
| `GET` | `/api/v1/admin/products` | Lấy danh sách sản phẩm toàn sàn | ?status, ?categoryId, ?search, ?pageable* |  | ApiResponsePageResponseAdminProductResponse |

## Admin Reconciliation

_Quản lý đối soát tài chính toàn sàn cho Admin_

| Method | Path | Summary | Params | Body | Response |
|---|---|---|---|---|---|
| `POST` | `/api/v1/admin/reconciliation/lock` | Khóa sổ kỳ đối soát |  | LockReconciliationRequest | ApiResponseVoid |
| `GET` | `/api/v1/admin/reconciliation/summary` | Lấy KPIs đối soát tài chính toàn sàn | ?period |  | ApiResponseReconciliationKpisResponse |
| `GET` | `/api/v1/admin/reconciliation/refunds` | Lấy danh sách hoàn tiền đối soát | ?search, ?period |  | ApiResponseListReconciliationRefundResponse |
| `GET` | `/api/v1/admin/reconciliation/orders` | Lấy danh sách đơn hàng đối soát | ?search, ?storeId, ?paymentMethod, ?status, ?period, ?pageable* |  | ApiResponsePageResponseReconciliationOrderResponse |

## Admin Search

_Quản trị chỉ mục tìm kiếm toàn văn (OpenSearch)_

| Method | Path | Summary | Params | Body | Response |
|---|---|---|---|---|---|
| `POST` | `/api/v1/admin/search/reindex` | Đồng bộ toàn bộ sản phẩm vào index tìm kiếm |  |  | ApiResponseSearchReindexResponse |
| `GET` | `/api/v1/admin/search/status` | Trang thai chi muc tim kiem |  |  | ApiResponseSearchReindexResponse |

## Admin Stores

_Quản trị viên phê duyệt và kiểm soát gian hàng_

| Method | Path | Summary | Params | Body | Response |
|---|---|---|---|---|---|
| `PATCH` | `/api/v1/admin/stores/{id}/status` | Phê duyệt hoặc khóa gian hàng | :id* | UpdateStoreStatusRequest | ApiResponseStoreResponse |
| `GET` | `/api/v1/admin/stores` | Lấy danh sách gian hàng toàn sàn | ?status, ?search, ?pageable* |  | ApiResponsePageResponseAdminStoreResponse |

## Admin Users

_Quản trị viên quản lý và khóa tài khoản người dùng_

| Method | Path | Summary | Params | Body | Response |
|---|---|---|---|---|---|
| `PATCH` | `/api/v1/admin/users/{id}/status` | Khóa hoặc mở khóa tài khoản người dùng | :id* | UpdateUserStatusRequest | ApiResponseAdminUserResponse |
| `GET` | `/api/v1/admin/users` | Lấy danh sách người dùng toàn sàn | ?role, ?status, ?search, ?pageable* |  | ApiResponsePageResponseAdminUserResponse |

## Admin Vouchers

_Quản lý mã giảm giá toàn sàn của Admin_

| Method | Path | Summary | Params | Body | Response |
|---|---|---|---|---|---|
| `PUT` | `/api/v1/admin/vouchers/{id}` | Cập nhật mã giảm giá toàn sàn | :id* | UpdateVoucherRequest | ApiResponseVoucherResponse |
| `DELETE` | `/api/v1/admin/vouchers/{id}` | Xóa mã giảm giá toàn sàn | :id* |  | ApiResponseVoid |
| `GET` | `/api/v1/admin/vouchers` | Lấy danh sách mã giảm giá toàn sàn | ?scope, ?status, ?search, ?pageable* |  | ApiResponsePageResponseVoucherResponse |
| `POST` | `/api/v1/admin/vouchers` | Tạo mã giảm giá toàn sàn (Platform Voucher) |  | CreateVoucherRequest | ApiResponseVoucherResponse |
| `PATCH` | `/api/v1/admin/vouchers/{id}/status` | Bật/tắt trạng thái mã giảm giá toàn sàn | :id* | UpdateVoucherStatusRequest | ApiResponseVoucherResponse |
| `GET` | `/api/v1/admin/vouchers/{id}/usages` | Lấy lịch sử sử dụng của Voucher sàn | :id* |  | ApiResponseListVoucherUsageHistoryResponse |
| `GET` | `/api/v1/admin/vouchers/kpis` | Thống kê KPIs ngân sách Voucher toàn sàn |  |  | ApiResponseAdminVoucherKpisResponse |

## Admin Wallets

_APIs quản lý số dư và phê duyệt rút tiền cho Ban quản trị sàn_

| Method | Path | Summary | Params | Body | Response |
|---|---|---|---|---|---|
| `PATCH` | `/api/v1/admin/wallets/withdrawals/{id}/reject` | Từ chối lệnh rút tiền của Người bán | :id* | RejectWithdrawalRequest | ApiResponseAdminWithdrawalResponse |
| `PATCH` | `/api/v1/admin/wallets/withdrawals/{id}/approve` | Phê duyệt lệnh rút tiền của Người bán | :id* | ApproveWithdrawalRequest | ApiResponseAdminWithdrawalResponse |
| `GET` | `/api/v1/admin/wallets/withdrawals` | Danh sách yêu cầu rút tiền của Người bán | ?status, ?storeId, ?pageable* |  | ApiResponsePageResponseAdminWithdrawalResponse |

## Authentication

_Quản lý xác thực tài khoản, đăng ký, đăng nhập và cấp phát JWT token_

| Method | Path | Summary | Params | Body | Response |
|---|---|---|---|---|---|
| `POST` | `/api/v1/auth/register` | Đăng ký tài khoản mới |  | RegisterRequest | ApiResponseAuthResponse |
| `POST` | `/api/v1/auth/refresh-token` | Làm mới Access Token |  | RefreshTokenRequest | ApiResponseAuthResponse |
| `POST` | `/api/v1/auth/logout` | Đăng xuất tài khoản |  | RefreshTokenRequest | ApiResponseVoid |
| `POST` | `/api/v1/auth/login` | Đăng nhập hệ thống |  | LoginRequest | ApiResponseAuthResponse |
| `POST` | `/api/v1/auth/google` | Đăng nhập/đăng ký bằng Google OAuth2 (Authorization Code flow) |  | GoogleOAuth2LoginRequest | ApiResponseAuthResponse |
| `GET` | `/api/v1/auth/google/url` | Lấy Google consent screen URL |  |  | ApiResponseGoogleConsentUrlResponse |

## Banners

_Homepage banner management_

| Method | Path | Summary | Params | Body | Response |
|---|---|---|---|---|---|
| `GET` | `/api/v1/banners/home` | Get home page banners |  |  | ApiResponseHomeBannersResponse |

## Cart

_Quản lý giỏ hàng cá nhân và tách nhóm theo gian hàng_

| Method | Path | Summary | Params | Body | Response |
|---|---|---|---|---|---|
| `PUT` | `/api/v1/cart/items/{itemId}` | Cập nhật số lượng sản phẩm trong giỏ | :itemId* | UpdateCartItemRequest | ApiResponseCartResponse |
| `DELETE` | `/api/v1/cart/items/{itemId}` | Xóa sản phẩm khỏi giỏ hàng | :itemId* |  | ApiResponseVoid |
| `POST` | `/api/v1/cart/items` | Thêm sản phẩm vào giỏ hàng |  | AddToCartRequest | ApiResponseCartResponse |
| `GET` | `/api/v1/cart` | Xem giỏ hàng cá nhân |  |  | ApiResponseCartResponse |
| `DELETE` | `/api/v1/cart` | Xóa toàn bộ giỏ hàng |  |  | ApiResponseVoid |

## Categories

_Xem thông tin ngành hàng / danh mục sản phẩm trên sàn_

| Method | Path | Summary | Params | Body | Response |
|---|---|---|---|---|---|
| `GET` | `/api/v1/categories` | Lấy danh sách tất cả ngành hàng |  |  | ApiResponseListCategoryResponse |
| `GET` | `/api/v1/categories/{id}` | Xem chi tiết ngành hàng theo ID | :id* |  | ApiResponseCategoryResponse |
| `GET` | `/api/v1/categories/slug/{slug}` | Xem chi tiết ngành hàng theo Slug | :slug* |  | ApiResponseCategoryResponse |

## Customer Wallet

_APIs ví điện tử dành cho Người dùng_

| Method | Path | Summary | Params | Body | Response |
|---|---|---|---|---|---|
| `POST` | `/api/v1/wallets/me/withdraw` | Tạo yêu cầu rút tiền từ ví |  | SellerWithdrawalRequest | ApiResponseWalletTransactionResponse |
| `GET` | `/api/v1/wallets/me` | Xem thông tin số dư ví cá nhân |  |  | ApiResponseSellerWalletResponse |
| `GET` | `/api/v1/wallets/me/transactions` | Xem lịch sử biến động số dư ví | ?type, ?pageable* |  | ApiResponsePageResponseWalletTransactionResponse |

## Flash Sale Reservation

_APIs đặt hàng giữ chỗ Flash Sale chống Over-selling_

| Method | Path | Summary | Params | Body | Response |
|---|---|---|---|---|---|
| `POST` | `/api/v1/flash-sales/reserve` | Giữ chỗ Flash Sale (Mục 9.2) | H:Idempotency-Key | CreateReservationRequest | ApiResponseReservationResponse |
| `POST` | `/api/v1/flash-sales/reservations` | Đặt hàng giữ chỗ Flash Sale (Alias tương thích ngược) | H:Idempotency-Key | CreateReservationRequest | ApiResponseReservationResponse |
| `DELETE` | `/api/v1/flash-sales/reservations/{reservationId}` | Hủy giữ chỗ Flash Sale (Mục 9.3) | :reservationId* |  | ApiResponseCancelReservationResponse |

## Images

_Quản lý ảnh đa đối tượng (polymorphic) tích hợp Cloudinary_

| Method | Path | Summary | Params | Body | Response |
|---|---|---|---|---|---|
| `POST` | `/api/v1/images/upload` | Upload ảnh mới và gắn vào owner | ?ownerType*, ?ownerId*, ?isPrimary, ?displayOrder | object (multipart/form-data) | ApiResponseImageResponse |
| `PATCH` | `/api/v1/images/{id}/primary` | Đánh dấu ảnh là primary | :id* |  | ApiResponseImageResponse |
| `PATCH` | `/api/v1/images/{id}/order` | Cập nhật thứ tự hiển thị | :id* | UpdateImageOrderRequest | ApiResponseImageResponse |
| `GET` | `/api/v1/images` | Lấy danh sách ảnh ACTIVE của một owner | ?ownerType*, ?ownerId* |  | ApiResponseListImageResponse |
| `DELETE` | `/api/v1/images/{id}` | Soft delete ảnh | :id* |  | ApiResponseVoid |
| `DELETE` | `/api/v1/images/{id}/force` | Hard delete ảnh (Admin only) | :id* |  | ApiResponseVoid |

## Order Payment

_APIs thanh toán đơn hàng: ZaloPay QR, COD và xem trạng thái thanh toán_

| Method | Path | Summary | Params | Body | Response |
|---|---|---|---|---|---|
| `POST` | `/api/v1/orders/{id}/payment/zalopay` | Tạo phiên thanh toán ZaloPay (Sinh QR và URL thanh toán) | :id* |  | ApiResponsePaymentResponse |
| `POST` | `/api/v1/orders/{id}/payment/zalopay/query` | Query trạng thái giao dịch ZaloPay từ gateway theo ID đơn hàng | :id* |  | ApiResponsePaymentResponse |
| `POST` | `/api/v1/orders/{id}/payment/cod` | Xác nhận phương thức thanh toán khi nhận hàng (COD) | :id* |  | ApiResponsePaymentResponse |
| `POST` | `/api/v1/orders/by-code/{orderCode}/payment/zalopay/query` | Query trạng thái giao dịch ZaloPay từ gateway theo mã đơn hàng (orderCode) | :orderCode* |  | ApiResponsePaymentResponse |
| `POST` | `/api/v1/orders/by-code/{orderCode}/payment/cod` | Xác nhận thanh toán COD theo mã đơn hàng (orderCode) | :orderCode* |  | ApiResponsePaymentResponse |
| `GET` | `/api/v1/orders/{id}/payment` | Xem trạng thái và thông tin thanh toán của đơn hàng | :id* |  | ApiResponsePaymentResponse |

## Orders Buyer

_Đặt hàng và quản lý đơn hàng của Người mua_

| Method | Path | Summary | Params | Body | Response |
|---|---|---|---|---|---|
| `POST` | `/api/v1/orders/checkout` | Đặt hàng giỏ hàng (Tách đơn Đa gian hàng) |  | CreateOrderRequest | ApiResponseListOrderResponse |
| `PATCH` | `/api/v1/orders/{id}/payment-method` | Đổi phương thức thanh toán đơn hàng | :id* | UpdatePaymentMethodRequest | ApiResponseOrderResponse |
| `PATCH` | `/api/v1/orders/{id}/cancel` | Hủy đơn hàng | :id* |  | ApiResponseOrderResponse |
| `GET` | `/api/v1/orders` | Lấy danh sách đơn hàng của tôi | ?page, ?size |  | ApiResponsePageResponseOrderResponse |
| `GET` | `/api/v1/orders/{orderCode}/qr` | Lấy mã QR thanh toán đơn hàng | :orderCode* |  | ApiResponseQrOrderDetailResponse |
| `GET` | `/api/v1/orders/{orderCode}/failed-detail` | Lấy chi tiết đơn thanh toán thất bại | :orderCode* |  | ApiResponseOrderFailedDetailResponse |
| `GET` | `/api/v1/orders/{orderCode}/expired-detail` | Lấy chi tiết đơn hết hạn giữ chỗ | :orderCode* |  | ApiResponseOrderExpiredDetailResponse |
| `GET` | `/api/v1/orders/{id}` | Xem chi tiết đơn hàng | :id* |  | ApiResponseOrderResponse |
| `GET` | `/api/v1/orders/by-codes` | Lấy danh sách đơn hàng theo danh sách mã (CSV) | ?codes* |  | ApiResponseListOrderResponse |

## Orders Seller

_Quản lý đơn hàng thuộc gian hàng của Người bán_

| Method | Path | Summary | Params | Body | Response |
|---|---|---|---|---|---|
| `PATCH` | `/api/v1/seller/orders/{id}/status` | Cập nhật trạng thái đơn hàng | :id* | UpdateOrderStatusRequest | ApiResponseOrderResponse |
| `GET` | `/api/v1/seller/orders` | Lấy danh sách đơn hàng của shop | ?status, ?page, ?size |  | ApiResponsePageResponseOrderResponse |
| `GET` | `/api/v1/seller/orders/{id}` | Lấy chi tiết đơn hàng của shop | :id* |  | ApiResponseOrderResponse |

## Product - Public API

_Xem và tìm kiếm danh mục sản phẩm sàn B2C_

| Method | Path | Summary | Params | Body | Response |
|---|---|---|---|---|---|
| `GET` | `/api/v1/products` | Tìm kiếm & lọc danh sách sản phẩm sàn (Public) | ?categoryId, ?keyword, ?minPrice, ?maxPrice, ?rating, ?flashSaleOnly, ?hasDiscount, ?minSold, ?sortOption, ?pageable* |  | ApiResponsePageResponseProductSummaryResponse |
| `GET` | `/api/v1/products/{id}` | Xem chi tiết sản phẩm và các biến thể phân loại SKU (Public) | :id* |  | ApiResponseProductDetailResponse |
| `GET` | `/api/v1/products/slug/{slug}` | Xem chi tiet san pham theo slug SEO (Public) | :slug* |  | ApiResponseProductDetailResponse |
| `GET` | `/api/v1/products/search` | Tìm kiếm sản phẩm cho storefront /search (Public) | ?q, ?subcategory, ?city, ?service, ?priceMin, ?priceMax, ?rating, ?sort, ?page, ?size, ?cursor |  | ApiResponseSearchResponse |
| `GET` | `/api/v1/products/recommended` | Lay san pham recommended (for_you, best_seller, hot_deal) - Public | ?tab, ?categoryId, ?limit |  | ApiResponseRecommendedProductsResponse |

## Product Image Search

_Tìm kiếm sản phẩm bằng hình ảnh qua AI CLIP & pgvector_

| Method | Path | Summary | Params | Body | Response |
|---|---|---|---|---|---|
| `POST` | `/api/v1/products/search/image` | Tìm kiếm sản phẩm bằng file ảnh tải lên | ?limit | object (multipart/form-data) | ApiResponseImageSearchResult |
| `POST` | `/api/v1/products/search/image/url` | Tìm kiếm sản phẩm bằng đường dẫn ảnh (URL) | ?limit | ImageUrlRequest | ApiResponseImageSearchResult |

## Public Flash Sale

_APIs công khai xem các phiên Flash Sale và sản phẩm mở bán_

| Method | Path | Summary | Params | Body | Response |
|---|---|---|---|---|---|
| `GET` | `/api/v1/flash-sales/slots` | Xem danh sách các phiên Flash Sale đang và sắp diễn ra |  |  | ApiResponseListPublicFlashSaleSlotResponse |
| `GET` | `/api/v1/flash-sales/items/{itemId}` | Xem chi tiết một sản phẩm Flash Sale theo ID | :itemId* |  | ApiResponsePublicFlashSaleItemDetailResponse |
| `GET` | `/api/v1/flash-sales/items/active` | Xem danh sách các sản phẩm Flash Sale đang mở bán active cho trang chủ |  |  | ApiResponseListPublicFlashSaleItemResponse |

## Review - Buyer API

_Khách hàng gửi đánh giá cho đơn hàng đã hoàn thành_

| Method | Path | Summary | Params | Body | Response |
|---|---|---|---|---|---|
| `POST` | `/api/v1/orders/{id}/reviews` | Gửi đánh giá đơn hàng | :id* | CreateOrderReviewRequest | ApiResponseSubmitOrderReviewResponse |

## Review - Public API

_Xem đánh giá sản phẩm công khai (không cần đăng nhập)_

| Method | Path | Summary | Params | Body | Response |
|---|---|---|---|---|---|
| `GET` | `/api/v1/products/{productId}/reviews` | Danh sách đánh giá công khai của sản phẩm (Public) | :productId*, ?rating, ?hasMedia, ?pageable* |  | ApiResponseProductReviewsPageResponse |

## Seller - Product Management API

_Quản lý sản phẩm SPU và biến thể phân loại SKU dành cho Người bán_

| Method | Path | Summary | Params | Body | Response |
|---|---|---|---|---|---|
| `GET` | `/api/v1/seller/products/{id}` | Xem chi tiết sản phẩm của người bán | :id* |  | ApiResponseProductDetailResponse |
| `PUT` | `/api/v1/seller/products/{id}` | Cập nhật sản phẩm và biến thể | :id* | UpdateProductRequest | ApiResponseProductDetailResponse |
| `DELETE` | `/api/v1/seller/products/{id}` | Xóa sản phẩm (Tự động Soft/Hard Delete) | :id* |  | ApiResponseVoid |
| `GET` | `/api/v1/seller/products` | Danh sách sản phẩm của người bán | ?status, ?pageable* |  | ApiResponsePageResponseProductSummaryResponse |
| `POST` | `/api/v1/seller/products` | Đăng bán sản phẩm mới (SPU-SKU) |  | CreateProductRequest | ApiResponseProductDetailResponse |
| `POST` | `/api/v1/seller/products/{productId}/variants/{variantId}/images` | Upload ảnh mới cho một biến thể SKU) | :productId*, :variantId*, ?isPrimary, ?displayOrder | object (multipart/form-data) | ApiResponseImageResponse |
| `POST` | `/api/v1/seller/products/{id}/images` | Upload ảnh mới cho sản phẩm SPU) | :id*, ?isPrimary, ?displayOrder | object (multipart/form-data) | ApiResponseImageResponse |
| `PATCH` | `/api/v1/seller/products/{id}/status` | Đổi trạng thái sản phẩm (ACTIVE/INACTIVE/OUT_OF_STOCK) | :id*, ?status* |  | ApiResponseProductDetailResponse |

## Seller Categories

_Người bán tạo nhanh danh mục sản phẩm mới_

| Method | Path | Summary | Params | Body | Response |
|---|---|---|---|---|---|
| `POST` | `/api/v1/seller/categories` | Người bán tạo nhanh danh mục mới |  | SellerCreateCategoryRequest | ApiResponseCategoryResponse |

## Seller Flash Sale

_APIs dành cho Người bán đăng ký sản phẩm tham gia Flash Sale_

| Method | Path | Summary | Params | Body | Response |
|---|---|---|---|---|---|
| `GET` | `/api/v1/seller/flash-sales/items` | Danh sách sản phẩm Flash Sale của shop | ?slotId, ?status, ?pageable* |  | ApiResponsePageResponseFlashSaleItemResponse |
| `POST` | `/api/v1/seller/flash-sales/items` | Đăng ký biến thể tham gia Flash Sale |  | RegisterFlashSaleItemRequest | ApiResponseFlashSaleItemResponse |
| `POST` | `/api/v1/seller/flash-sales/items/batch` | Đăng ký hàng loạt biến thể Flash Sale |  | RegisterFlashSaleItemRequest[] | ApiResponseListFlashSaleItemResponse |
| `DELETE` | `/api/v1/seller/flash-sales/items/{id}` | Hủy đăng ký biến thể Flash Sale | :id* |  | ApiResponseVoid |

## Seller Reviews

_APIs quản lý và phản hồi đánh giá sản phẩm của gian hàng_

| Method | Path | Summary | Params | Body | Response |
|---|---|---|---|---|---|
| `POST` | `/api/v1/seller/reviews/{id}/reply` | Phản hồi đánh giá của khách hàng | :id* | ReplyReviewRequest | ApiResponseSellerReviewItemResponse |
| `GET` | `/api/v1/seller/reviews` | Lấy danh sách đánh giá của shop | ?rating, ?replyStatus, ?pageable* |  | ApiResponsePageResponseSellerReviewItemResponse |
| `GET` | `/api/v1/seller/reviews/summary` | Lấy thống kê đánh giá của shop |  |  | ApiResponseSellerReviewSummaryResponse |

## Seller Vouchers

_Quản lý mã giảm giá của gian hàng_

| Method | Path | Summary | Params | Body | Response |
|---|---|---|---|---|---|
| `GET` | `/api/v1/seller/vouchers/{id}` | Xem chi tiết mã giảm giá của gian hàng | :id* |  | ApiResponseVoucherResponse |
| `PUT` | `/api/v1/seller/vouchers/{id}` | Chỉnh sửa mã giảm giá của gian hàng | :id* | UpdateVoucherRequest | ApiResponseVoucherResponse |
| `DELETE` | `/api/v1/seller/vouchers/{id}` | Xóa mã giảm giá của gian hàng | :id* |  | ApiResponseVoid |
| `GET` | `/api/v1/seller/vouchers` | Xem danh sách mã giảm giá của tôi | ?status, ?pageable* |  | ApiResponsePageResponseVoucherResponse |
| `POST` | `/api/v1/seller/vouchers` | Tạo mã giảm giá mới cho gian hàng |  | CreateVoucherRequest | ApiResponseVoucherResponse |
| `PATCH` | `/api/v1/seller/vouchers/{id}/status` | Cập nhật trạng thái mã giảm giá | :id* | UpdateVoucherStatusRequest | ApiResponseVoucherResponse |

## Seller Wallet

_APIs quản lý ví doanh thu và rút tiền dành cho Người bán_

| Method | Path | Summary | Params | Body | Response |
|---|---|---|---|---|---|
| `GET` | `/api/v1/seller/wallet/bank-account` | Lấy thông tin tài khoản ngân hàng của shop |  |  | ApiResponseSellerBankAccountResponse |
| `PUT` | `/api/v1/seller/wallet/bank-account` | Cập nhật thông tin tài khoản ngân hàng của shop |  | SellerBankAccountRequest | ApiResponseSellerBankAccountResponse |
| `POST` | `/api/v1/seller/wallet/withdraw` | Tạo yêu cầu rút tiền về tài khoản ngân hàng |  | SellerWithdrawalRequest | ApiResponseWalletTransactionResponse |
| `GET` | `/api/v1/seller/wallet` | Lấy thông tin ví & tài khoản ngân hàng của shop |  |  | ApiResponseSellerWalletResponse |
| `GET` | `/api/v1/seller/wallet/transactions` | Lấy danh sách lịch sử giao dịch ví | ?type, ?pageable* |  | ApiResponsePageResponseWalletTransactionResponse |

## Stores

_Quản lý gian hàng của Người bán và sổ địa chỉ kho lấy hàng_

| Method | Path | Summary | Params | Body | Response |
|---|---|---|---|---|---|
| `GET` | `/api/v1/stores/me` | Lấy thông tin gian hàng của tôi |  |  | ApiResponseStoreResponse |
| `PUT` | `/api/v1/stores/me` | Cập nhật thông tin gian hàng của tôi |  | UpdateStoreRequest | ApiResponseStoreResponse |
| `PUT` | `/api/v1/stores/me/addresses/{addressId}` | Cập nhật địa chỉ kho của gian hàng | :addressId* | UpdateAddressRequest | ApiResponseAddressResponse |
| `DELETE` | `/api/v1/stores/me/addresses/{addressId}` | Xóa địa chỉ kho của gian hàng | :addressId* |  | ApiResponseVoid |
| `POST` | `/api/v1/stores` | Đăng ký mở gian hàng mới |  | CreateStoreRequest | ApiResponseStoreResponse |
| `POST` | `/api/v1/stores/me/logo` | Upload logo cho gian hàng |  | object (multipart/form-data) | ApiResponseImageResponse |
| `GET` | `/api/v1/stores/me/addresses` | Lấy danh sách địa chỉ kho của gian hàng |  |  | ApiResponseListAddressResponse |
| `POST` | `/api/v1/stores/me/addresses` | Thêm địa chỉ kho cho gian hàng |  | CreateAddressRequest | ApiResponseAddressResponse |
| `PATCH` | `/api/v1/stores/me/addresses/{addressId}/default` | Đặt địa chỉ kho làm mặc định | :addressId* |  | ApiResponseAddressResponse |
| `GET` | `/api/v1/stores/{id}` | Xem thông tin công khai gian hàng | :id* |  | ApiResponseStoreResponse |
| `GET` | `/api/v1/stores/sidebar/summary` | Lấy tổng hợp metrics cho sidebar dashboard của seller |  |  | ApiResponseSidebarSummaryResponse |
| `GET` | `/api/v1/stores/featured` | Lấy danh sách gian hàng nổi bật | ?limit |  | ApiResponseListFeaturedStoreResponse |

## User Profile

_Quản lý hồ sơ cá nhân và đổi mật khẩu người dùng_

| Method | Path | Summary | Params | Body | Response |
|---|---|---|---|---|---|
| `GET` | `/api/v1/users/me` | Xem hồ sơ cá nhân |  |  | ApiResponseUserResponse |
| `PUT` | `/api/v1/users/me` | Cập nhật hồ sơ cá nhân |  | UpdateProfileRequest | ApiResponseUserResponse |
| `PUT` | `/api/v1/users/me/change-password` | Đổi mật khẩu |  | ChangePasswordRequest | ApiResponseVoid |
| `POST` | `/api/v1/users/me/avatar` | Upload avatar hiện tại |  | object (multipart/form-data) | ApiResponseImageResponse |

## Vouchers Public

_Xem và kiểm tra áp dụng mã giảm giá_

| Method | Path | Summary | Params | Body | Response |
|---|---|---|---|---|---|
| `GET` | `/api/v1/vouchers/mine` | Xem danh sách voucher trong kho của tôi |  |  | ApiResponseListUserVoucherResponse |
| `POST` | `/api/v1/vouchers/mine` | Lưu mã giảm giá vào kho voucher cá nhân |  | SaveVoucherRequest | ApiResponseUserVoucherResponse |
| `POST` | `/api/v1/vouchers/apply` | Kiểm tra và áp dụng thử voucher |  | ApplyVoucherRequest | ApiResponseVoucherCalculationResponse |
| `GET` | `/api/v1/vouchers/store/{storeId}` | Xem danh sách mã giảm giá của gian hàng | :storeId* |  | ApiResponseListVoucherResponse |
| `GET` | `/api/v1/vouchers/platform` | Xem danh sách mã giảm giá toàn sàn |  |  | ApiResponseListVoucherResponse |

## ZaloPay Callback

_Public callback from ZaloPay server (signed by MAC)_

| Method | Path | Summary | Params | Body | Response |
|---|---|---|---|---|---|
| `POST` | `/api/v1/payments/zalopay/callback` | Callback from ZaloPay server when user completes payment |  | ZaloPayCallbackDto | object |

## Schemas

| Schema | Fields (`*` = required) |
|---|---|
| `AclPermissionResponse` | code: string, name: string, module: string, readOnly: boolean, sensitive: boolean |
| `ActiveFlashSaleDto` | slotId: integer(int64), slotStartTime: string(date-time), slotEndTime: string(date-time), slotStatus: string, itemId: integer(int64), variantId: integer(int64), originalPrice: number, flashSalePrice: number, stockAvailable: integer(int32) |
| `AddressDto` | recipientName: string, recipientPhone: string, addressText: string |
| `AddressResponse` | id: integer(int64), contactName: string, phone: string, province: string, district: string, ward: string, detailAddress: string, latitude: number, longitude: number, isDefault: boolean, createdAt: string(date-time), updatedAt: string(date-time) |
| `AddToCartRequest` | variantId*: integer(int64), quantity*: integer(int32) |
| `AdminDashboardCategoryShareDto` | categoryId: integer(int64), name: string, revenue: number, sharePercentage: number(double) |
| `AdminDashboardChartPointDto` | label: string, revenue: number, orders: integer(int64) |
| `AdminDashboardPendingTasksDto` | pendingStores: integer(int64), pendingFlashSaleItems: integer(int64), pendingWithdrawals: integer(int64), reportedReviews: integer(int64) |
| `AdminDashboardSummaryResponse` | periodType: string, periodLabel: string, startDate: string(date-time), endDate: string(date-time), totalRevenue: number, revenueGrowthPercent: number(double), totalOrders: integer(int64), ordersGrowthPercent: number(double), newUsers: integer(int64), usersGrowthPercent: number(double), newStores: integer(int64), storesGrowthPercent: number(double), chartPoints: AdminDashboardChartPointDto[], topStores: AdminDashboardTopStoreDto[], categoryShares: AdminDashboardCategoryShareDto[], pendingTasks: AdminDashboardPendingTasksDto |
| `AdminDashboardTopStoreDto` | id: integer(int64), name: string, legalName: string, revenue: number, orders: integer(int64), avatarUrl: string |
| `AdminProductResponse` | id: integer(int64), name: string, slug: string, storeId: integer(int64), storeName: string, categoryId: integer(int32), categoryName: string, minPrice: number, maxPrice: number, totalStock: integer(int32), status: string, primaryImageUrl: string, imageUrl: string, createdAt: string(date-time) |
| `AdminStoreResponse` | id: integer(int64), storeName: string, name: string, slug: string, description: string, legalName: string, defaultCommissionRate: number, status: string, tier: string, logoUrl: string, avatarUrl: string, bannerUrl: string, ownerEmail: string, ownerFullName: string, ownerName: string, ownerPhone: string, phone: string, productsCount: integer(int64), totalProducts: integer(int64), ordersCount: integer(int64), totalOrders: integer(int64), ratingAvg: number(double), createdAt: string(date-time) |
| `AdminUserResponse` | id: integer(int64), email: string, fullName: string, phone: string, avatarUrl: string, status: string, role: string, roles: string[], ordersCount: integer(int64), createdAt: string(date-time) |
| `AdminVoucherKpisResponse` | totalVouchers: integer(int64), activeVouchers: integer(int64), totalDistributedBudget: number, usedBudget: number, totalUsages: integer(int64) |
| `AdminWithdrawalResponse` | id: integer(int64), requestCode: string, walletId: integer(int64), storeId: integer(int64), storeName: string, amount: number, status: string, bankName: string, bankCode: string, accountNumber: string, accountHolder: string, branch: string, sellerNote: string, adminNote: string, createdAt: string(date-time), approvedAt: string(date-time), rejectedAt: string(date-time) |
| `ApiResponseAddressResponse` | success: boolean, code: integer(int32), message: string, data: AddressResponse, timestamp: string(date-time) |
| `ApiResponseAdminDashboardSummaryResponse` | success: boolean, code: integer(int32), message: string, data: AdminDashboardSummaryResponse, timestamp: string(date-time) |
| `ApiResponseAdminProductResponse` | success: boolean, code: integer(int32), message: string, data: AdminProductResponse, timestamp: string(date-time) |
| `ApiResponseAdminUserResponse` | success: boolean, code: integer(int32), message: string, data: AdminUserResponse, timestamp: string(date-time) |
| `ApiResponseAdminVoucherKpisResponse` | success: boolean, code: integer(int32), message: string, data: AdminVoucherKpisResponse, timestamp: string(date-time) |
| `ApiResponseAdminWithdrawalResponse` | success: boolean, code: integer(int32), message: string, data: AdminWithdrawalResponse, timestamp: string(date-time) |
| `ApiResponseAuthResponse` | success: boolean, code: integer(int32), message: string, data: AuthResponse, timestamp: string(date-time) |
| `ApiResponseBannerListItem` | success: boolean, code: integer(int32), message: string, data: BannerListItem, timestamp: string(date-time) |
| `ApiResponseBatchApproveFlashSaleItemsResponse` | success: boolean, code: integer(int32), message: string, data: BatchApproveFlashSaleItemsResponse, timestamp: string(date-time) |
| `ApiResponseCancelReservationResponse` | success: boolean, code: integer(int32), message: string, data: CancelReservationResponse, timestamp: string(date-time) |
| `ApiResponseCartResponse` | success: boolean, code: integer(int32), message: string, data: CartResponse, timestamp: string(date-time) |
| `ApiResponseCategoryResponse` | success: boolean, code: integer(int32), message: string, data: CategoryResponse, timestamp: string(date-time) |
| `ApiResponseEmergencyPauseResponse` | success: boolean, code: integer(int32), message: string, data: EmergencyPauseResponse, timestamp: string(date-time) |
| `ApiResponseFeatureFlagResponse` | success: boolean, code: integer(int32), message: string, data: FeatureFlagResponse, timestamp: string(date-time) |
| `ApiResponseFlashSaleItemResponse` | success: boolean, code: integer(int32), message: string, data: FlashSaleItemResponse, timestamp: string(date-time) |
| `ApiResponseFlashSaleSlotResponse` | success: boolean, code: integer(int32), message: string, data: FlashSaleSlotResponse, timestamp: string(date-time) |
| `ApiResponseGoogleConsentUrlResponse` | success: boolean, code: integer(int32), message: string, data: GoogleConsentUrlResponse, timestamp: string(date-time) |
| `ApiResponseHomeBannersResponse` | success: boolean, code: integer(int32), message: string, data: HomeBannersResponse, timestamp: string(date-time) |
| `ApiResponseImageReindexResponse` | success: boolean, code: integer(int32), message: string, data: ImageReindexResponse, timestamp: string(date-time) |
| `ApiResponseImageResponse` | success: boolean, code: integer(int32), message: string, data: ImageResponse, timestamp: string(date-time) |
| `ApiResponseImageSearchResult` | success: boolean, code: integer(int32), message: string, data: ImageSearchResult, timestamp: string(date-time) |
| `ApiResponseListAclPermissionResponse` | success: boolean, code: integer(int32), message: string, data: AclPermissionResponse[], timestamp: string(date-time) |
| `ApiResponseListAddressResponse` | success: boolean, code: integer(int32), message: string, data: AddressResponse[], timestamp: string(date-time) |
| `ApiResponseListCategoryResponse` | success: boolean, code: integer(int32), message: string, data: CategoryResponse[], timestamp: string(date-time) |
| `ApiResponseListFeaturedStoreResponse` | success: boolean, code: integer(int32), message: string, data: FeaturedStoreResponse[], timestamp: string(date-time) |
| `ApiResponseListFeatureFlagResponse` | success: boolean, code: integer(int32), message: string, data: FeatureFlagResponse[], timestamp: string(date-time) |
| `ApiResponseListFlashSaleItemResponse` | success: boolean, code: integer(int32), message: string, data: FlashSaleItemResponse[], timestamp: string(date-time) |
| `ApiResponseListFlashSaleSlotResponse` | success: boolean, code: integer(int32), message: string, data: FlashSaleSlotResponse[], timestamp: string(date-time) |
| `ApiResponseListImageResponse` | success: boolean, code: integer(int32), message: string, data: ImageResponse[], timestamp: string(date-time) |
| `ApiResponseListInternalRoleGroupResponse` | success: boolean, code: integer(int32), message: string, data: InternalRoleGroupResponse[], timestamp: string(date-time) |
| `ApiResponseListLiveSkuInventoryResponse` | success: boolean, code: integer(int32), message: string, data: LiveSkuInventoryResponse[], timestamp: string(date-time) |
| `ApiResponseListObject` | success: boolean, code: integer(int32), message: string, data: object[], timestamp: string(date-time) |
| `ApiResponseListOrderResponse` | success: boolean, code: integer(int32), message: string, data: OrderResponse[], timestamp: string(date-time) |
| `ApiResponseListPublicFlashSaleItemResponse` | success: boolean, code: integer(int32), message: string, data: PublicFlashSaleItemResponse[], timestamp: string(date-time) |
| `ApiResponseListPublicFlashSaleSlotResponse` | success: boolean, code: integer(int32), message: string, data: PublicFlashSaleSlotResponse[], timestamp: string(date-time) |
| `ApiResponseListReconciliationRefundResponse` | success: boolean, code: integer(int32), message: string, data: ReconciliationRefundResponse[], timestamp: string(date-time) |
| `ApiResponseListReportedReviewResponse` | success: boolean, code: integer(int32), message: string, data: ReportedReviewResponse[], timestamp: string(date-time) |
| `ApiResponseListSystemRoleResponse` | success: boolean, code: integer(int32), message: string, data: SystemRoleResponse[], timestamp: string(date-time) |
| `ApiResponseListUserVoucherResponse` | success: boolean, code: integer(int32), message: string, data: UserVoucherResponse[], timestamp: string(date-time) |
| `ApiResponseListVoucherResponse` | success: boolean, code: integer(int32), message: string, data: VoucherResponse[], timestamp: string(date-time) |
| `ApiResponseListVoucherUsageHistoryResponse` | success: boolean, code: integer(int32), message: string, data: VoucherUsageHistoryResponse[], timestamp: string(date-time) |
| `ApiResponseMapStringLong` | success: boolean, code: integer(int32), message: string, data: object, timestamp: string(date-time) |
| `ApiResponseMapStringObject` | success: boolean, code: integer(int32), message: string, data: object, timestamp: string(date-time) |
| `ApiResponseOrderExpiredDetailResponse` | success: boolean, code: integer(int32), message: string, data: OrderExpiredDetailResponse, timestamp: string(date-time) |
| `ApiResponseOrderFailedDetailResponse` | success: boolean, code: integer(int32), message: string, data: OrderFailedDetailResponse, timestamp: string(date-time) |
| `ApiResponseOrderResponse` | success: boolean, code: integer(int32), message: string, data: OrderResponse, timestamp: string(date-time) |
| `ApiResponsePageBannerListItem` | success: boolean, code: integer(int32), message: string, data: PageBannerListItem, timestamp: string(date-time) |
| `ApiResponsePageResponseAdminProductResponse` | success: boolean, code: integer(int32), message: string, data: PageResponseAdminProductResponse, timestamp: string(date-time) |
| `ApiResponsePageResponseAdminStoreResponse` | success: boolean, code: integer(int32), message: string, data: PageResponseAdminStoreResponse, timestamp: string(date-time) |
| `ApiResponsePageResponseAdminUserResponse` | success: boolean, code: integer(int32), message: string, data: PageResponseAdminUserResponse, timestamp: string(date-time) |
| `ApiResponsePageResponseAdminWithdrawalResponse` | success: boolean, code: integer(int32), message: string, data: PageResponseAdminWithdrawalResponse, timestamp: string(date-time) |
| `ApiResponsePageResponseFlashSaleItemResponse` | success: boolean, code: integer(int32), message: string, data: PageResponseFlashSaleItemResponse, timestamp: string(date-time) |
| `ApiResponsePageResponseOrderResponse` | success: boolean, code: integer(int32), message: string, data: PageResponseOrderResponse, timestamp: string(date-time) |
| `ApiResponsePageResponseProductSummaryResponse` | success: boolean, code: integer(int32), message: string, data: PageResponseProductSummaryResponse, timestamp: string(date-time) |
| `ApiResponsePageResponseReconciliationOrderResponse` | success: boolean, code: integer(int32), message: string, data: PageResponseReconciliationOrderResponse, timestamp: string(date-time) |
| `ApiResponsePageResponseSellerReviewItemResponse` | success: boolean, code: integer(int32), message: string, data: PageResponseSellerReviewItemResponse, timestamp: string(date-time) |
| `ApiResponsePageResponseVoucherResponse` | success: boolean, code: integer(int32), message: string, data: PageResponseVoucherResponse, timestamp: string(date-time) |
| `ApiResponsePageResponseWalletTransactionResponse` | success: boolean, code: integer(int32), message: string, data: PageResponseWalletTransactionResponse, timestamp: string(date-time) |
| `ApiResponsePaymentResponse` | success: boolean, code: integer(int32), message: string, data: PaymentResponse, timestamp: string(date-time) |
| `ApiResponseProductDetailResponse` | success: boolean, code: integer(int32), message: string, data: ProductDetailResponse, timestamp: string(date-time) |
| `ApiResponseProductReviewsPageResponse` | success: boolean, code: integer(int32), message: string, data: ProductReviewsPageResponse, timestamp: string(date-time) |
| `ApiResponsePublicFlashSaleItemDetailResponse` | success: boolean, code: integer(int32), message: string, data: PublicFlashSaleItemDetailResponse, timestamp: string(date-time) |
| `ApiResponseQrOrderDetailResponse` | success: boolean, code: integer(int32), message: string, data: QrOrderDetailResponse, timestamp: string(date-time) |
| `ApiResponseRealtimeTelemetryResponse` | success: boolean, code: integer(int32), message: string, data: RealtimeTelemetryResponse, timestamp: string(date-time) |
| `ApiResponseRecommendedProductsResponse` | success: boolean, code: integer(int32), message: string, data: RecommendedProductsResponse, timestamp: string(date-time) |
| `ApiResponseReconciliationKpisResponse` | success: boolean, code: integer(int32), message: string, data: ReconciliationKpisResponse, timestamp: string(date-time) |
| `ApiResponseReportedReviewResponse` | success: boolean, code: integer(int32), message: string, data: ReportedReviewResponse, timestamp: string(date-time) |
| `ApiResponseReservationResponse` | success: boolean, code: integer(int32), message: string, data: ReservationResponse, timestamp: string(date-time) |
| `ApiResponseSearchReindexResponse` | success: boolean, code: integer(int32), message: string, data: SearchReindexResponse, timestamp: string(date-time) |
| `ApiResponseSearchResponse` | success: boolean, code: integer(int32), message: string, data: SearchResponse, timestamp: string(date-time) |
| `ApiResponseSellerBankAccountResponse` | success: boolean, code: integer(int32), message: string, data: SellerBankAccountResponse, timestamp: string(date-time) |
| `ApiResponseSellerReviewItemResponse` | success: boolean, code: integer(int32), message: string, data: SellerReviewItemResponse, timestamp: string(date-time) |
| `ApiResponseSellerReviewSummaryResponse` | success: boolean, code: integer(int32), message: string, data: SellerReviewSummaryResponse, timestamp: string(date-time) |
| `ApiResponseSellerWalletResponse` | success: boolean, code: integer(int32), message: string, data: SellerWalletResponse, timestamp: string(date-time) |
| `ApiResponseSidebarSummaryResponse` | success: boolean, code: integer(int32), message: string, data: SidebarSummaryResponse, timestamp: string(date-time) |
| `ApiResponseStoreResponse` | success: boolean, code: integer(int32), message: string, data: StoreResponse, timestamp: string(date-time) |
| `ApiResponseSubmitOrderReviewResponse` | success: boolean, code: integer(int32), message: string, data: SubmitOrderReviewResponse, timestamp: string(date-time) |
| `ApiResponseUserResponse` | success: boolean, code: integer(int32), message: string, data: UserResponse, timestamp: string(date-time) |
| `ApiResponseUserVoucherResponse` | success: boolean, code: integer(int32), message: string, data: UserVoucherResponse, timestamp: string(date-time) |
| `ApiResponseVoid` | success: boolean, code: integer(int32), message: string, data: object, timestamp: string(date-time) |
| `ApiResponseVoucherCalculationResponse` | success: boolean, code: integer(int32), message: string, data: VoucherCalculationResponse, timestamp: string(date-time) |
| `ApiResponseVoucherResponse` | success: boolean, code: integer(int32), message: string, data: VoucherResponse, timestamp: string(date-time) |
| `ApiResponseWalletTransactionResponse` | success: boolean, code: integer(int32), message: string, data: WalletTransactionResponse, timestamp: string(date-time) |
| `ApplyVoucherRequest` | code*: string, storeId: integer(int64), subtotalAmount*: number |
| `ApproveFlashSaleItemRequest` | commissionRateOverride: number |
| `ApproveWithdrawalRequest` | adminNote: string |
| `AuthResponse` | accessToken: string, refreshToken: string, tokenType: string, expiresIn: integer(int64), user: UserResponse, roles: string[] |
| `BannerListItem` | id: integer(int64), type: HERO\\|FREESHIP\\|VOUCHER_NEW_SHOP\\|PROMOTION, position: integer(int32), imageUrl: string, imageAlt: string, ctaHref: string, ctaText: string, isActive: boolean, startDate: string(date-time), endDate: string(date-time), createdAt: string(date-time) |
| `BannerRequest` | type*: HERO\\|FREESHIP\\|VOUCHER_NEW_SHOP\\|PROMOTION, position: integer(int32), imageUrl*: string, imageAlt: string, ctaHref: string, ctaText: string, isActive: boolean, startDate: string(date-time), endDate: string(date-time) |
| `BannerResponse` | id: integer(int64), type: HERO\\|FREESHIP\\|VOUCHER_NEW_SHOP\\|PROMOTION, position: integer(int32), imageUrl: string, imageAlt: string, ctaHref: string, ctaText: string, isActive: boolean, startDate: string(date-time), endDate: string(date-time), createdAt: string(date-time) |
| `BatchApproveFailedItem` | itemId: integer(int64), reason: string |
| `BatchApproveFlashSaleItemsRequest` | itemIds*: integer(int64)[], commissionRateOverride: number |
| `BatchApproveFlashSaleItemsResponse` | approvedItemIds: integer(int64)[], failedReasons: BatchApproveFailedItem[] |
| `CancelReservationResponse` | success: boolean, reservationId: string, message: string |
| `CartItemResponse` | id: integer(int64), productId: integer(int64), variantId: integer(int64), sku: string, productName: string, variantName: string, imageUrl: string, price: number, stockQuantity: integer(int32), quantity: integer(int32), itemSubtotal: number, storeId: integer(int64), storeName: string |
| `CartResponse` | id: integer(int64), userId: integer(int64), storeGroups: CartStoreGroupResponse[], totalItems: integer(int32), subtotal: number, totalShippingFee: number, totalAmount: number, grandTotal: number |
| `CartStoreGroupResponse` | storeId: integer(int64), storeName: string, storeBadge: string, estimatedDeliveryLabel: string, shippingMethodLabel: string, shippingFee: number, items: CartItemResponse[], storeSubtotal: number |
| `CategoryResponse` | id: integer(int32), name: string, slug: string, commissionRate: number, description: string |
| `ChangePasswordRequest` | oldPassword*: string, newPassword*: string |
| `CheckoutItemRequest` | variantId*: integer(int64), quantity*: integer(int32) |
| `CheckoutStoreOrderRequest` | storeId*: integer(int64), items*: CheckoutItemRequest[], voucherCode: string |
| `CreateAddressRequest` | contactName*: string, phone*: string, province*: string, district*: string, ward*: string, detailAddress*: string, latitude: number, longitude: number, isDefault: boolean |
| `CreateCategoryRequest` | name*: string, slug*: string, commissionRate: number, description: string |
| `CreateFlashSaleSlotRequest` | title*: string, startTime*: string(date-time), endTime*: string(date-time), reservationTtlSeconds: integer(int32) |
| `CreateOrderRequest` | shippingAddressId*: integer(int64), storeOrders*: CheckoutStoreOrderRequest[], paymentMethod: string |
| `CreateOrderReviewRequest` | rating*: integer(int32), comment: string, mediaUrls: string[], anonymous: boolean |
| `CreateProductRequest` | categoryId*: integer(int32), name*: string, description: string, imageUrl: string, imageUrls: string[], tierVariationConfigs: TierVariationConfigDto[], variants*: CreateProductVariantRequest[] |
| `CreateProductVariantRequest` | sku*: string, variantName*: string, attributes: object, originalPrice*: number, stockQuantity*: integer(int32) |
| `CreateReservationRequest` | flashSaleItemId*: integer(int64), addressId: integer(int64), quantity*: integer(int32) |
| `CreateStoreRequest` | storeName*: string, description: string |
| `CreateVoucherRequest` | code*: string, storeId: integer(int64), discountType*: string, discountValue*: number, minOrderAmount: number, maxDiscountAmount: number, totalQuantity*: integer(int32), userUsageLimit: integer(int32), startTime*: string(date-time), endTime*: string(date-time) |
| `EmergencyPauseRequest` | reason*: string, rollbackStock: boolean |
| `EmergencyPauseResponse` | slotId: integer(int64), status: string, isPaused: boolean, stockRolledBack: boolean, rolledBackItemsCount: integer(int32), totalStockReturned: integer(int32), message: string |
| `FacetItemDto` | key: string, label: string, count: integer(int64) |
| `FeaturedStoreResponse` | id: integer(int64), name: string, logoUrl: string, verified: boolean, rating: number(double), totalRatings: integer(int64), followers: integer(int64), productThumbnails: string[], totalProducts: integer(int32), createdAt: string(date-time) |
| `FeatureFlagResponse` | code: string, name: string, description: string, module: string, groupCount: integer(int32), updatedAt: string, updatedBy: string, maintenanceReason: string, enabled: boolean |
| `FlashSaleItemResponse` | id: integer(int64), slotId: integer(int64), variantId: integer(int64), flashSalePrice: number, allocatedStock: integer(int32), availableStock: integer(int32), userPurchaseLimit: integer(int32), commissionRateOverride: number, status: string, createdAt: string(date-time), slotTitle: string, slotStartTime: string(date-time), slotEndTime: string(date-time), slotStatus: string, storeId: integer(int64), storeName: string, productId: integer(int64), productName: string, skuCode: string, variantName: string, imageUrl: string, originalPrice: number |
| `FlashSaleSlotResponse` | id: integer(int64), title: string, startTime: string(date-time), endTime: string(date-time), reservationTtlSeconds: integer(int32), status: string, createdAt: string(date-time), approvedSkusCount: integer(int64), pendingSkusCount: integer(int64), totalSkusCount: integer(int64), allocatedQuantity: integer(int32), soldQuantity: integer(int32) |
| `GoogleConsentUrlResponse` | authorizationUrl: string, state: string |
| `GoogleOAuth2LoginRequest` | code*: string, redirectUri*: string |
| `HomeBannersResponse` | mainSlides: BannerResponse[], sideBanners: BannerResponse[] |
| `ImageReindexResponse` | totalScanned: integer(int32), successCount: integer(int32), failedCount: integer(int32), durationMs: integer(int64) |
| `ImageResponse` | id: integer(int64), ownerType: PRODUCT\\|VARIANT\\|USER\\|STORE\\|REVIEW, ownerId: integer(int64), url: string, publicId: string, displayOrder: integer(int32), isPrimary: boolean, status: string, createdAt: string(date-time) |
| `ImageSearchProductResponse` | product: RecommendedProductResponse, similarityScore: number(double), distance: number(double) |
| `ImageSearchResult` | items: ImageSearchProductResponse[], total: integer(int32), searchDurationMs: integer(int64) |
| `ImageUrlRequest` | url*: string |
| `InternalRoleGroupResponse` | id: string, name: string, code: string, description: string, memberCount: integer(int64), permissions: string[] |
| `LiveSkuInventoryResponse` | id: integer(int64), skuCode: string, productName: string, variantName: string, storeName: string, categoryName: string, allocatedStock: integer(int32), availableStock: integer(int32), holdingStock: integer(int32), soldStock: integer(int32), status: string, icon: string |
| `LockReconciliationRequest` | period*: string, notes: string |
| `LoginRequest` | usernameOrEmail*: string, password*: string |
| `ModerateReviewRequest` | action: string |
| `OrderExpiredDetailResponse` | orderCodes: string[], cartItemCount: integer(int32), cartItemSummary: string, restoredBenefits: string[], expiredAt: string(date-time), holdDurationMinutes: integer(int32) |
| `OrderFailedDetailResponse` | orderCodes: string[], transactionId: string, grandTotal: number, heldUntil: string(date-time), rejectionReason: string, address: AddressDto, paymentMethod: string |
| `OrderItemResponse` | id: integer(int64), variantId: integer(int64), flashSaleItemId: integer(int64), productName: string, variantName: string, imageUrl: string, priceAtPurchase: number, quantity: integer(int32), itemSubtotal: number |
| `OrderResponse` | id: integer(int64), orderCode: string, buyerId: integer(int64), storeId: integer(int64), storeName: string, slotId: integer(int64), voucherId: integer(int64), recipientName: string, recipientPhone: string, shippingAddressText: string, subtotalAmount: number, voucherDiscountAmount: number, totalAmount: number, commissionRate: number, platformFee: number, sellerAmount: number, status: string, expiresAt: string(date-time), createdAt: string(date-time), updatedAt: string(date-time), items: OrderItemResponse[], paymentMethod: string, paymentStatus: string, paymentUrl: string, qrCodeUrl: string, trackingNumber: string, shippedAt: string(date-time), completedAt: string(date-time), timeline: OrderTimelineDto[] |
| `OrderTimelineDto` | status: string, label: string, at: string(date-time) |
| `Pageable` | page: integer(int32), size: integer(int32), sort: string[] |
| `PageableObject` | offset: integer(int64), paged: boolean, pageNumber: integer(int32), pageSize: integer(int32), sort: SortObject, unpaged: boolean |
| `PageBannerListItem` | totalPages: integer(int32), totalElements: integer(int64), size: integer(int32), content: BannerListItem[], number: integer(int32), sort: SortObject, pageable: PageableObject, numberOfElements: integer(int32), first: boolean, last: boolean, empty: boolean |
| `PageResponseAdminProductResponse` | items: AdminProductResponse[], pageNumber: integer(int32), pageSize: integer(int32), totalElements: integer(int64), totalPages: integer(int32), hasNext: boolean, hasPrevious: boolean, first: boolean, last: boolean |
| `PageResponseAdminStoreResponse` | items: AdminStoreResponse[], pageNumber: integer(int32), pageSize: integer(int32), totalElements: integer(int64), totalPages: integer(int32), hasNext: boolean, hasPrevious: boolean, first: boolean, last: boolean |
| `PageResponseAdminUserResponse` | items: AdminUserResponse[], pageNumber: integer(int32), pageSize: integer(int32), totalElements: integer(int64), totalPages: integer(int32), hasNext: boolean, hasPrevious: boolean, first: boolean, last: boolean |
| `PageResponseAdminWithdrawalResponse` | items: AdminWithdrawalResponse[], pageNumber: integer(int32), pageSize: integer(int32), totalElements: integer(int64), totalPages: integer(int32), hasNext: boolean, hasPrevious: boolean, first: boolean, last: boolean |
| `PageResponseFlashSaleItemResponse` | items: FlashSaleItemResponse[], pageNumber: integer(int32), pageSize: integer(int32), totalElements: integer(int64), totalPages: integer(int32), hasNext: boolean, hasPrevious: boolean, first: boolean, last: boolean |
| `PageResponseOrderResponse` | items: OrderResponse[], pageNumber: integer(int32), pageSize: integer(int32), totalElements: integer(int64), totalPages: integer(int32), hasNext: boolean, hasPrevious: boolean, first: boolean, last: boolean |
| `PageResponseProductSummaryResponse` | items: ProductSummaryResponse[], pageNumber: integer(int32), pageSize: integer(int32), totalElements: integer(int64), totalPages: integer(int32), hasNext: boolean, hasPrevious: boolean, first: boolean, last: boolean |
| `PageResponseReconciliationOrderResponse` | items: ReconciliationOrderResponse[], pageNumber: integer(int32), pageSize: integer(int32), totalElements: integer(int64), totalPages: integer(int32), hasNext: boolean, hasPrevious: boolean, first: boolean, last: boolean |
| `PageResponseSellerReviewItemResponse` | items: SellerReviewItemResponse[], pageNumber: integer(int32), pageSize: integer(int32), totalElements: integer(int64), totalPages: integer(int32), hasNext: boolean, hasPrevious: boolean, first: boolean, last: boolean |
| `PageResponseVoucherResponse` | items: VoucherResponse[], pageNumber: integer(int32), pageSize: integer(int32), totalElements: integer(int64), totalPages: integer(int32), hasNext: boolean, hasPrevious: boolean, first: boolean, last: boolean |
| `PageResponseWalletTransactionResponse` | items: WalletTransactionResponse[], pageNumber: integer(int32), pageSize: integer(int32), totalElements: integer(int64), totalPages: integer(int32), hasNext: boolean, hasPrevious: boolean, first: boolean, last: boolean |
| `PaymentResponse` | id: integer(int64), orderId: integer(int64), orderCode: string, paymentMethod: string, transactionCode: string, amount: number, qrCodeUrl: string, paymentUrl: string, status: string, paidAt: string(date-time), createdAt: string(date-time) |
| `ProductDetailResponse` | id: integer(int64), storeId: integer(int64), storeName: string, categoryId: integer(int32), categoryName: string, name: string, imageUrl: string, description: string, tierVariationConfigs: TierVariationConfigDto[], status: string, createdAt: string(date-time), variants: ProductVariantResponse[], ratingAvg: number(double), ratingCount: integer(int32), soldCount: integer(int32), minPrice: number, maxPrice: number, discountPercent: integer(int32), images: ProductImageDto[], flashSales: ActiveFlashSaleDto[], slug: string, descriptionRich: object, specs: object, features: object, commitments: object, vouchers: object, storeProfile: object, shipping: object, sizeChart: object, ratingDistribution: RatingDistributionDto, questionCount: integer(int32), relatedSameStore: ProductSummaryResponse[], relatedBestSellers: ProductSummaryResponse[] |
| `ProductImageDto` | id: integer(int64), url: string, isPrimary: boolean, displayOrder: integer(int32), alt: string |
| `ProductReviewResponse` | id: integer(int64), rating: integer(int32), comment: string, userName: string, userAvatarUrl: string, isVerifiedPurchase: boolean, variantSku: string, variantAttributes: object, album: string[], mediaUrls: string[], sellerReply: SellerReplyDto, sellerReplyAt: string(date-time), createdAt: string(date-time) |
| `ProductReviewsPageResponse` | items: ProductReviewResponse[], ratingDistribution: RatingDistributionDto, mediaCount: integer(int64), totalElements: integer(int32), totalPages: integer(int32), page: integer(int32), size: integer(int32) |
| `ProductSummaryResponse` | id: integer(int64), storeId: integer(int64), storeName: string, categoryId: integer(int32), categoryName: string, name: string, imageUrl: string, minPrice: number, maxPrice: number, totalStock: integer(int32), status: string, createdAt: string(date-time) |
| `ProductVariantResponse` | id: integer(int64), productId: integer(int64), sku: string, variantName: string, attributes: object, originalPrice: number, stockQuantity: integer(int32), imageUrl: string, status: string, version: integer(int64), createdAt: string(date-time) |
| `PublicFlashSaleItemDetailResponse` | id: integer(int64), slotId: integer(int64), slotTitle: string, slotStartTime: string(date-time), slotEndTime: string(date-time), slotStatus: string, reservationTtlSeconds: integer(int32), originalPrice: number, flashSalePrice: number, discountPercent: integer(int32), allocatedStock: integer(int32), availableStock: integer(int32), userPurchaseLimit: integer(int32), status: string, productId: integer(int64), productName: string, productDescription: string, productSlug: string, totalSold: integer(int32), ratingAvg: number(double), ratingCount: integer(int64), categoryId: integer(int32), categoryName: string, categorySlug: string, storeId: integer(int64), storeName: string, storeTier: string, storeLogoUrl: string, variantId: integer(int64), sku: string, variantName: string, attributes: object, primaryImageUrl: string, imageUrls: string[] |
| `PublicFlashSaleItemResponse` | id: integer(int64), slotId: integer(int64), productId: integer(int64), variantId: integer(int64), categoryId: integer(int32), categoryName: string, categorySlug: string, sku: string, variantName: string, attributes: object, productName: string, imageUrl: string, originalPrice: number, flashSalePrice: number, allocatedStock: integer(int32), availableStock: integer(int32), userPurchaseLimit: integer(int32), status: string |
| `PublicFlashSaleSlotResponse` | id: integer(int64), title: string, startTime: string(date-time), endTime: string(date-time), reservationTtlSeconds: integer(int32), status: string, participatingStoresCount: integer(int64), totalItemsCount: integer(int32), items: PublicFlashSaleItemResponse[] |
| `QrOrderDetailResponse` | orderId: integer(int64), orderCode: string, paymentStatus: string, qrCodeUrl: string, expiresAt: string(date-time), paymentExpiry: string(date-time), amount: number, totalAmount: number, paymentUrl: string, shopOrders: QrShopOrderResponse[] |
| `QrShopOrderResponse` | orderId: integer(int64), storeId: integer(int64), storeName: string, storeBadge: string, orderCode: string, amount: number, itemSummary: string |
| `RatingDistributionDto` | stars5: integer(int64), stars4: integer(int64), stars3: integer(int64), stars2: integer(int64), stars1: integer(int64) |
| `RealtimeTelemetryResponse` | slotId: integer(int64), status: string, isPaused: boolean, currentRps: integer(int64), totalRequests: integer(int64), activeLocks: integer(int64), successfulOrders: integer(int64), totalRevenue: number, failedRequests: integer(int64), expiredReleases: integer(int64), oversoldIncidents: integer(int32), redisLatencyMs: number(double), systemHealth: string, lastUpdated: string(date-time) |
| `RecommendedProductResponse` | id: integer(int64), storeId: integer(int64), storeName: string, name: string, imageUrl: string, minPrice: number, maxPrice: number, totalStock: integer(int32), totalSold: integer(int32), label: string |
| `RecommendedProductsResponse` | forYou: RecommendedProductResponse[], bestSellers: RecommendedProductResponse[], hotDeals: RecommendedProductResponse[] |
| `ReconciliationKpisResponse` | totalGmv: number, gmvGrowthPercent: number(double), platformCommission: number, commissionPercent: number(double), shopWalletSettled: number, shopWalletSettledPercent: number(double), refundAmount: number, refundRatePercent: number(double), ordersCount: integer(int64), refundsCount: integer(int64), walletTransCount: integer(int64) |
| `ReconciliationOrderResponse` | id: string, orderCode: string, settlementDate: string, storeId: string, storeName: string, storeInitials: string, paymentMethod: string, totalAmount: number, commissionRate: number, platformFee: number, shopEarnings: number, status: string, customRate: boolean |
| `ReconciliationRefundResponse` | id: string, orderCode: string, customerName: string, customerPhone: string, refundAmount: number, reason: string, transactionCode: string, refundedAt: string, status: string |
| `RefreshTokenRequest` | refreshToken*: string |
| `RegisterFlashSaleItemRequest` | slotId*: integer(int64), variantId*: integer(int64), flashSalePrice*: number, allocatedStock*: integer(int32), userPurchaseLimit: integer(int32), commissionRateOverride: number |
| `RegisterRequest` | email*: string(email), password*: string, fullName*: string, phone: string, role: string |
| `RejectFlashSaleItemRequest` | reason*: string |
| `RejectWithdrawalRequest` | reason*: string |
| `ReplyReviewRequest` | replyText*: string |
| `ReportedReviewResponse` | id: string, reviewerName: string, reviewerId: string, reviewerInitials: string, rating: integer(int32), productName: string, productThumbnail: string, content: string, reportReason: string, reportCount: integer(int32), reportedAt: string, status: string, reviewImages: string[] |
| `ReservationResponse` | orderId: integer(int64), orderCode: string, flashSaleItemId: integer(int64), quantity: integer(int32), flashSalePrice: number, totalAmount: number, status: string, expiresAt: string(date-time), message: string, reservationId: string |
| `SaveVoucherRequest` | code*: string |
| `SearchFacetsDto` | subcategories: FacetItemDto[], cities: FacetItemDto[], ratings: FacetItemDto[], services: FacetItemDto[] |
| `SearchReindexResponse` | indexedCount: integer(int32), indexCount: integer(int64) |
| `SearchResponse` | items: RecommendedProductResponse[], total: integer(int64), size: integer(int32), page: integer(int32), pageSize: integer(int32), nextCursor: string, hasMore: boolean, totalIsExact: boolean, facets: SearchFacetsDto |
| `SellerBankAccount` | bankName: string, bankCode: string, accountNumber: string, accountHolder: string, branch: string, verified: boolean, isVerified: boolean |
| `SellerBankAccountRequest` | bankName*: string, bankCode*: string, accountNumber*: string, accountHolder*: string, branch: string |
| `SellerBankAccountResponse` | id: integer(int64), storeId: integer(int64), bankName: string, bankCode: string, accountNumber: string, accountHolder: string, branch: string, updatedAt: string(date-time), verified: boolean, isVerified: boolean |
| `SellerCreateCategoryRequest` | name*: string, slug: string, description: string |
| `SellerReplyDto` | content: string, storeName: string, repliedAt: string(date-time) |
| `SellerReviewItemResponse` | id: integer(int64), productId: integer(int64), productName: string, productImage: string, variantSku: string, variantName: string, orderCode: string, buyerName: string, buyerAvatar: string, rating: integer(int32), comment: string, mediaUrls: string[], sellerReply: SellerReviewReplyDto, createdAt: string(date-time) |
| `SellerReviewReplyDto` | id: integer(int64), replyText: string, repliedAt: string(date-time) |
| `SellerReviewSummaryResponse` | averageRating: number(double), totalReviews: integer(int64), responseRate: number(double), unrepliedCount: integer(int64), ratingBreakdown: object |
| `SellerWalletResponse` | balance: number, pendingBalance: number, totalWithdrawn: number, bankAccount: SellerBankAccount |
| `SellerWithdrawalRequest` | amount*: number, bankAccountNumber: string, note: string |
| `SidebarSummaryResponse` | totalProducts: integer(int64), activeFlashSales: integer(int64), pendingOrders: integer(int64), unpaidOrders: integer(int64), todayOrders: integer(int64), todayRevenue: number, monthRevenue: number, ratingAvg: number(double), ratingCount: integer(int64), lowStockProducts: integer(int64), storeStatus: string, tier: string |
| `SortObject` | empty: boolean, sorted: boolean, unsorted: boolean |
| `StoreResponse` | id: integer(int64), userId: integer(int64), storeName: string, logoUrl: string, description: string, defaultCommissionRate: number, status: string, createdAt: string(date-time) |
| `SubmitOrderReviewResponse` | success: boolean, reviewId: integer(int64), message: string |
| `SystemRoleResponse` | id: string, code: string, name: string, description: string, userCount: integer(int64) |
| `TierVariationConfigDto` | name*: string, options*: string[] |
| `ToggleFeatureFlagRequest` | maintenanceReason: string, enabled: boolean |
| `UpdateAddressRequest` | contactName: string, phone: string, province: string, district: string, ward: string, detailAddress: string, latitude: number, longitude: number, isDefault: boolean |
| `UpdateCartItemRequest` | quantity*: integer(int32) |
| `UpdateCategoryRequest` | name*: string, slug*: string, commissionRate: number, description: string |
| `UpdateFlashSaleSlotRequest` | title*: string, startTime*: string(date-time), endTime*: string(date-time), reservationTtlSeconds: integer(int32), status: string |
| `UpdateImageOrderRequest` | displayOrder*: integer(int32) |
| `UpdateOrderStatusRequest` | status*: string |
| `UpdatePaymentMethodRequest` | paymentMethod*: string |
| `UpdateProductRequest` | categoryId*: integer(int32), name*: string, description: string, imageUrl: string, imageUrls: string[], tierVariationConfigs: TierVariationConfigDto[], status: string, variants: UpdateProductVariantRequest[] |
| `UpdateProductStatusRequest` | status*: string, reason: string |
| `UpdateProductVariantRequest` | id: integer(int64), sku*: string, variantName*: string, attributes: object, originalPrice*: number, stockQuantity*: integer(int32), status: string |
| `UpdateProfileRequest` | fullName*: string, phone: string |
| `UpdateStoreRequest` | storeName*: string, description: string |
| `UpdateStoreStatusRequest` | status*: string, reason: string |
| `UpdateUserStatusRequest` | status*: string, reason: string |
| `UpdateVoucherRequest` | name: string, discountType: string, discountValue: number, minOrderAmount: number, maxDiscountAmount: number, totalQuantity: integer(int32), userUsageLimit: integer(int32), startTime: string(date-time), endTime: string(date-time), status: string |
| `UpdateVoucherStatusRequest` | status*: string |
| `UserResponse` | id: integer(int64), email: string, fullName: string, phone: string, avatarUrl: string, status: string, createdAt: string(date-time), roles: string[] |
| `UserVoucherResponse` | id: integer(int64), code: string, label: string, scope: string, storeId: integer(int64), storeName: string, discountType: string, discountValue: number, maxDiscount: number, minOrderAmount: number, userUsageLimit: integer(int32), usedQuantity: integer(int32), totalQuantity: integer(int32), startTime: string(date-time), endTime: string(date-time), status: string |
| `VoucherCalculationResponse` | voucherId: integer(int64), code: string, discountAmount: number, finalAmount: number |
| `VoucherResponse` | id: integer(int64), code: string, storeId: integer(int64), discountType: string, discountValue: number, minOrderAmount: number, maxDiscountAmount: number, totalQuantity: integer(int32), usedQuantity: integer(int32), userUsageLimit: integer(int32), startTime: string(date-time), endTime: string(date-time), status: string, createdAt: string(date-time) |
| `VoucherUsageHistoryResponse` | id: string, voucherId: string, voucherCode: string, customerName: string, customerEmail: string, customerAvatar: string, orderCode: string, discountAmount: number, usedAt: string(date-time), status: string |
| `WalletTransactionResponse` | id: integer(int64), transactionCode: string, orderCode: string, type: string, amount: number, balanceAfter: number, description: string, status: string, createdAt: string(date-time) |
| `ZaloPayCallbackDto` | data: string, mac: string, type: string |
