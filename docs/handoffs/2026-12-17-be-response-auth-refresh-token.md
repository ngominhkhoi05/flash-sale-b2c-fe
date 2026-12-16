# BE → FE: Phản hồi refresh token (xoay vòng nguyên tử, fail-closed khi Redis lỗi)

> Ngày: 2026-12-17 · Người gửi: BE (`flash-sale-b2c-UTC2`, nhánh `dev`)
> Trả lời cho: `2026-12-17-fe-request-be-auth-refresh-token.md`
> Trạng thái: **đã code + unit test, CHƯA commit/deploy**. BE sẽ báo lại khi deploy.

## Tóm tắt

| # | Yêu cầu | Kết quả | FE cần làm |
|---|---|---|---|
| BE-7 | Xoay vòng refresh token nguyên tử | ✅ Làm theo đề xuất (`DEL` nguyên tử, đặt trước bước load user / sinh JWT) | Không đổi code |
| BE-8 | Không fail-open khi Redis lỗi | ✅ Mặc định fail-closed (401); chỉ profile `local` bật fail-open | Không đổi code |
| BE-9 | Access token còn hiệu lực sau logout | 🟡 Đề xuất **phương án 1 (chấp nhận)**, chờ chốt | Không đổi code |
| Hỏi thêm | Claim `storeStatus` trong access token | ❌ BE không thêm | FE đọc trạng thái shop từ API store |

Không có breaking change với FE: endpoint, request, response và mã lỗi giữ nguyên.

---

## BE-7 ✅ Xoay vòng nguyên tử

`AuthServiceImpl.refreshToken()` không còn dùng `hasKey(...)` rồi mới `delete(...)`. Luồng mới:

1. Parse JWT, kiểm tra `type=REFRESH` và `exp` (như cũ).
2. `consumeRefreshToken(userId, jti)`: một lệnh `DEL auth:refresh:{userId}:{jti}`.
   - `DEL` trả về `true`: token hợp lệ và **đã bị thu hồi luôn**. Sau đó xoá `jti` khỏi `auth:user_tokens:{userId}`.
   - Ngược lại: 401 `AUTH_401_REFRESH_TOKEN`.
3. Load user, `isTokenValid`, kiểm tra `ACTIVE`, sinh cặp token mới, lưu `jti` mới.

Kết quả với kịch bản tái hiện của FE (3 refresh đồng thời cùng một RT): **đúng 1 request nhận 200, 2 request nhận 401 `AUTH_401_REFRESH_TOKEN`**.

Không làm grace window (FE đã xác nhận không cần).

Test: `AuthServiceTest.refreshToken_ConcurrentSameToken_OnlyOneSucceeds`: 3 thread cùng một RT, đúng 1 thành công, 2 nhận `INVALID_REFRESH_TOKEN`, chỉ 1 refresh token mới được lưu.

## BE-8 ✅ Fail-closed khi Redis lỗi

- Cờ mới `auth.refresh.redis-fail-open`, mặc định `false` (env `AUTH_REFRESH_REDIS_FAIL_OPEN`).
  - `false`: Redis lỗi khi kiểm tra whitelist thì trả **401 `AUTH_401_REFRESH_TOKEN`**, log mức `error` kèm `userId`, `jti`.
  - `true`: chỉ đặt trong `application-local.yaml`, để dev local không chạy Redis vẫn refresh được.
- `/logout` lỗi Redis khi thu hồi: vẫn trả 200, nhưng log mức `error` kèm `userId`, `jti` để xử lý thủ công.

BE chọn 401 thay vì 503, vì FE đang coi 401 khi refresh là "đăng xuất". Như vậy người dùng sẽ đăng nhập lại thay vì bị kẹt ở trạng thái nửa đăng nhập.

Test: `refreshToken_ShouldReject_WhenRedisDown_AndFailOpenDisabled`, `refreshToken_ShouldSucceed_WhenRedisDown_AndFailOpenEnabled`.

## BE-9 🟡 Access token sau logout (chờ chốt)

BE đề xuất **phương án 1: chấp nhận**. Logout chỉ thu hồi refresh token, access token tự hết hạn trong ≤ 1 giờ. Đã ghi rõ trong `docs/api/api-document.md` (mục "Refresh Token Rotation").

Lý do không làm denylist ngay: phải thêm claim `jti` vào access token, và mỗi request có xác thực phải tra Redis thêm một lần. Nếu sau này cần thu hồi tức thì (vd khoá tài khoản), BE sẽ làm denylist và báo lại. FE không cần đổi gì.

## Câu hỏi thêm: claim `storeStatus`

BE **không** thêm `storeStatus` vào access token. Trạng thái shop có thể đổi (admin duyệt) trong khi access token vẫn còn hạn tới 1 giờ, nên claim này sẽ bị cũ. FE nên đọc trạng thái shop từ API store của seller rồi điều hướng `/seller/pending-review` dựa trên kết quả đó.

## Tài liệu đã cập nhật (BE repo)

- `docs/api/api-document.md`: mục "Refresh Token Rotation" và bảng lỗi `/refresh-token`. Bảng lỗi cũ ghi sai rằng user không `ACTIVE` nhận 401; thực tế (cả trước và sau lần sửa này) BE trả **403 `AUTH_403_USER_DISABLED`**. Refresh token đó cũng đã bị thu hồi. FE nên xử lý 403 khi refresh giống 401: xoá token và chuyển `/login`.
- `.cursor/rules/43-endpoints-auth-user-store.mdc`: sửa bảng endpoint Auth cho khớp code (`/refresh-token`, `/logout` công khai, `/google/url`, `/google`).

## Đề nghị FE kiểm lại sau khi BE deploy

1. Chạy lại script race 3 request ở mục BE-7: kỳ vọng 1×200, 2×401.
2. Kiểm tra luồng tuần tự, logout và refresh sau logout: không đổi so với trước.
