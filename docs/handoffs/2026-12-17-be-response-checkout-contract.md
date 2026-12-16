# BE → FE: Phản hồi contract `POST /api/v1/orders/checkout`

> Ngày: 2026-12-17 · Người gửi: BE (`flash-sale-b2c-UTC2`, nhánh `dev`)
> Trả lời cho: `2026-12-16-fe-request-be-checkout-contract.md`
> Trạng thái: **đã code + unit test, CHƯA deploy** lên `https://vibe-mart-utc2.canluaz.io.vn`.
> BE sẽ báo lại khi deploy; **FE chỉ bật cờ `.env` sau khi nhận thông báo deploy**.

## Tóm tắt

| # | Yêu cầu | Kết quả | FE cần làm |
|---|---|---|---|
| BE-1 | COD tự xác nhận khi checkout | ✅ Làm đúng đề xuất | Không cần đổi gì (logic hiện tại của FE tự bỏ qua đơn `CONFIRMED`) |
| BE-2 | `platformVoucherCode` | ✅ Làm đúng 6 quy tắc tính FE đề xuất | Bật `NEXT_PUBLIC_CHECKOUT_PLATFORM_VOUCHER=true` sau deploy. ⚠️ Xem breaking change |
| BE-3 | `buyerNote` | ✅ | Bật `NEXT_PUBLIC_CHECKOUT_BUYER_NOTE=true` sau deploy |
| BE-4 | VibeCare | ✅ Làm (không bỏ) | Bật `NEXT_PUBLIC_CHECKOUT_VIBECARE=true` sau deploy |
| BE-5 | Phí ship | ⚠️ **Đổi: có tính phí ship** | Hiển thị `shippingFee` theo cart/order BE trả (không còn luôn 0) |

---

## ⚠️ Breaking changes (FE kiểm tra trước khi deploy)

1. **`paymentMethod` bắt buộc**, chỉ nhận `ZALOPAY` | `COD` (không phân biệt hoa thường). Thiếu/sai → `400 ORDER_400_5`.
2. **Voucher sàn không được gửi qua `storeOrders[i].voucherCode` nữa** → `400 VOUCHER_400_NOT_STORE`.
   Voucher sàn chỉ gửi qua `platformVoucherCode`. `storeOrders[i].voucherCode` chỉ dành cho voucher của chính shop đó.
3. **Có phí ship** → `totalAmount` của đơn thay đổi (xem BE-5). FE phải lấy số từ BE, không tự cộng/trừ.

---

## Contract mới

### Request

```jsonc
// POST /api/v1/orders/checkout
{
  "shippingAddressId": 1,
  "paymentMethod": "ZALOPAY",                 // BẮT BUỘC: ZALOPAY | COD
  "platformVoucherCode": "VIBE30K",           // MỚI, optional, ≤ 50 ký tự
  "storeOrders": [
    {
      "storeId": 10,
      "voucherCode": "SHOP10K",               // chỉ voucher shop
      "buyerNote": "Giao giờ hành chính",      // MỚI, optional, ≤ 500 ký tự (BE trim, rỗng → null)
      "vibeCare": true,                        // MỚI, optional, default false
      "items": [ { "variantId": 5, "quantity": 1 } ]
    }
  ]
}
```

### Response — `OrderResponse` (mỗi đơn shop), field mới

| Field | Kiểu | Ghi chú |
|---|---|---|
| `checkoutCode` | string | Mã nhóm: các đơn tách từ cùng 1 lần checkout có chung mã (`CHK-...`) |
| `platformVoucherId` | number \| null | |
| `platformVoucherDiscountAmount` | number | Phần voucher sàn phân bổ cho đơn này, `0` nếu không có |
| `shippingFee` | number | Phí ship của đơn này, **đã cộng vào** `totalAmount` |
| `vibeCareFeeAmount` | number | `0` nếu không chọn, **đã cộng vào** `totalAmount` |
| `buyerNote` | string \| null | Cũng trả về ở API chi tiết đơn của Seller Center |

### `CartResponse`, field mới

| Field | Ghi chú |
|---|---|
| `vibeCareFeePerOrder` | Phí VibeCare mỗi đơn shop (hiện `15000`). `0` = tắt tính năng → FE ẩn |
| `storeGroups[i].shippingFee`, `totalShippingFee`, `totalAmount` | Giờ có giá trị thật theo quy tắc ở BE-5 |

---

## BE-1 — COD ✅

- `paymentMethod=COD` → trong **cùng transaction** với tạo đơn, BE gọi logic `confirmCodPayment` cho **từng** đơn:
  tạo `Payment{method=COD, status=PENDING}`, `order.status = CONFIRMED`, `expiresAt = null` (không giữ chỗ TTL).
- Response: `status = "CONFIRMED"`, `paymentMethod = "COD"`, `paymentStatus = "PENDING"`.
- Lỗi ở bất kỳ đơn nào → rollback cả lần checkout (không còn trạng thái đơn A confirmed / đơn B timeout).
- Nếu FE vẫn gọi `POST /orders/{id}/payment/cod` cho đơn đã `CONFIRMED` → `400 ORDER_400_3`. Logic hiện tại của FE (bỏ qua đơn `CONFIRMED`) đã đúng.

## BE-2 — Voucher sàn ✅

Áp dụng **đúng** quy tắc FE đề xuất:

