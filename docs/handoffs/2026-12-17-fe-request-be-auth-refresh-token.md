# FE → BE: Refresh token — xoay vòng không nguyên tử, fail-open khi Redis lỗi

> Ngày: 2026-12-17 · Người gửi: FE (`flash-sale-b2c-fe`, nhánh `fix/auth-flow`)
> Phát hiện khi kiểm thử luồng auth (đăng nhập / refresh / đăng xuất) với BE local (`http://localhost:8080`, nhánh `dev`, Redis đang chạy).
> Liên quan: `AuthController` (`/api/v1/auth/refresh-token`, `/logout`), `AuthServiceImpl`, `application.yaml` (`jwt.expiration-ms` 1h, `jwt.refresh-expiration-ms` 7 ngày).

## Tóm tắt

| # | Yêu cầu | Mức | FE cần làm sau khi BE sửa |
|---|---|---|---|
| BE-7 | Xoay vòng refresh token phải **nguyên tử**: một refresh token chỉ đổi được **đúng 1 lần** | 🔴 | Không đổi code. FE đã lưu refresh token mới sau mỗi lần refresh |
| BE-8 | Không **fail-open** khi Redis lỗi lúc kiểm tra whitelist refresh token (ít nhất ở môi trường không phải local) | 🟠 | Không đổi code. FE xử lý 401/5xx như hiện tại |
| BE-9 | (Cần quyết định) Access token vẫn dùng được tới 1 giờ sau logout | 🟡 | Không đổi code |

Phần FE đã kiểm và **đạt**: xoay vòng tuần tự (token cũ bị từ chối sau khi đã refresh), `/logout` thu hồi refresh token, refresh token không dùng làm Bearer được, `/auth/**` là `permitAll` nên token hỏng không chặn logout.

---

## BE-7 🔴 Xoay vòng refresh token không nguyên tử

### Hiện trạng

`AuthServiceImpl.refreshToken()` (khoảng dòng 188–256) làm theo thứ tự:

1. `stringRedisTemplate.hasKey("auth:refresh:{userId}:{jti}")` (khoảng dòng 214–220)
2. Kiểm tra user, `isTokenValid`
3. `revokeRefreshToken(userId, jti)` (khoảng dòng 240), tức `delete(key)`
4. Sinh access token và refresh token mới, rồi `saveRefreshTokenInRedis` (khoảng dòng 244–246)

Bước 1 (kiểm tra) và bước 3 (xoá) là **hai lệnh Redis riêng**. Nhiều request đồng thời cùng một refresh token đều qua được bước 1 trước khi request nào kịp xoá.

### Tái hiện (đã chạy, kết quả thật)

```bash
B=http://localhost:8080/api/v1/auth
# 1. login lấy RT (dùng tài khoản test bất kỳ)
RT=$(curl -s -X POST $B/login -H "Content-Type: application/json" \
  -d '{"usernameOrEmail":"<email test>","password":"<mật khẩu test>"}' \
  | python -c "import sys,json;print(json.load(sys.stdin)['data']['refreshToken'])")

# 2. bắn 3 refresh đồng thời với CÙNG một RT
for i in 1 2 3; do
  curl -s -o /dev/null -w "race$i: %{http_code}\n" -X POST $B/refresh-token \
    -H "Content-Type: application/json" -d "{\"refreshToken\":\"$RT\"}" &
done; wait
```

Kết quả thực tế:

```
race2: 200
race3: 200
race1: 200
```

**Kỳ vọng:** đúng 1 request nhận 200, các request còn lại nhận 401 `AUTH_401_REFRESH_TOKEN`.

So sánh: gọi **tuần tự** thì hoạt động đúng (dùng lại token cũ → 401).

### Tác động

- Một refresh token bị lộ có thể bị dùng song song để "nhân bản" thành nhiều chuỗi phiên hợp lệ. Mỗi chuỗi tự xoay vòng tiếp và sống tới 7 ngày. Cơ chế rotation mất tác dụng phát hiện token bị đánh cắp.
- Whitelist `auth:user_tokens:{userId}` phình thêm jti rác.

### Đề xuất sửa

Gộp "kiểm tra + thu hồi" thành **một lệnh Redis nguyên tử** và chỉ cấp token mới khi lệnh đó xác nhận đã xoá:

```java
// Thay cho hasKey(...) + revokeRefreshToken(...) ở trên.
// DEL là nguyên tử: chỉ 1 request nhận được true.
Boolean deleted = stringRedisTemplate.delete(redisKey);
if (!Boolean.TRUE.equals(deleted)) {
    throw new BusinessException(AuthErrorCode.INVALID_REFRESH_TOKEN);
}
stringRedisTemplate.opsForSet().remove(REDIS_USER_TOKENS_PREFIX + userId, jti);
// ... sau đó mới sinh cặp token mới + saveRefreshTokenInRedis(userId, newJti)
```

