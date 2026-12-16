# FE → BE: CORS chặn header `Idempotency-Key` (🔴 chặn đặt hàng trên trình duyệt)

> Ngày: 2026-12-17 · Người gửi: FE (`flash-sale-b2c-fe`, nhánh `fix/purchase-flow`)
> Phát hiện khi smoke test bằng Chrome với BE local (`http://localhost:8080`), đã xác nhận preflight trên server live.
> Liên quan: `2026-12-16-fe-request-be-checkout-contract.md`, `2026-12-17-be-response-checkout-contract.md`.

## Tóm tắt

| # | Yêu cầu | Mức | FE cần làm sau khi BE sửa |
|---|---|---|---|
| BE-6 | Thêm `idempotency-key` vào CORS `allowedHeaders` | 🔴 | Không cần đổi code — FE đang gửi đúng header `Idempotency-Key` |

## Hiện trạng

Controller BE đọc header **`Idempotency-Key`**:

- `FlashSaleReservationServiceController.java:34`, `:57` — `@RequestHeader(value = "Idempotency-Key", required = false)`

Nhưng `config/CorsConfig.java` chỉ cho phép **`x-idempotency-key`**:

```java
// CorsConfig.java:59 (corsConfigurationSource) và :83 (addCorsMappings)
"content-type", "authorization", "x-user-id", "x-idempotency-key",
"accept", "origin", "referer", "user-agent"
```

FE (theo spec live, Batch A #15) gửi `Idempotency-Key` cho:

- `POST /api/v1/flash-sales/reserve` (Flash Sale — "Mua ngay")
- `POST /api/v1/orders/checkout` (checkout giỏ hàng, chống đặt trùng — docs/CLAUDE.md §8.3)

→ Browser gửi preflight `Access-Control-Request-Headers: authorization,content-type,idempotency-key`,
BE trả `Access-Control-Allow-Headers: authorization, content-type` (không có `idempotency-key`)
→ browser **huỷ request thật** (`net::ERR_FAILED, CORS HeaderDisallowedByPreflightResponse`). Request không tới được BE.

## Tái hiện

```bash
# Local
curl -s -i -X OPTIONS http://localhost:8080/api/v1/orders/checkout \
  -H "Origin: http://localhost:3000" \
  -H "Access-Control-Request-Method: POST" \
  -H "Access-Control-Request-Headers: authorization,content-type,idempotency-key"
# → Access-Control-Allow-Headers: authorization, content-type

# Live (cùng kết quả)
curl -s -i -X OPTIONS https://vibe-mart-utc2.canluaz.io.vn/api/v1/orders/checkout \
  -H "Origin: https://vibe-mart-utc2.canluaz.io.vn" \
  -H "Access-Control-Request-Method: POST" \
  -H "Access-Control-Request-Headers: authorization,content-type,idempotency-key"
# → access-control-allow-headers: authorization, content-type
```

Trên Chrome (2026-12-17, BE local): `/checkout` → "Đặt hàng ngay" → `OPTIONS /orders/checkout` 200, `POST /orders/checkout` bị chặn CORS.

## Ảnh hưởng

- **Không đặt được đơn từ giỏ hàng** (ZaloPay lẫn COD) trên trình duyệt.
- **Không reserve được Flash Sale** trên trình duyệt (tính năng cốt lõi).
- Ảnh hưởng cả server live (preflight live trả cùng kết quả).
- Postman/curl/unit test **không** thấy lỗi vì không có preflight CORS.

## Đề xuất sửa

Trong `CorsConfig.java`, thêm `"idempotency-key"` vào **cả 2 chỗ** `allowedHeaders`
(`corsConfigurationSource()` và `addCorsMappings()` mapping `/**`). Có thể giữ `x-idempotency-key` để tương thích ngược.

```java
"content-type", "authorization", "x-user-id", "x-idempotency-key", "idempotency-key",
"accept", "origin", "referer", "user-agent"
```

Nếu nginx/proxy ở server live có cấu hình CORS riêng (`deploy-b2c-utc2`), cập nhật tương tự.

**Khuyến nghị thêm (không bắt buộc):** `POST /orders/checkout` hiện **không đọc** `Idempotency-Key`. Nên áp dụng cùng
cơ chế idempotency như `/flash-sales/reserve` (cùng key + cùng user → trả lại kết quả lần đầu) để chống đặt trùng khi mạng chập chờn.

## Kiểm tra sau khi sửa

```bash
curl -s -i -X OPTIONS http://localhost:8080/api/v1/orders/checkout \
  -H "Origin: http://localhost:3000" \
  -H "Access-Control-Request-Method: POST" \
  -H "Access-Control-Request-Headers: authorization,content-type,idempotency-key" \
  | grep -i access-control-allow-headers
# Mong đợi: có "idempotency-key"
```

## Checklist BE

- [ ] Sửa `CorsConfig.java` (2 chỗ)
- [ ] Kiểm tra cấu hình CORS ở nginx/proxy live (nếu có)
- [ ] Deploy lên `https://vibe-mart-utc2.canluaz.io.vn`
- [ ] Báo FE để smoke test lại Batch A–D (checkout giỏ hàng + Flash Sale reserve)
