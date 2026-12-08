# Living Project Knowledge Base (`KNOWLEDGE.md`)

> [!IMPORTANT]
> **Tri thức dự án luôn có hạn sử dụng (Expiry-Tracked Knowledge)**. Hệ thống thay đổi từng tuần — một sự thật đúng 3 tháng trước có thể đã trở thành bẫy gây bug hôm nay. Mọi mục trong file này **bắt buộc** phải có `Source`, `Re-verify Method`, và `Expiry`.

---

## 1. Quy tắc quản trị `KNOWLEDGE.md`

- **Phân biệt rõ với `RULES.md`**:
  - `KNOWLEDGE.md` lưu **sự thật về hành vi hệ thống** (ví dụ: timeout hiện tại là 30s, staging giới hạn 60 req/phút, voucher không cộng dồn với flash sale) — những thứ **có thể thay đổi** theo thời gian nên bắt buộc có ngày hết hạn (`Expiry`).
  - `RULES.md` lưu **nguyên tắc làm việc dài hạn** (ví dụ: không xóa dữ liệu trước khi verify, bắt buộc snapshot shared config) — có hiệu lực vĩnh viễn cho tới khi team chủ động sửa đổi.
- **Vòng đời trạng thái (`Status`)**:
  - `ACTIVE`: Còn hạn (`Today <= Expiry`) và đã được xác minh từ nguồn thực tế. Agent được phép sử dụng làm ngữ cảnh.
  - `EXPIRED`: Quá ngày `Expiry`. Agent **KHÔNG được tin cậy mặc định** — phải chạy `Re-verify Method` để xác nhận lại hoặc đánh dấu `INFERRED` / `OPEN QUESTION`.
  - `SUPERSEDED`: Đã bị thay thế bởi hành vi mới (giữ lại để truy vết lịch sử, ghi rõ mã thay thế).
- **Quyền ghi**: Chỉ cập nhật sau khi `qa-reporter` (`standard` tier) đề xuất ở Stage `04-debrief` và con người phê duyệt qua **Human Gate 3**.

---

## 2. Bảng Tri thức đã Xác minh (Verified Facts)

| ID | Module | Statement (Sự thật đã kiểm chứng) | Source | Verified Date | Re-verify Method | Expiry | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `K-001` | Checkout / Voucher | `MiniShop` chỉ cho phép áp tối đa **1 mã giảm giá toàn sàn + 1 mã miễn phí vận chuyển** trên mỗi đơn; không cộng dồn 2 mã giảm giá phần trăm. | `repo://minishop-backend/src/promo/validator.ts` + Ticket `MS-182` | `2026-03-15` | Đọc hàm `validateVoucherStack()` và chạy `npm run test:api -- promo` | `2026-06-15` | `ACTIVE` |
| `K-002` | API Gateway | Môi trường `staging` áp rate limit **60 requests / phút / IP** cho nhóm endpoint `/v1/checkout/*`; vượt ngưỡng trả `HTTP 429` kèm header `Retry-After`. | Thực nghiệm `MS-190` + `infra/gateway-staging.yaml` | `2026-03-20` | Kiểm tra `rateLimit.checkout` trong `infra/gateway-staging.yaml` | `2026-06-20` | `ACTIVE` |
| `K-003` | Payment Webhook | Payment gateway gửi webhook tối đa **3 lần** theo exponential backoff (5s, 30s, 120s); endpoint xử lý phải idempotent theo `transaction_id`. | `repo://minishop-backend/src/payment/webhook.ts` | `2026-02-10` | Kiểm tra `RETRY_DELAYS_MS` và test gửi trùng `transaction_id` | `2026-05-10` | `ACTIVE` |
| `K-004` | SupportBot | `MiniShop SupportBot` lấy chính sách đổi trả từ vector index cập nhật mỗi **6 giờ**; thay đổi tài liệu chính sách không có hiệu lực tức thời. | `repo://minishop-ai/pipelines/sync-kb.yaml` | `2026-01-12` | Kiểm tra cron schedule trong `sync-kb.yaml` | `2026-04-12` | `EXPIRED` |

> [!WARNING]
> Mục `K-004` đang ở trạng thái `EXPIRED`. Trước khi thiết kế test case cho `MiniShop SupportBot`, `qa-executor` bắt buộc phải thực hiện `Re-verify Method` (`sync-kb.yaml`) và đề xuất cập nhật ngày `Verified Date` + `Expiry` mới trong Stage `04-debrief`.

---

## 3. Mẫu đề xuất thêm tri thức mới (Do `qa-reporter` soạn ở Stage `04-debrief`)

```markdown
### Proposed Knowledge Entry
- **ID**: K-005
- **Module**: Flash Sale Inventory
- **Statement**: Khi hết tồn kho flash sale, đơn hàng đang ở bước chờ thanh toán vẫn giữ slot tối đa 10 phút trước khi job `release-expired-holds` hoàn tồn kho.
- **Source**: `repo://minishop-backend/src/inventory/hold.ts` (commit `a1b2c3d`) + bằng chứng thực thi `MS-204`
- **Verified Date**: 2026-04-05
- **Re-verify Method**: Đọc hằng số `HOLD_TTL_SECONDS` trong `hold.ts`
- **Expiry**: 2026-07-05 (90 ngày)
```