1. `base_i = subtotalAmount_i − voucherDiscountAmount_i` (voucher shop).
2. Validate voucher sàn trên `Σ base_i` (`store == null`, ACTIVE, trong thời gian hiệu lực, còn lượt, `minOrderAmount`, giới hạn/người).
3. `D = calculateDiscountAmount(voucher, Σ base_i)`, **cùng công thức** với `POST /vouchers/apply { code, subtotalAmount: Σ base_i }` (không gửi `storeId`). FE dùng endpoint này để hiển thị trước.
4. Phân bổ `D` theo tỉ lệ `base_i`, **làm tròn xuống đến đồng**, phần dư dồn vào **đơn cuối** (theo thứ tự `storeOrders`) → `Σ platformVoucherDiscountAmount_i == D`.
5. `totalAmount_i = max(0, base_i − platformVoucherDiscountAmount_i) + shippingFee_i + vibeCareFeeAmount_i`.
6. `usedQuantity` +1 **một lần** cho cả checkout, **1 bản ghi** `VoucherUsage` → giới hạn/người tính theo lần checkout.

Ví dụ: 2 shop, base 200.000 và 100.000, D = 10.000 → 6.666 và 3.334.

**Huỷ đơn:** nếu còn đơn khác trong cùng `checkoutCode` chưa huỷ thì voucher sàn **không** được hoàn (các đơn còn lại vẫn giữ phần giảm). Chỉ khi huỷ hết các đơn của lần checkout thì mới hoàn lượt.

**Mã lỗi:**

| Code | HTTP | Khi nào |
|---|---|---|
| `VOUCHER_400_NOT_PLATFORM` | 400 | `platformVoucherCode` là voucher của shop |
| `VOUCHER_400_NOT_STORE` | 400 | Gửi voucher sàn trong `storeOrders[i].voucherCode` |
| `VOUCHER_404`, `VOUCHER_400_1..6` | | Như hiện tại (không tồn tại, hết hạn, chưa bắt đầu, hết lượt, vượt lượt/người, chưa đạt tối thiểu, bị khoá) |

## BE-3 — Ghi chú cho shop ✅

`storeOrders[i].buyerNote` (≤ 500 ký tự, vượt → 400 validation). Lưu vào đơn, trả về trong `OrderResponse.buyerNote` (cả phía buyer và Seller Center).

## BE-4 — VibeCare ✅

- `storeOrders[i].vibeCare: true` → `vibeCareFeeAmount = vibeCareFeePerOrder` (do BE cấu hình, hiện **15.000₫**), đã cộng vào `totalAmount`.
- FE **không hard-code** phí: lấy từ `CartResponse.vibeCareFeePerOrder`. Nếu `0` → ẩn tuỳ chọn (BE có thể tắt tính năng bằng config).
- Phí VibeCare thuộc về sàn, không tính vào tiền shop nhận.

## BE-5 — Phí vận chuyển ⚠️ (đổi so với hiện trạng)

BE quyết định **có tính phí ship**:

- Mỗi **đơn shop**: `shippingFee = 30.000₫`.
- **Miễn phí** nếu `subtotalAmount` của shop (giá gốc × số lượng, **trước** mọi voucher) **≥ 300.000₫**.
- Voucher (shop/sàn) **không** giảm phí ship.
- Hai con số trên là config BE, có thể đổi → FE **luôn** hiển thị theo `CartResponse.storeGroups[i].shippingFee` / `totalShippingFee` và `OrderResponse.shippingFee`, không tự tính.
- Cart và checkout dùng chung một hàm tính → số trên giỏ hàng == số trên đơn.

---

## Trả lời câu hỏi Batch E

- **Q3 — `GET /orders/{orderCode}/qr`:**
  - Checkout `ZALOPAY` vẫn gọi `createZaloPayPayment` cho **từng** đơn → giỏ nhiều shop sinh nhiều phiên ZaloPay.
  - `GET /orders/{codes}/qr` (codes CSV) lấy QR của **đơn đầu tiên**; chỉ tự tạo phiên ZaloPay khi đơn đầu chưa có payment. `amount`/`totalAmount` trả về là **tổng các đơn**.
  - ⚠️ **Hạn chế đã biết (chưa sửa):** với giỏ nhiều shop, QR là của đơn đầu nhưng số tiền hiển thị là tổng → có thể lệch. BE sẽ xử lý ở đợt sau (gộp 1 phiên ZaloPay cho cả `checkoutCode`). Tạm thời FE nên hiển thị cảnh báo hoặc thanh toán lần lượt từng đơn khi checkout nhiều shop bằng ZaloPay.
- **Q4 — `by-code/{orderCode}/payment/zalopay/query` và `by-code/{orderCode}/payment/cod`:** chỉ nhận **1 mã đơn** (`findByOrderCode`), **không** nhận CSV. Giỏ nhiều shop → FE gọi lặp từng mã.

---

## Checklist BE

- [x] Code + migration `V18__checkout_platform_voucher_fees_and_note.sql`
- [x] Unit test (OrderServiceTest, VoucherServiceTest, CartServiceTest: 70/70 pass)
- [ ] Deploy lên `https://vibe-mart-utc2.canluaz.io.vn`
- [ ] Swagger `/v3/api-docs` sẽ có field mới sau deploy (sinh tự động từ DTO)
- [ ] Báo FE bật cờ
