# Plan sửa luồng mua hàng: Chi tiết SP → Giỏ / Flash Sale → Checkout → Thanh toán → Kết quả

> Ngày lập: 2026-12-16 · Trạng thái: **CHƯA SỬA** (chỉ audit + plan)
> Nguồn đối chiếu: `docs/api-research/openapi-index.md` + `docs/api-research/swagger.json` (spec live `https://vibe-mart-utc2.canluaz.io.vn/v3/api-docs`, 169 ops, 2026-12-16).
> Phạm vi: chỉ FE (`flash-sale-b2c-fe`). KHÔNG sửa backend.

## 0. Cách dùng file này

- Mỗi **Batch** (A–E) là 1 phiên làm việc. **Cả 5 phiên làm trên CÙNG 1 nhánh `fix/purchase-flow`** (quyết định của user 2026-12-16), mỗi batch = 1 hoặc vài commit riêng, cuối cùng 1 PR.
- Vì chung nhánh và chung thư mục làm việc → **chạy TUẦN TỰ, không song song**: phiên sau chỉ bắt đầu khi phiên trước đã commit xong và `git status` sạch. Không dùng worktree (git không cho 2 worktree checkout cùng 1 nhánh).
- Mở phiên mới → copy nguyên **Prompt** của batch (mục 5) → dán vào chat.
- Thứ tự cố định: **A → B → C → E → D** (xem mục 3).
- Khi xong 1 batch: cập nhật cột **Trạng thái** ở mục 2 (commit kèm trong batch đó, trên nhánh `fix/purchase-flow`).
- Câu hỏi cần BE trả lời: mục 4. Item phụ thuộc BE thì **không được tự đoán**, phải hỏi user.

### Lưu ý môi trường
- `.env` đã trỏ `https://vibe-mart-utc2.canluaz.io.vn` (IP `180.93.137.28` đã chết). Restart `npm run dev` sau khi đổi env.
- Source BE local (`../flash-sale-b2c-UTC2`) **cũ hơn server đang chạy** (thiếu endpoint `by-code/*`, `PATCH /orders/{id}/payment-method`). Tin **spec live** hơn source local.
- Giá trị trạng thái đã xác minh từ BE: payment `PENDING | SUCCESS | FAILED | ...`; order sau thanh toán/COD = `CONFIRMED`; giữ chỗ = `PENDING_PAYMENT`; huỷ bởi user = `CANCELLED_USER`.
- Header idempotency BE đọc: **`Idempotency-Key`** (không phải `X-Idempotency-Key`).

### Căn cứ từ `docs/CLAUDE.md` (Source of Truth #1 — read-only)
| Mục | Quy định | Áp dụng cho |
|---|---|---|
| §7 | "Không tự tính tổng tiền cuối, phí sàn, mức giảm voucher… Số tiền hiển thị lấy từ response của backend" | D#6, D#7, B#1 |
| §7 | Không gọi API trực tiếp trong component, dùng hook `features/<x>/hooks.ts`; chưa có API → mock chỉ khi `NEXT_PUBLIC_USE_MOCK=true` | C (apiFetch trong component), E#8, E#9 |
| §7 | Đặt Flash Sale chỉ gửi `flashSaleItemId` + `quantity` | B#1 |
| §8.1 | Đồng hồ theo giờ server (`offset = serverTime - Date.now()`); dùng `components/common/Countdown.tsx` (prop `serverNow`) | C#18, E#26 |
| §8.3 | "Mua ngay" khoá nút ngay khi bấm; mỗi lần bấm gửi `Idempotency-Key` (uuid) | A#15, D#15b, B#1 |
| §8.4 | Hết hạn lấy từ `expiresAt` backend; hết giờ → màn "Đơn hàng đã hết hạn" | C#18, E#19 |
| §8.5 | Trạng thái thanh toán **chỉ tin backend**, không tin tham số URL | E#9 |
| §8.6 | Giỏ nhiều shop ghi rõ "tách thành N đơn"; QR gộp hiển thị danh sách đơn con | E#21 |
| §6 | Không hiển thị enum tiếng Anh; nhãn qua `StatusBadge`/i18n | mọi batch |
| §4.8 | Đủ 4 trạng thái: tải / rỗng / lỗi / có dữ liệu | E#8, E#9, C |
| §11 | Không số ma thuật (vd `50_000`, `15000`, `2`) → `lib/constants.ts` hoặc bỏ | E#10, D#7, B#22 |

---

## 1. Tổng quan

26 lỗi/thiếu sót, chia 5 batch theo **file chạm tới** (mỗi batch một phạm vi file rõ ràng, làm tuần tự trên cùng nhánh):