Có thể dùng `GETDEL` hoặc một Lua script, miễn là nguyên tử. Nên chuyển bước xoá lên **trước** các bước tốn thời gian (load user, sinh JWT) để thu hẹp cửa sổ race.

Tuỳ chọn (không bắt buộc): nếu BE muốn hỗ trợ nhiều tab refresh gần như cùng lúc, có thể thêm grace window ngắn (vd 10–30 giây) trả lại **cùng** cặp token mới cho jti vừa xoay. FE **không phụ thuộc** vào việc này vì các tab dùng chung `localStorage`.

### Test đề nghị (BE)

- Unit/integration: 2–3 thread gọi `refreshToken()` với cùng một refresh token → đúng 1 thành công, các thread còn lại ném `INVALID_REFRESH_TOKEN`.

---

## BE-8 🟠 Fail-open khi Redis lỗi

### Hiện trạng

`AuthServiceImpl.refreshToken()` (khoảng dòng 215–224):

```java
try {
    Boolean exists = stringRedisTemplate.hasKey(redisKey);
    if (Boolean.FALSE.equals(exists)) { throw ... INVALID_REFRESH_TOKEN; }
} catch (BusinessException ex) {
    throw ex;
} catch (Exception ex) {
    log.warn("Không thể kiểm tra Redis Whitelist (Redis có thể đang tắt ở local dev): {}", ex.getMessage());
    // → tiếp tục cấp token mới
}
```

`saveRefreshTokenInRedis` và `revokeRefreshToken` (khoảng dòng 284–310) cũng chỉ `log.warn` rồi bỏ qua lỗi.

### Tác động

Khi Redis gián đoạn (timeout, restart, mất kết nối):

- Refresh token **đã logout hoặc đã bị xoay** vẫn refresh thành công.
- `/logout` trả 200 nhưng thực tế không thu hồi gì.

### Đề xuất

- Môi trường non-local: khi không kiểm tra được whitelist thì **từ chối** (401 `AUTH_401_REFRESH_TOKEN`, hoặc 503 nếu muốn phân biệt). Có thể giữ fail-open cho profile `local`/`dev` bằng một cờ cấu hình, vd `auth.refresh.redis-fail-open=true` chỉ trong `application-local.yaml`.
- Nếu `revokeRefreshToken` lỗi trong `/logout`: tối thiểu log ở mức `error` kèm `userId` và `jti` để có thể xử lý thủ công.

FE đã xử lý: refresh trả 401 thì FE xoá token phía client (đang sửa thêm phần reset UI và chuyển `/login`). Refresh trả 5xx thì FE cũng coi là refresh thất bại.

---

## BE-9 🟡 (Cần quyết định) Access token còn hiệu lực sau logout

### Hiện trạng

Đã kiểm: sau `POST /auth/logout` (200), gọi `GET /api/v1/users/me` bằng access token cũ vẫn trả **200**. Lý do là JWT stateless, hạn 1 giờ, và `JwtAuthenticationFilter` không kiểm tra danh sách thu hồi.

### Lựa chọn

1. **Chấp nhận** (phổ biến với JWT ngắn hạn): ghi rõ trong tài liệu API rằng logout chỉ thu hồi refresh token; access token tự hết hạn trong ≤ 1 giờ.
2. **Denylist**: lúc logout, ghi `jti` của access token vào Redis với TTL bằng thời gian còn lại; filter kiểm tra denylist. Việc này cần thêm claim `jti` vào access token, vì hiện chỉ refresh token có `jti`.

FE không cần đổi gì với cả 2 lựa chọn: khi logout, FE đã xoá access token khỏi `localStorage` và cookie.

---

## Câu hỏi thêm (không chặn)

- FE proxy (`src/proxy.ts`) có logic chuyển seller có shop `PENDING` sang `/seller/pending-review` dựa trên claim `storeStatus` trong JWT. Access token hiện **không có** claim này (chỉ có `type`, `authorities`, `sub`, `iat`, `exp`), nên nhánh đó không bao giờ chạy. BE có định thêm `storeStatus` vào access token không? Nếu không, FE sẽ chuyển sang đọc từ API store.

## Liên hệ / bằng chứng

- FE có test và nhật ký Network cho luồng refresh, gửi khi BE cần.
- Báo cáo kiểm thử đầy đủ phía FE ở nhánh `fix/auth-flow` (local).
