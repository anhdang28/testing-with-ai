# API Risk Checklist by Endpoint Archetype

Tài liệu tham khảo cho skill [`../SKILL.md`](../SKILL.md). Chọn đúng archetype của endpoint đang kiểm thử để không bỏ sót rủi ro đặc thù.

## 1. `GET` List / Search / Filter / Pagination

| Rủi ro | Test Vector cụ thể | Independent Oracle mong đợi |
| :--- | :--- | :--- |
| **Pagination Boundary** | `page=0`, `page=-1`, `limit=0`, `limit=10000` (DoS), vượt trang cuối | Chặn hoặc clamp `limit` theo max hợp lệ; không trả `500`, không gây full-table scan. |
| **Deterministic Ordering** | Dữ liệu trùng timestamp khi phân trang (`page=1` vs `page=2`) | Có tie-breaker sort theo `id`; không bị lặp hoặc rớt item giữa 2 trang. |
| **Data Leakage / Multi-tenant** | User A gửi filter `merchant_id=<User B>` hoặc tìm kiếm keyword của User B | Chỉ trả bản ghi thuộc scope quyền của User A; tổng `total_count` khớp dữ liệu được phép xem. |
| **Special Chars in Search** | `%`, `_`, `'`, `"`, `\`, emoji, chuỗi cực dài (`>1000` ký tự) | Escaped an toàn; không trả toàn bộ bảng do wildcard SQL `LIKE '%%'`. |
| **Empty & Soft-Deleted State** | Filter không khớp kết quả nào; bản ghi đã bị soft-delete | Trả `200 OK` với `items: []`, `total: 0`; không lộ bản ghi `deleted_at IS NOT NULL`. |

## 2. `POST` / `PUT` / `PATCH` State-Mutating Command (Checkout, Transfer, Order)

| Rủi ro | Test Vector cụ thể | Independent Oracle mong đợi |
| :--- | :--- | :--- |
| **Idempotency Replay** | Gửi 2 lần cùng `Idempotency-Key` với cùng payload; sau đó gửi cùng key với payload khác | Cùng payload -> trả lại kết quả ban đầu, không tạo bản ghi thứ 2. Khác payload -> trả `409/422` (`IDEMPOTENCY_CONFLICT`). |
| **Concurrency / Double-Spend** | Bắn đồng thời 2–5 request rút tiền / dùng voucher `usage_limit=1` trên `Wallet ABC` / `MiniShop` | Đúng 1 request thành công; tổng tiền trừ / `used_count` trong DB khớp tuyệt đối, không âm. |
| **Mass Assignment** | Gửi thêm các trường cấm trong JSON body (`status: "PAID"`, `discount: 999999`, `is_admin: true`) | Server bỏ qua hoặc từ chối (`400/422`); giá trị trong DB chỉ tính từ logic server-side. |
| **Partial Failure Atomicity** | Giả lập lỗi bước sau (ví dụ trừ kho thành công nhưng tạo hóa đơn lỗi) | Rollback toàn bộ transaction; không để lại bản ghi mồ côi trong DB. |
| **Invalid State Transition** | Gửi `PATCH /orders/{id}/cancel` khi đơn đã `SHIPPED` hoặc `REFUNDED` | Trả `409 Conflict`; lịch sử trạng thái và tồn kho không bị thay đổi. |

## 3. Webhook Receiver (Payment Gateway / Third-Party Callback)

| Rủi ro | Test Vector cụ thể | Independent Oracle mong đợi |
| :--- | :--- | :--- |
| **HMAC Signature Tampering** | Sửa 1 byte trong payload (ví dụ đổi `amount`), giữ nguyên header chữ ký; hoặc thiếu header chữ ký | Từ chối ngay với `401/403`; không xử lý business logic, không đổi trạng thái đơn. |
| **Replay Attack** | Gửi lại nguyên văn một webhook hợp lệ đã xử lý thành công (trùng `event_id`) hoặc `timestamp` quá hạn (ví dụ `> 5 phút`) | Trả `200 OK` (idempotent ACK) nhưng **không** cộng tiền/đổi trạng thái lần 2; nếu timestamp quá hạn -> từ chối `401/400`. |
| **Out-of-Order Delivery** | Webhook `PAYMENT_SETTLED` đến **trước**, sau đó webhook `PAYMENT_PENDING` (cũ hơn) mới đến | Hệ thống giữ nguyên trạng thái cuối `SETTLED`; không bị tụt ngược trạng thái về `PENDING`. |
| **Unknown / Extra Event Type** | Gửi `event_type: "payment.experimental_v2"` chưa hỗ trợ | Trả `200/202` an toàn và log sự kiện; không trả `500` gây bão retry từ đối tác. |
| **Timeout & Async ACK** | Endpoint xử lý nặng khi nhận webhook | ACK nhanh trong SLA đối tác và đẩy xử lý nặng vào queue có cơ chế retry idempotent. |

## 4. File Upload / Download & Async Job Endpoint

| Rủi ro | Test Vector cụ thể | Independent Oracle mong đợi |
| :--- | :--- | :--- |
| **MIME & Magic-Byte Spoofing** | Đổi đuôi file `.exe`/`.svg`/`.html` chứa script thành `.jpg` rồi upload | Server kiểm tra magic bytes (không chỉ tin phần mở rộng / `Content-Type`), từ chối với `415/422`. |
| **File Size & Empty File** | File `0 byte`, file đúng ngưỡng `max_size`, file `max_size + 1 byte` | `0 byte` và `max_size + 1` bị từ chối với `400/413`; không tạo file rác trên object storage. |
| **Path Traversal** | Tên file chứa `../../etc/passwd` hoặc ký tự null-byte | Server sinh tên file mới (UUID) khi lưu trữ; không dùng tên gốc làm đường dẫn hệ thống. |
| **Async Job Polling & AuthZ** | User B gọi `GET /jobs/{job_id}` của User A; poll khi job `FAILED` hoặc hết hạn | Trả `403/404` với User B; trạng thái `FAILED` trả mã lỗi rõ ràng, không treo vô hạn ở `PROCESSING`. |
