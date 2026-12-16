# FE → BE: Yêu cầu bổ sung contract `POST /api/v1/orders/checkout`

> Ngày: 2026-12-16 · Người gửi: FE (`flash-sale-b2c-fe`, nhánh `fix/purchase-flow`, Batch D)
> Căn cứ: source BE `flash-sale-b2c-UTC2` (`OrderServiceImpl.createOrders`, `PaymentServiceImpl.confirmCodPayment`,
> `VoucherServiceImpl.validateVoucherForOrder`) + spec live `docs/api-research/swagger.json` (2026-12-16) — hai nguồn khớp nhau.
> Nguyên tắc (docs/CLAUDE.md §7): **số tiền FE hiển thị phải bằng số tiền BE thu**; FE không tự quyết tiền.

## Tóm tắt

| # | Yêu cầu | Mức | FE đã chuẩn bị | Cờ FE bật khi BE xong |
|---|---|---|---|---|
| BE-1 | COD: checkout với `paymentMethod=COD` tự xác nhận đơn | 🔴 | ✅ FE tự gọi `POST /orders/{id}/payment/cod` cho đơn còn `PENDING_PAYMENT`, bỏ qua đơn đã `CONFIRMED` → chạy đúng cả trước và sau khi BE sửa | Không cần cờ |
| BE-2 | Voucher sàn: thêm `platformVoucherCode` vào `CreateOrderRequest` | 🔴 | ✅ UI ẩn; bật cờ → hiện ô voucher sàn + gửi field | `NEXT_PUBLIC_CHECKOUT_PLATFORM_VOUCHER=true` |
| BE-3 | Ghi chú cho shop: thêm `buyerNote` vào `CheckoutStoreOrderRequest` | 🟠 | ✅ UI ẩn; bật cờ → hiện ô ghi chú + gửi field | `NEXT_PUBLIC_CHECKOUT_BUYER_NOTE=true` |
| BE-4 | VibeCare: thêm `vibeCare` + phí do BE tính | 🟡 | ✅ UI ẩn; bật cờ **và** cart trả `vibeCareFeePerOrder > 0` → hiện + gửi field | `NEXT_PUBLIC_CHECKOUT_VIBECARE=true` |
| BE-5 | Xác nhận phí ship | 🟡 | FE hiển thị đúng `shippingFee` BE trả (hiện luôn 0) | — |

Khi BE deploy xong item nào → báo FE, FE bật cờ tương ứng trong `.env` (không cần sửa code).

---

## BE-1 — COD không được xác nhận khi checkout giỏ hàng 🔴

**Hiện trạng (source + spec):** `createOrders` tạo mọi đơn với `status = "PENDING_PAYMENT"`, `expiresAt = now + 300s`.
Nhánh `COD` chỉ gán `response.paymentMethod = "COD"`, **không tạo Payment, không đổi status**.
→ Nếu client không gọi thêm `POST /orders/{id}/payment/cod`, đơn COD bị huỷ timeout sau 5 phút.

**Đề xuất:** trong `createOrders`, khi `paymentMethod == COD` → trong **cùng transaction** gọi logic của
`confirmCodPayment` (tạo `Payment{method=COD,status=PENDING}`, `order.status = CONFIRMED`, không áp TTL giữ chỗ),
trả về `OrderResponse.status = "CONFIRMED"`. Tránh trạng thái nửa vời khi đơn nhiều shop (đơn A confirmed, đơn B timeout).

**Bổ sung:** validate `paymentMethod` ∈ {`ZALOPAY`, `COD`} (hiện là `String` tự do, sai giá trị → đơn kẹt `PENDING_PAYMENT`).

**FE hiện tại:** sau checkout, với mỗi đơn có `status == "PENDING_PAYMENT"` FE gọi `POST /orders/{id}/payment/cod`;
đơn đã `CONFIRMED` thì bỏ qua. Khi BE sửa xong, FE tự động không gọi nữa — **không cần đổi gì**.

## BE-2 — Voucher sàn không có chỗ gửi 🔴

**Hiện trạng:** `CreateOrderRequest` = `{ shippingAddressId, storeOrders[], paymentMethod }`. Voucher sàn (`store == null`)
chỉ gửi được qua `storeOrders[i].voucherCode`, khi đó:
- mỗi đơn shop chỉ 1 mã → không dùng được **cả** voucher sàn **và** voucher shop;
- mức giảm tính trên subtotal **một** đơn shop, không phải tổng giỏ;
- gửi cùng mã cho nhiều shop → `usedQuantity` +N, `VoucherUsage` N bản ghi, dễ dính `VOUCHER_400_4`.