| Batch | Chủ đề | Mức | Lỗi (#) | File chính | Cần user/BE quyết? |
|---|---|---|---|---|---|
| **A** | Contract mapping (field/header sai so với spec) | 🟠 | 11, 12, 13, 14, 15 | `features/checkout/api.ts`, `features/checkout/types.ts`, `features/flash-sale/api.ts` | Không |
| **B** | Trang chi tiết SP: mua Flash Sale sai giá | 🔴 | 1, 2, 22 | `components/product-detail/ProductDetailPage.tsx` | **Có** (hướng mua flash sale) |
| **C** | Trang xác nhận đơn Flash Sale (`/checkout/confirm`) | 🔴 | 3, 4, 16, 17, 18 | `components/storefront/checkout/ConfirmOrderContent.tsx` | **Có** (thẻ tín dụng, đổi địa chỉ) |
| **D** | Trang checkout giỏ hàng (`/checkout`) | 🔴 | 5, 6, 7, 23, 24, 25 | `components/storefront/checkout/CheckoutPageContent.tsx` (+ `checkout/api.ts` sau A) | **Có** (voucher sàn, VibeCare, COD) |
| **E** | Trang QR + Success | 🔴 | 8, 9, 10, 19, 20, 21, 26 | `QrPaymentPageContent.tsx`, `QrPaymentModule.tsx`, `SuccessPageContent.tsx` | **Có** (#20, #21 chờ BE) |

---

## 2. Chi tiết lỗi theo batch

### Batch A — Contract mapping (làm đầu tiên, rủi ro thấp)

| # | Trạng thái | Lỗi | FE hiện tại | Spec thực tế | Vị trí | Test cần viết (RED trước) |
|---|---|---|---|---|---|---|
| 11 | ✅ | Địa chỉ checkout trống tên, street `undefined` | `recipientName`, `street` | `AddressResponse`: `contactName`, `phone`, `province`, `district`, `ward`, `detailAddress`, `isDefault` | `features/checkout/api.ts:80-89`, `:147-158` | `getAddresses()` map đúng `contactName→recipientName`, `detailAddress→street`, `province→city` |
| 12 | ✅ | Voucher không có tên/mức giảm, không bao giờ hết hạn, `discountPercent*100` sai | `label, description, discountAmount, discountPercent, maxDiscount, minOrderValue, endDate` | `VoucherResponse`: `code, storeId, discountType, discountValue, minOrderAmount, maxDiscountAmount, totalQuantity, usedQuantity, userUsageLimit, startTime, endTime, status` | `features/checkout/api.ts:91-102`, `:160-200` | `adaptVoucher` cho `discountType` FIXED/PERCENT (xác minh giá trị enum thật bằng cách gọi `GET /vouchers/platform`), hết hạn theo `endTime`, `status != ACTIVE` → disabled, hết lượt (`usedQuantity >= totalQuantity`) → disabled |
| 13 | ✅ | Thành tiền dòng ở checkout `undefined` | `BackendCartItem.subtotal` | `CartItemResponse.itemSubtotal` | `features/checkout/api.ts:36-45`, `:149-160` | `adaptCartItem` lấy `itemSubtotal` |
| 14 | ✅ | `expiresAt` sau đặt đơn `undefined`; field đơn sai tên | `subtotal, shippingFee, discountAmount, paymentExpiry, price` | `OrderResponse`: `subtotalAmount, voucherDiscountAmount, totalAmount, expiresAt, paymentStatus, paymentUrl, qrCodeUrl`; `OrderItemResponse.priceAtPurchase, itemSubtotal` | `features/checkout/api.ts:115-140`, `:207-226` | `adaptOrderResponse` lấy `expiresAt`; `orderCode` nối bằng `","` (không có khoảng trắng) |
| 15 | ✅ | Idempotency không có tác dụng | header `X-Idempotency-Key` | `Idempotency-Key` (reserve). `POST /orders/checkout` không khai báo header | `features/flash-sale/api.ts:117-120`, `features/checkout/api.ts:452` | `reserveFlashSale` gửi header `Idempotency-Key`; test assert header name |

> Kiểm tra thêm khi làm A: `features/cart/api.ts` đã đúng `itemSubtotal`, KHÔNG sửa. Không đổi tên field ở domain type FE (`CheckoutItem`, `Address`, `Voucher`) để không lan sang component — chỉ sửa adapter.

### Batch B — Trang chi tiết SP (Flash Sale)

| # | Trạng thái | Lỗi | Vị trí | Hướng sửa (chờ user duyệt) | Test |
|---|---|---|---|---|---|
| 1 | ✅ | Hiện **giá Flash Sale** nhưng "Mua ngay"/"Thêm giỏ" gọi `POST /cart/items` → bị tính **giá thường**. Không dùng `/flash-sales/reserve` | `ProductDetailPage.tsx:353-374`, `:575-591` | **Đề xuất:** khi variant đang chọn có flash sale ACTIVE → "Mua ngay" điều hướng `/flash-sale/{itemId}` (trang đã có luồng reserve chuẩn) hoặc gọi `reserveFlashSale` rồi `/checkout/confirm?orderCode=`. "Thêm giỏ" cho variant flash → ẩn/disable kèm giải thích (giỏ hàng không có giá flash). | Component test: variant flash ACTIVE → click Mua ngay KHÔNG gọi `addToCart`, gọi reserve/điều hướng đúng |
| 2 | ✅ | Hiện giá flash cho phiên **chưa ACTIVE** (fallback `flashSales[0]`, hoặc match variant bất kể status) | `ProductDetailPage.tsx:197-199`, `:556-565` | Chỉ coi là flash khi `slotStatus === "ACTIVE"` (xác minh giá trị thật: ACTIVE/ONGOING) **và** `now ∈ [slotStartTime, slotEndTime)`. Phiên UPCOMING → hiện badge "Sắp diễn ra" + giá thường | Unit test `pickActiveFlashSale` / selector với UPCOMING, ENDED, ACTIVE |
| 22 | ✅ | Giới hạn mua flash hard-code = 2, áp cả khi variant hiện tại không thuộc flash | `ProductDetailPage.tsx:419-421` | `ActiveFlashSaleDto` không có `userPurchaseLimit` → lấy từ `GET /flash-sales/items/{itemId}` (`userPurchaseLimit`, `availableStock`) hoặc bỏ giới hạn khi đi theo hướng điều hướng sang `/flash-sale/{itemId}`. Dùng `isCurrentVariantInFlashSale` thay `isFlashSale` | Test maxQty theo variant |

> **Batch B — quyết định user 2026-12-16:** #1 hướng (a): variant đang flash (ACTIVE + trong khung giờ) → "Mua ngay" điều hướng `/flash-sale/{itemId}`, ẩn "Thêm giỏ" + ẩn stepper số lượng. Không thêm badge "Sắp diễn ra" (phiên UPCOMING chỉ hiện giá thường). #22 mở rộng scope sang `ProductPricingBox.tsx`: `maxQtyPerUser` optional, không truyền thì ẩn ghi chú "tối đa N".

### Batch C — Trang xác nhận đơn Flash Sale (`/checkout/confirm`)

| # | Trạng thái | Lỗi | Vị trí | Hướng sửa (chờ user duyệt) | Test |
|---|---|---|---|---|---|
| 3 | ✅ | **Thanh toán thẻ tín dụng giả**: validate thẻ ở FE → PATCH `payment-method=CREDIT_CARD` → toast "Thanh toán thành công". Spec không có cổng thẻ | `ConfirmOrderContent.tsx:57`, `:230-262`, `:405-470` | **Đề xuất:** gỡ option CREDIT_CARD (hoặc disable "Sắp ra mắt"), xoá form nhập thẻ/CVV (không thu thập dữ liệu thẻ) | Test: không render option/inputs thẻ; không thể submit CREDIT_CARD |
| 4 | ✅ | COD gọi `PATCH /orders/{id}/payment-method` thay vì **`POST /orders/{id}/payment/cod`** → đơn có thể kẹt `PENDING_PAYMENT` rồi hết hạn | `ConfirmOrderContent.tsx:254` | Gọi `confirmCodPayment(orderId)` (thêm vào `payment.api.ts` nếu chưa có, endpoint `POST /api/v1/orders/{id}/payment/cod`) cho từng đơn; thành công → `/checkout/success` | Test: COD gọi đúng endpoint/method; lỗi → toast, không điều hướng |
| 16 | ✅ | Đọc `orders[0].shippingAddress.{recipientName,fullAddress,phone}` — không tồn tại | `ConfirmOrderContent.tsx:115-127` | Dùng field phẳng `recipientName`, `recipientPhone`, `shippingAddressText` của `OrderResponse` | Test render địa chỉ từ order |
| 17 | ✅ | Đổi địa chỉ chỉ đổi giao diện; đơn đã chốt địa chỉ lúc reserve. UI còn ưu tiên sổ địa chỉ thay vì địa chỉ thật của đơn | `ConfirmOrderContent.tsx:106-128`, `:200-222` | **Đề xuất:** hiển thị **địa chỉ của đơn** (read-only). Nếu muốn chọn địa chỉ → chọn **trước** khi reserve (trang `/flash-sale/[id]` gửi `addressId`). Không có API đổi địa chỉ đơn | Test: hiển thị địa chỉ đơn, không có nút đổi gây hiểu lầm |
| 18 | ✅ | Thiếu countdown giữ chỗ (`expiresAt`) + nút huỷ giữ chỗ | `ConfirmOrderContent.tsx` | Countdown theo `expiresAt` (dùng server time offset — `websocket-realtime.mdc`/`flash-sale-payment.mdc`), hết hạn → `/checkout/expired?orderCode=`; nút huỷ → `DELETE /flash-sales/reservations/{orderCode}` (`cancelReservation` đã có) | Hook/component test countdown + cancel |

> Phụ: component đang gọi `apiFetch` trực tiếp (`:84`, `:95`, `:192`) — vi phạm `api-data.mdc`. Chuyển sang hook trong `features/` **chỉ khi** đụng tới đoạn đó; không refactor lan man.

> **Batch C — quyết định user 2026-12-16:** #3 gỡ hẳn CREDIT_CARD (không giữ option disabled). #17 confirm hiển thị địa chỉ của đơn (read-only, từ API đơn), reserve vẫn dùng địa chỉ mặc định (không thêm chọn địa chỉ ở `/flash-sale/[id]`). #18 server time: thêm option `onServerTime` (tương thích ngược) vào `apiFetch` để đọc `timestamp` của envelope → offset. **Mở rộng scope (user duyệt):** sửa luôn bug `/checkout` (`CheckoutPageContent.tsx`) dùng `mockCheckoutData` khi đang tải/lỗi và chốt `selectedAddress = mockAddresses[0]` không cập nhật khi API về → địa chỉ chỉ lấy từ API (commit riêng, item **C-extra**).

### Batch D — Trang checkout giỏ hàng (`/checkout`) — làm SAU khi A merge

| # | Trạng thái | Lỗi | Vị trí | Hướng sửa (chờ user/BE) | Test |
|---|---|---|---|---|---|
| 5 | ✅ | COD: đặt đơn xong sang success, không gọi `/payment/cod` | `CheckoutPageContent.tsx:254-258` | **Phụ thuộc BE (Q1)**. Nếu BE không tự confirm khi `paymentMethod=COD` → sau `submitOrder` gọi `POST /orders/{id}/payment/cod` cho mọi `orderIds` | Test luồng COD |
| 6 | ✅ | Voucher sàn trừ trên UI nhưng không gửi BE (`CreateOrderRequest` không có field) → tổng hiển thị < số tiền thật | `checkout/api.ts:435-445`, `CheckoutPageContent.tsx:162-169` | **Phụ thuộc BE (Q2)**. Trong lúc chờ: ẩn chọn voucher sàn, hoặc không trừ vào tổng | Test: grandTotal FE == tổng `totalAmount` BE trả về |
| 7 | ✅ | Phí VibeCare 15.000₫/shop cộng vào tổng nhưng không gửi BE | `CheckoutPageContent.tsx:166` | **Đề xuất:** gỡ khỏi tổng (hoặc ẩn banner) cho tới khi BE hỗ trợ | Test grandTotal |
| 23 | ✅ | Đặt đơn lỗi chỉ `console.error`, không toast | `CheckoutPageContent.tsx:259-261` | Toast qua `error.<CODE>` (i18n.mdc mục 8) | Test hiển thị toast khi ApiError |
| 24 | ✅ | Voucher shop không áp được (`appliedShopVoucher` không bao giờ được set) | `CheckoutPageContent.tsx`, `CheckoutShopCard.tsx` | Nối picker voucher shop → `applyVoucher({storeId})` → set vào group → gửi `storeOrders[].voucherCode` | Test áp voucher shop |
| 25 | ✅ | `buyerNote` bị bỏ (BE không có field) | `CheckoutPageContent.tsx:220-224` | **Đề xuất:** ẩn ô ghi chú cho tới khi BE có field (hỏi user) | — |
| 15b | ✅ | Idempotency key sinh mới mỗi lần bấm (vô dụng chống double submit) | `CheckoutPageContent.tsx:250-252` | Sinh 1 key/lần mở trang (useRef), reset khi đổi giỏ; disable nút khi `isPending` | Test double-click chỉ gọi 1 lần |

> Tiền: dùng `decimal.js` cho phép cộng/trừ tổng (rule AGENTS "Tiền"), không `Number` + float.

> **Batch D — quyết định user 2026-12-16/17:** BE được hỏi qua source `flash-sale-b2c-UTC2` + spec live (Q1, Q2 mục 4). Lập yêu cầu BE `docs/handoffs/2026-12-16-fe-request-be-checkout-contract.md` (BE-1..BE-5). FE "đợi sẵn": #5 FE gọi `/payment/cod` cho đơn còn `PENDING_PAYMENT` (tự bỏ qua khi BE đã `CONFIRMED`); #6/#7/#25 ẩn sau cờ `NEXT_PUBLIC_CHECKOUT_{PLATFORM_VOUCHER,VIBECARE,BUYER_NOTE}` (mặc định `false`, không cộng/trừ vào tổng). `/checkout` bỏ hẳn mock (`useMockData`, voucher mock). **Thứ tự:** user cho làm D trước E (E vẫn ⬜) → chưa merge `origin/dev`.
> **BE phản hồi 2026-12-17** (`docs/handoffs/2026-12-17-be-response-checkout-contract.md`, đã code, CHƯA deploy): BE-1..4 làm đúng đề xuất; BE-5 **có phí ship** (30.000₫/đơn, miễn phí khi subtotal shop ≥ 300.000₫ — config BE, FE chỉ hiển thị số BE trả). FE chỉnh `totals.ts` chặn không âm theo từng đơn (voucher không trừ phí ship/VibeCare) + i18n mã lỗi mới. Cờ `.env` chỉ bật khi BE báo đã deploy (local đang bật để test BE local).

### Batch E — Trang QR + Success

| # | Trạng thái | Lỗi | Vị trí | Hướng sửa | Test |
|---|---|---|---|---|---|
| 8 | ✅ | QR dùng `mockQrOrderDetail` khi đang tải/lỗi → QR + số tiền **giả** | `QrPaymentPageContent.tsx` (`query.data ?? mockQrOrderDetail`) | Chỉ dùng mock khi `isMockMode()`. Loading → Skeleton; lỗi → ErrorState | Test: loading/error không render QR mock |
| 9 | ✅ | Success dùng mock khi thiếu `orderCode`; **không kiểm tra `paymentStatus`** → đơn chưa trả vẫn "thành công" | `SuccessPageContent.tsx` | Thiếu code → EmptyState. ZALOPAY mà `paymentStatus != SUCCESS` → điều hướng `/checkout/qr`; COD → hiển thị "Đặt hàng thành công (COD)" chỉ khi order `CONFIRMED` | Test 3 nhánh |
| 10 | ✅ | Giá gạch ngang hard-code `amount + 50.000` + nhãn "tiết kiệm" | `QrPaymentModule.tsx:330-343` | Xoá giá gạch + badge (không có dữ liệu BE) | Test snapshot/không render |
| 19 | ✅ | Không xử lý `FAILED`/`EXPIRED`; polling 3s chạy mãi | `QrPaymentPageContent.tsx`, `QrPaymentModule.tsx:173-186` | `FAILED` → `/checkout/failed?orderCode=`; hết `expiresAt` → `/checkout/expired?orderCode=`; dừng `refetchInterval` khi terminal/hết hạn | Hook/component test |
| 20 | ✅ | Luồng checkout không gọi `POST /orders/{id}/payment/zalopay` tạo phiên → QR có thể trống | `QrPaymentPageContent.tsx` | **Phụ thuộc BE (Q3)**. Nếu `/qr` trả `qrCodeUrl` rỗng → gọi `createZaloPayPayment(orderId)` (đã có trong `usePayment.ts`) | Test khi `qrCodeUrl` rỗng |
| 21 | ✅ | Đơn nhiều shop: `"A,B"` truyền vào `by-code/.../zalopay/query` và `by-code/.../cod` (nhiều khả năng chỉ nhận 1 mã) | `QrPaymentPageContent.tsx` `handleComplete`, `handleCod` | **Phụ thuộc BE (Q4)**. Nếu chỉ nhận 1 mã → lặp theo `shopOrders[].orderId` dùng endpoint theo `id` | Test multi-order |
| 26 | ✅ | Countdown QR dùng giờ máy khách | `QrPaymentModule.tsx:173-186` | Dùng `components/common/Countdown.tsx` (prop `serverNow`) hoặc cách lấy server time đang dùng ở `storefront/flash-sale/FlashSaleCountdownBar.tsx` — không tạo helper mới nếu đã có | Test với offset giả |

> **Batch E — quyết định user 2026-12-17:** giỏ nhiều shop + ZaloPay → **thanh toán lần lượt từng đơn** (QR của đơn chưa trả đầu tiên qua `/qr` 1 mã, nhãn "Đơn k/N"), theo Q3. Trạng thái trang QR lấy từ `GET /orders/by-codes` (`useConfirmOrders` + `refetchInterval` có điều kiện dừng) thay cho polling `/qr`; offset giờ server từ envelope `timestamp`. #20: không gọi `createZaloPayPayment` (BE `/qr` tự tạo phiên) — `qrCodeUrl` rỗng → ErrorState. #21: COD qua `useConfirmCodPayments` (từng `orderId`), "Tôi đã hoàn tất" qua `queryZaloPayPayment(orderId)`. Success: ZaloPay chưa SUCCESS → `/checkout/qr`; COD chỉ OK khi CONFIRMED/SHIPPING/COMPLETED. **Mở rộng scope nhỏ:** `adaptOrdersToSuccessView` đọc địa chỉ từ field phẳng `OrderResponse` (kèm đổi kiểu `getOrdersByCode` trong `orders/api.ts`, thêm `status` vào `mocks.ts`). Chưa merge `origin/dev` (có commit e25d8bd chạm file C/D) — chờ user.

---

## 3. Thứ tự & phụ thuộc

```text
Nhánh duy nhất: fix/purchase-flow  (tạo từ docs/purchase-flow-fix-plan, chứa sẵn plan + OpenAPI index)

A (contract) ─► B (product detail) ─► C (confirm flash sale) ─► E (QR + success) ─► D (cart checkout)

Q1–Q4 (BE) ──► D#5, D#6, E#20, E#21
```

- Lý do thứ tự: A sửa adapter dùng chung (D cần) · C thêm `confirmCodPayment` (E dùng) · D để cuối vì phụ thuộc A và chờ BE trả lời Q1/Q2 lâu nhất.
- Điều kiện bắt đầu mỗi phiên: đang ở `fix/purchase-flow`, `git status` sạch, các batch đứng trước đã ✅ ở mục 2 và có commit trên nhánh. Không đạt → DỪNG, báo user.
- Commit trên nhánh này của các batch trước là **đã được user duyệt** theo plan — check parallel work (Bước 0.0) vẫn phải chạy và báo kết quả, nhưng chỉ DỪNG khi thấy commit/thay đổi **ngoài** các batch trong plan này hoặc `git status` không sạch.
- C và E cùng sửa `features/checkout/payment.api.ts` nếu thêm `confirmCodPayment` → **C sở hữu** việc thêm hàm này; E chỉ dùng.
- Ước lượng: A ~0.5 ngày · B ~0.5–1 · C ~1 · D ~1 · E ~1.

---

## 4. Câu hỏi cho BE (ghi lại câu trả lời ở đây trước khi làm item phụ thuộc)

| # | Câu hỏi | Ảnh hưởng | Trả lời |
|---|---|---|---|
| Q1 | `POST /orders/checkout` với `paymentMethod=COD` có tự chuyển đơn sang `CONFIRMED` không, hay FE phải gọi `POST /orders/{id}/payment/cod`? | D#5 | ✅ (source BE + spec live 2026-12-16) **Không** — `createOrders` để `PENDING_PAYMENT` + TTL 300s; chỉ `confirmCodPayment` chuyển `CONFIRMED` → FE phải gọi `/payment/cod` từng đơn. Đã đề xuất BE tự confirm (handoff BE-1). |
| Q2 | Voucher sàn gửi ở đâu trong `CreateOrderRequest`? (hiện chỉ có `storeOrders[].voucherCode`) | D#6 | ✅ (source BE + spec live) Không có field riêng; chỉ qua `storeOrders[].voucherCode` (1 mã/đơn shop, tính trên subtotal 1 shop, gửi nhiều shop bị trừ lượt N lần). Đã đề xuất `platformVoucherCode` (handoff BE-2); FE ẩn sau cờ. |
| Q3 | `GET /orders/{orderCode}/qr` có tự tạo phiên ZaloPay (có `qrCodeUrl`) hay FE phải gọi `POST /orders/{id}/payment/zalopay` trước? | E#20 | ✅ (BE 2026-12-17, `docs/handoffs/2026-12-17-be-response-checkout-contract.md`) Checkout ZALOPAY tạo phiên cho **từng** đơn; `/qr` (CSV) trả QR của **đơn đầu**, chỉ tự tạo phiên khi đơn đầu chưa có payment; `amount` = **tổng** các đơn → giỏ nhiều shop có thể lệch (BE sửa đợt sau, gộp theo `checkoutCode`). Tạm thời FE cảnh báo / thanh toán lần lượt từng đơn. |
| Q4 | `by-code/{orderCode}/payment/zalopay/query` và `/payment/cod` có nhận CSV nhiều mã không? | E#21 | ✅ (BE 2026-12-17) **Không** — chỉ 1 mã (`findByOrderCode`). Giỏ nhiều shop → FE lặp từng mã. |
| Q5 | `PATCH /orders/{id}/payment-method` nhận những giá trị nào, có đổi trạng thái đơn không? | C#4 | ➖ Không cần cho C#4: Batch C bỏ hẳn PATCH, COD dùng `POST /orders/{id}/payment/cod` (spec live). Câu hỏi vẫn mở nếu nơi khác dùng PATCH. |
| Q6 | Giá trị enum thật của `VoucherResponse.discountType`, `status` và `ActiveFlashSaleDto.slotStatus` | A#12, B#2 | ✅ Voucher (live 2026-12-16, phiên đăng nhập): `discountType` ∈ `FIXED` \| `FIXED_AMOUNT` \| `PERCENT` (PERCENT thang 0–100); `status` thấy `ACTIVE`; voucher quá `endTime` vẫn `ACTIVE`. ✅ `slotStatus` (Batch B, live `GET /flash-sales/slots` + source BE): `UPCOMING` \| `ACTIVE` \| `ENDED` — KHÔNG có `ONGOING` |

---

## 5. Prompt cho từng phiên

> Copy nguyên khối prompt của batch vào phiên mới. Mỗi prompt bắt phiên đó đọc **5.0 Khối quy tắc chung** trong chính file này.

### 5.0 Khối quy tắc chung (mọi phiên bắt buộc tuân thủ)

```text
QUY TẮC BẮT BUỘC (không được bỏ qua, không tự rationalize):
1. Đọc trước khi code: AGENTS.md, docs/CLAUDE.md (read-only, KHÔNG sửa — đặc biệt §4, §6, §7, §8, §11, §12;
   bảng "Căn cứ từ docs/CLAUDE.md" ở mục 0 của plan), và các rule:
   .cursor/rules/{workflow-process,anti-drift-workflow,git-workflow,testing-required,
   api-data,flash-sale-b2c-api,flash-sale-payment,error-handling,i18n,component-pattern,no-overengineering}.mdc
   + node_modules/next/dist/docs/ cho API Next 16 nếu đụng route/page.
2. Mở đầu MỖI response bằng checklist anti-drift (tick ✅/❌).
3. Bước 0.0 — chạy 4 check parallel work (git fetch origin dev; git log origin/dev -20;
   git log origin/dev --since="7 days ago" -- <từng file trong scope>; git log fix/purchase-flow --oneline -20;
   plan cùng ngày; git worktree list). Commit của các batch trước trong plan này là hợp lệ (user đã duyệt);
   thấy thay đổi KHÁC ngoài plan hoặc git status không sạch → DỪNG, hỏi user.
4. Nhánh: TẤT CẢ batch làm trên 1 nhánh duy nhất fix/purchase-flow (user quyết định 2026-12-16).
   - Nếu nhánh đã có: git checkout fix/purchase-flow. Nếu chưa có: báo user, KHÔNG tự tạo nhánh khác.
   - KHÔNG tạo nhánh riêng cho batch, KHÔNG dùng worktree, KHÔNG chạy song song với phiên khác.
   - Kiểm tra mục 2: các batch đứng trước (thứ tự A → B → C → E → D) phải ✅; nếu chưa → DỪNG, báo user.
   - Chỉ commit file thuộc phạm vi batch mình (git add theo đường dẫn, KHÔNG git add . / -A).
   CẤM commit lên dev. CẤM push. CẤM sửa backend. CẤM tạo app/api/** hoặc pages/.
5. Đây là thay đổi PAYMENT (sensitive) → trình plan ngắn (file sửa, test sẽ viết, rủi ro) và
   CHỜ user duyệt trước khi sửa code. Item ghi "chờ user/BE" → hỏi, KHÔNG tự đoán.
6. TDD: viết test đỏ (vitest + @testing-library) → chạy xác nhận FAIL đúng lý do → sửa tối thiểu → xanh.
   Bugfix BẮT BUỘC reproduction test. Commit body liệt kê file test.
7. Contract: chỉ tin docs/api-research/openapi-index.md + swagger.json (spec live). Mọi HTTP qua apiFetch
   (src/lib/api/client.ts), không fetch trong component. Status: payment SUCCESS/FAILED/PENDING,
   order sau thanh toán = CONFIRMED. Header idempotency = "Idempotency-Key".
8. i18n: KHÔNG hard-code text mới; thêm key vào cả messages/vi.json + messages/en.json; lỗi API qua error.<CODE>.
9. Tiền: decimal.js, format formatVND. Không thêm lib mới. Không refactor ngoài scope.
10. Kết thúc: npm run test, npm run lint, npm run build, npx tsc --noEmit → báo pass/fail thật kèm output lỗi.
    Commit conventional (fix(scope): ...) trên fix/purchase-flow, ghi "Batch X" trong commit body, DỪNG không push.
    Chỉ batch CUỐI (D) mới git fetch origin dev + git merge origin/dev vào nhánh (conflict → DỪNG, hỏi user).
    Cập nhật cột "Trạng thái" của các item đã xong trong docs/superpowers/plans/2026-12-16-purchase-flow-fix-plan.md.
    Báo cáo theo format "Báo cáo sau khi hoàn thành task" trong AGENTS.md. Không tuyên bố "perfect/100%".
```

### 5.A Prompt — Batch A (Contract mapping)

```text
Thực hiện Batch A trong docs/superpowers/plans/2026-12-16-purchase-flow-fix-plan.md (lỗi #11, #12, #13, #14, #15).
Đọc mục 2 "Batch A" của file đó trước. Nhánh: fix/purchase-flow (batch đầu tiên).

Phạm vi file: src/features/checkout/api.ts, src/features/checkout/types.ts (nếu cần),
src/features/flash-sale/api.ts và test tương ứng (api.test.ts). KHÔNG sửa component.
Chỉ sửa adapter + Backend DTO type cho khớp schema: AddressResponse, VoucherResponse,
CartItemResponse, OrderResponse/OrderItemResponse; đổi header sang "Idempotency-Key".
Giữ nguyên domain type FE (Address, Voucher, CheckoutItem) để không lan sang UI.
Với #12: xác minh giá trị thật của discountType/status bằng GET https://vibe-mart-utc2.canluaz.io.vn/api/v1/vouchers/platform
(public) trước khi viết test; nếu không gọi được thì hỏi user.

BẮT BUỘC: đọc và tuân thủ TOÀN BỘ "5.0 Khối quy tắc chung" trong file plan này (10 quy tắc) trước khi làm bất cứ việc gì.
Trả lời tôi bằng tiếng Việt.
```

### 5.B Prompt — Batch B (Chi tiết SP / Flash Sale)

```text
Thực hiện Batch B trong docs/superpowers/plans/2026-12-16-purchase-flow-fix-plan.md (lỗi #1, #2, #22).
Đọc mục 2 "Batch B". Nhánh: fix/purchase-flow (yêu cầu Batch A ✅).

Phạm vi file: src/components/product-detail/ProductDetailPage.tsx (+ ProductCtaButtons.tsx nếu cần),
test tương ứng, messages/vi.json + en.json.
TRƯỚC KHI CODE hỏi user chọn hướng cho #1:
  (a) variant có flash ACTIVE → "Mua ngay" điều hướng /flash-sale/{itemId} (khuyến nghị, tái dùng luồng reserve sẵn có);
  (b) gọi reserveFlashSale trực tiếp rồi /checkout/confirm?orderCode=...
và với "Thêm giỏ" khi variant đang flash: ẩn / disable kèm tooltip / giữ (giá thường, có cảnh báo).
#2: chỉ coi là flash khi slotStatus ACTIVE (xác minh giá trị thật từ API live) và now trong [start, end).
#22: bỏ hard-code 2, theo hướng user chọn ở #1.

BẮT BUỘC: đọc và tuân thủ TOÀN BỘ "5.0 Khối quy tắc chung" trong file plan này (10 quy tắc) trước khi làm bất cứ việc gì.
Trả lời tôi bằng tiếng Việt.
```

### 5.C Prompt — Batch C (Xác nhận đơn Flash Sale)

```text
Thực hiện Batch C trong docs/superpowers/plans/2026-12-16-purchase-flow-fix-plan.md (lỗi #3, #4, #16, #17, #18).
Đọc mục 2 "Batch C" và mục 4 (Q5). Nhánh: fix/purchase-flow (yêu cầu Batch A, B ✅).

Phạm vi file: src/components/storefront/checkout/ConfirmOrderContent.tsx,
src/features/checkout/payment.api.ts (THÊM confirmCodPayment(orderId) → POST /api/v1/orders/{id}/payment/cod — batch C sở hữu hàm này),
src/features/orders/types.ts (nếu cần type OrderResponse phẳng), test tương ứng, messages/*.json.
TRƯỚC KHI CODE hỏi user:
  - #3: gỡ hẳn CREDIT_CARD hay để disabled "Sắp ra mắt"? (KHÔNG giữ form thu số thẻ/CVV trong mọi trường hợp)
  - #17: hiển thị địa chỉ của đơn dạng read-only (khuyến nghị) có OK không?
#18: countdown theo expiresAt dùng server time offset (xem flash-sale-payment.mdc), hết hạn → /checkout/expired?orderCode=;
nút huỷ giữ chỗ dùng cancelReservation(orderCode) có sẵn trong src/features/flash-sale/api.ts, có dialog xác nhận.

BẮT BUỘC: đọc và tuân thủ TOÀN BỘ "5.0 Khối quy tắc chung" trong file plan này (10 quy tắc) trước khi làm bất cứ việc gì.
Trả lời tôi bằng tiếng Việt.
```

### 5.D Prompt — Batch D (Checkout giỏ hàng) — chỉ bắt đầu khi Batch A đã merge vào dev

```text
Thực hiện Batch D trong docs/superpowers/plans/2026-12-16-purchase-flow-fix-plan.md (lỗi #5, #6, #7, #15b, #23, #24, #25).
Đọc mục 2 "Batch D" và mục 4 (Q1, Q2). Nhánh: fix/purchase-flow (batch CUỐI — yêu cầu A, B, C, E ✅; nếu chưa → DỪNG, báo user).
Sau khi xong: git fetch origin dev + git merge origin/dev, chạy lại toàn bộ test/lint/build, báo user để mở 1 PR.

Phạm vi file: src/components/storefront/checkout/CheckoutPageContent.tsx, CheckoutShopCard.tsx,
VoucherPickerModal.tsx (nếu cần), src/features/checkout/{api.ts,hooks.ts}, test tương ứng, messages/*.json.
Nguyên tắc: tổng tiền FE hiển thị PHẢI bằng tổng BE sẽ thu. Mọi khoản FE không gửi được lên BE
(voucher sàn, VibeCare, ghi chú) → hỏi user: ẩn hay giữ; KHÔNG được trừ/cộng vào tổng khi BE không nhận.
#5, #6: nếu Q1/Q2 trong mục 4 chưa có câu trả lời → hỏi user, không tự đoán.
Tính tiền bằng decimal.js. Idempotency key ổn định cho 1 lần checkout (useRef), disable nút khi isPending.

BẮT BUỘC: đọc và tuân thủ TOÀN BỘ "5.0 Khối quy tắc chung" trong file plan này (10 quy tắc) trước khi làm bất cứ việc gì.
Trả lời tôi bằng tiếng Việt.
```

### 5.E Prompt — Batch E (QR + Success)

```text
Thực hiện Batch E trong docs/superpowers/plans/2026-12-16-purchase-flow-fix-plan.md (lỗi #8, #9, #10, #19, #20, #21, #26).
Đọc mục 2 "Batch E" và mục 4 (Q3, Q4). Nhánh: fix/purchase-flow (yêu cầu A, B, C ✅).

Phạm vi file: src/components/storefront/checkout/{QrPaymentPageContent,QrPaymentModule,SuccessPageContent,SuccessModule}.tsx,
src/features/checkout/{hooks.ts,usePayment.ts}, src/features/orders/{hooks.ts,types.ts} nếu cần, test tương ứng, messages/*.json.
KHÔNG thêm hàm mới vào payment.api.ts — dùng confirmCodPayment do Batch C đã thêm trên nhánh này.
Mock chỉ được dùng khi isMockMode(). Trang success phải dựa vào paymentStatus/status thật từ BE.
#20, #21: nếu Q3/Q4 chưa có câu trả lời → hỏi user; có thể làm #8, #9, #10, #19, #26 trước.
Dừng polling khi trạng thái terminal (SUCCESS/FAILED) hoặc quá expiresAt.

BẮT BUỘC: đọc và tuân thủ TOÀN BỘ "5.0 Khối quy tắc chung" trong file plan này (10 quy tắc) trước khi làm bất cứ việc gì.
Trả lời tôi bằng tiếng Việt.
```

---

## 5.F Follow-up sau smoke test trình duyệt (2026-12-17)

Dữ liệu test: phiên Flash Sale `[FE-TEST]` (slot 32, item 106/107) trên DB dev.

| Lỗi | Batch | Trạng thái |
|---|---|---|
| Trang failed hiện giờ giữ chỗ theo UTC | E | ✅ (Asia/Ho_Chi_Minh) |
| Trang xác nhận thiếu phí vận chuyển / voucher sàn / VibeCare | C | ✅ |
| Modal voucher không hiện mức giảm, đơn tối thiểu; voucher chưa đủ điều kiện vẫn "Có thể dùng" | A#12 / D#24 | ✅ (khoá + ghi số tiền còn thiếu, i18n) |
| Thẻ shop thứ 2 ghi "Đơn 1" | D | ✅ |
| Mô tả ZaloPay "1 mã QR duy nhất", trang QR "gộp / 1 lần quét" | D / E | ✅ |
| Nút "Thử lại" nhưng dẫn sang trang Đơn hàng (QR thiếu mã, COD chưa xác nhận) | E | ✅ |
| Chi tiết đơn: địa chỉ trống, "Tổng tiền hàng" sai (field BE phẳng) | ngoài plan | ✅ (normalize `getOrderById`) |
| Chi tiết đơn: COD đã xác nhận hiện "Đã thanh toán" | ngoài plan | ✅ |
| Lý do lỗi áp voucher từ BE (`code: 400` số, message thô) | D#24 | ⏳ cần BE trả mã lỗi có nghĩa |
| Trang expired ghi "15 phút" (`holdDurationMinutes(15)` hard-code) | E | ⏳ BE |
| Đơn giỏ thường quá hạn vẫn `PENDING_PAYMENT`; payment không bao giờ `FAILED` | E | ⏳ BE |

## 6. Definition of Done (toàn bộ plan)

- [ ] 26 item ở mục 2 chuyển ⬜ → ✅ (hoặc ghi rõ "hoãn — lý do" được user duyệt).
- [ ] Q1–Q6 có câu trả lời ghi ở mục 4.
- [ ] Smoke test thủ công trên `npm run dev` (env trỏ server live): SP thường → giỏ → checkout ZaloPay → QR → success; SP flash → reserve → confirm → COD → success; QR để hết hạn → expired.
- [ ] Mỗi batch: test/lint/build/tsc pass, commit trên nhánh `fix/purchase-flow`, chưa push.
- [ ] Sau batch D: đã merge `origin/dev` vào `fix/purchase-flow`, test/lint/build/tsc pass, báo user mở 1 PR duy nhất.