**Đề xuất contract:**

```jsonc
// POST /api/v1/orders/checkout
{
  "shippingAddressId": 1,
  "paymentMethod": "ZALOPAY",
  "platformVoucherCode": "VIBE30K",          // MỚI, optional
  "storeOrders": [
    { "storeId": 10, "voucherCode": "SHOP10K", "items": [ { "variantId": 5, "quantity": 1 } ] }
  ]
}
```

Quy tắc tính (FE hiển thị theo đúng quy tắc này):
1. Mỗi đơn shop: `base_i = subtotalAmount_i − voucherDiscountAmount_i` (voucher shop như hiện tại).
2. Validate voucher sàn: `store == null`, các điều kiện như `validateVoucherForOrder`, `minOrderAmount` so với `Σ base_i`.
3. `D = calculateDiscountAmount(voucher, Σ base_i)` — **cùng công thức** với `POST /vouchers/apply { code, subtotalAmount: Σ base_i }` (không `storeId`). FE dùng endpoint này để hiển thị trước.
4. Phân bổ `D` theo tỉ lệ `base_i`, làm tròn đến đồng, phần dư dồn vào đơn cuối → `Σ platformVoucherDiscountAmount_i == D`.
5. `totalAmount_i = max(0, base_i − platformVoucherDiscountAmount_i)` (+ phí VibeCare nếu có, xem BE-4).
6. `usedQuantity` +1 **một lần** cho cả lần checkout; `VoucherUsage` 1 bản ghi (hoặc mỗi đơn 1 bản ghi nhưng `countByVoucherIdAndUserId` phải tính theo lần checkout).

**Response:** `OrderResponse` thêm `platformVoucherDiscountAmount` (number, 0 nếu không có).
Mã lỗi: dùng lại `VOUCHER_*`; thêm mã riêng nếu `platformVoucherCode` là voucher shop (vd `VOUCHER_400_NOT_PLATFORM`).

## BE-3 — Ghi chú cho shop (`buyerNote`) bị bỏ 🟠

**Hiện trạng:** `CheckoutStoreOrderRequest` không có field ghi chú; UI có ô nhập nhưng dữ liệu không đi đâu.

**Đề xuất:** `CheckoutStoreOrderRequest.buyerNote: string` (optional, tối đa 500 ký tự, `@Size`), lưu vào `Order`,
trả về trong `OrderResponse.buyerNote` và hiển thị ở Seller Center (chi tiết đơn).

## BE-4 — VibeCare (gói bảo hành) chưa có ở BE 🟡

**Hiện trạng:** UI cộng 15.000₫/đơn vào tổng nhưng BE không nhận, không thu → tổng FE lệch tổng BE.

**Đề xuất (hoặc BE xác nhận bỏ tính năng để FE gỡ hẳn):**
- `CheckoutStoreOrderRequest.vibeCare: boolean` (optional, default false).
- Phí do BE cấu hình, FE **không** hard-code: `CartResponse.vibeCareFeePerOrder: number` (0 hoặc vắng = chưa hỗ trợ).
- `OrderResponse.vibeCareFeeAmount: number`, **đã cộng vào** `totalAmount`.

## BE-5 — Phí vận chuyển 🟡

`CartServiceImpl` luôn trả `shippingFee = 0` và `Order.totalAmount` không cộng phí ship. FE đang hiển thị theo số BE trả (0₫).
Nhờ BE xác nhận đây là chủ đích (miễn phí ship). Nếu sau này có phí ship → cần đưa vào `totalAmount` và trả `OrderResponse.shippingFee`.

---

## Câu hỏi liên quan (Batch E, ghi lại để BE trả lời cùng lúc)

- Q3: `GET /orders/{orderCode}/qr` có tự tạo phiên ZaloPay (có `qrCodeUrl`) không, hay FE phải gọi `POST /orders/{id}/payment/zalopay` trước?
  (Source hiện tại: checkout với `ZALOPAY` có gọi `createZaloPayPayment` cho **từng** đơn — đơn nhiều shop sinh nhiều QR.)
- Q4: `by-code/{orderCode}/payment/zalopay/query` và `by-code/{orderCode}/payment/cod` có nhận CSV nhiều mã không?
  (Source hiện tại: `findByOrderCode(orderCode)` → **chỉ 1 mã**.)

## Checklist BE khi xong

- [ ] Cập nhật Swagger (`/v3/api-docs`) cho các field mới.
- [ ] Báo FE item nào đã deploy lên `https://vibe-mart-utc2.canluaz.io.vn` để bật cờ.
