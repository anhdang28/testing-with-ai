---
name: spec-refinement
description: Performs Shift-Left requirement analysis by decomposing tickets, PRDs, Figma specs, or API contracts into confirmed facts, inferred assumptions, open questions with recommended defaults and risk impact, and numbered testable statements. Use before test design or development kickoff when requirements are ambiguous, incomplete, or span multiple services.
---

# Spec Refinement — Shift-Left Requirement Analysis

Skill này giúp phát hiện lỗ hổng yêu cầu **trước khi viết code và trước khi thiết kế test case**, biến mô tả mơ hồ thành tập hợp các mệnh đề có thể kiểm chứng (`A1, A2, ...`) mà không bao giờ đánh tráo giả định thành sự thật.

## Core Rule: Zero Silent Assumptions

> [!IMPORTANT]
> Không bao giờ gộp nội dung suy luận của AI vào nhóm `CONFIRMED`. Mọi chi tiết không xuất hiện trực tiếp trong tài liệu gốc (ticket, PRD, OpenAPI, Figma, comment đã chốt) **bắt buộc** phải nằm ở mục `INFERRED` hoặc `OPEN QUESTIONS`.

## 4-Step Procedure

### Step 1 — Thu thập & Khoanh vùng Nguồn Sự Thật (Source Inventory)
Liệt kê toàn bộ đầu vào đã đọc (Ticket body, Acceptance Criteria, API schema, UI mockup, business rules hiện có) và ghi rõ phần nào **không có sẵn** để tránh giả định ngầm.

### Step 2 — Phân loại vào 3 Nhóm Cố Định (`A / B / C`)

| Nhóm | Ý nghĩa | Quy tắc trình bày |
| :--- | :--- | :--- |
| **`A. CONFIRMED (Ticket/Spec Says)`** | Điều được nêu tường minh trong tài liệu nguồn. | Dẫn nguồn ngắn gọn (ví dụ: `[AC #2]`, `[OpenAPI POST /orders]`). |
| **`B. INFERRED (Needs Confirm)`** | Điều suy luận hợp lý từ ngữ cảnh hệ thống nhưng chưa được ghi rõ. | Nêu rõ lý do suy luận và đánh dấu cần xác nhận ở Human Gate. |
| **`C. OPEN QUESTIONS`** | Điểm mơ hồ, mâu thuẫn, hoặc thiếu hành vi khi gặp ngoại lệ. | Bắt buộc kèm **`Recommended Default`** và **`Risk if Wrong`** cho mỗi câu hỏi. |

### Step 3 — Quét Các Điểm Mù Yêu Cầu Thường Gặp (Ambiguity Radar)
Kiểm tra nhanh 8 chiều dễ thiếu trong spec:
1. **Boundary & Precision**: Giá trị `0`, âm, tối đa, làm tròn tiền tệ (`FLOOR` vs `ROUND_HALF_UP`).
2. **State & Lifecycle**: Chuyển trạng thái hợp lệ/không hợp lệ, hành vi khi retry hoặc hủy giữa chừng.
3. **AuthN / AuthZ**: Vai trò nào được phép thao tác; có giới hạn theo chủ sở hữu tài nguyên (IDOR) không?
4. **Concurrency & Idempotency**: Gửi 2 request đồng thời (double-click, webhook gửi trùng) thì hệ thống phản ứng thế nào?
5. **Time & Timezone**: Hạn sử dụng voucher/giao dịch tính theo `UTC` hay múi giờ người dùng; biên `23:59:59` hay `00:00:00`?
6. **Error & Fallback**: Lỗi mạng, timeout dịch vụ ngoài, hoặc dữ liệu đầu vào sai sẽ trả HTTP code/message nào và có rollback không?
7. **Backward Compatibility**: Ảnh hưởng tới client cũ, dữ liệu lịch sử trong DB, hoặc báo cáo hiện tại?
8. **Observability & Audit**: Có cần audit log, thông báo email/push, hay sự kiện webhook đi kèm không?

### Step 4 — Sinh Numbered Testable Statements (`A1, A2, ...`)
Chuyển từng yêu cầu đã xác nhận (và các giả định trọng yếu được gắn cờ `[PENDING]`) thành mệnh đề kiểm chứng đơn trị:

**Cấu trúc chuẩn:**
`A<n>: [Actor/System] khi [Trigger/Condition] phải [Observable Outcome] được kiểm chứng bằng [Oracle].`

## Worked Example (`MiniShop` Voucher Checkout)

### A. CONFIRMED (Ticket/Spec Says)
- `[AC #1]` Khách hàng có thể áp dụng 1 mã giảm giá dạng phần trăm (`1%–50%`) cho đơn hàng trên `MiniShop`.
- `[AC #2]` Mã chỉ áp dụng cho đơn có subtotal `>= 200,000 VND`.
- `[API Spec]` Endpoint `POST /api/v1/checkout/apply-voucher` trả về `discount_amount` và `final_total`.

### B. INFERRED (Needs Confirm)
- **I1:** `subtotal` tính trước phí vận chuyển (không giảm giá lên phí ship). *(Cần xác nhận với PM).*
- **I2:** Nếu áp mã thứ 2 thì ghi đè mã thứ 1 thay vì báo lỗi. *(Cần xác nhận UX).*

### C. OPEN QUESTIONS (with Recommended Default & Risk if Wrong)

| ID | Open Question | Recommended Default | Risk if Wrong |
| :--- | :--- | :--- | :--- |
| **Q1** | Nếu số tiền giảm có phần lẻ thập phân (ví dụ `15%` của `200,005 VND`), làm tròn thế nào? | Làm tròn xuống hàng đơn vị (`Math.floor`) theo hướng bảo vệ doanh thu, hiển thị thống nhất trên UI & Invoice. | Lệch `1 VND` giữa FE và BE gây lỗi đối soát thanh toán ở cổng thanh toán. |
| **Q2** | Nếu 2 tab cùng checkout dùng 1 mã giới hạn `usage_limit = 1` tại cùng thời điểm thì xử lý ra sao? | Khóa atomic ở tầng DB (`UPDATE ... WHERE used_count < usage_limit`); request đến sau nhận `409 Conflict`. | Cho phép dùng vượt hạn mức voucher (thất thoát tài chính trực tiếp). |

### Numbered Testable Statements
- **A1:** Khách hàng áp dụng voucher `10%` hợp lệ cho đơn có `subtotal = 200,000 VND` -> hệ thống trả `200 OK`, `discount_amount = 20,000`, `final_total = 180,000` (Oracle: API response + order preview DB record).
- **A2:** Khách hàng áp dụng voucher cho đơn có `subtotal = 199,999 VND` -> hệ thống từ chối với `422 Unprocessable Entity` và mã lỗi `VOUCHER_MIN_ORDER_NOT_MET` (Oracle: API response; giỏ hàng giữ nguyên `discount_amount = 0`).
- **A3 `[PENDING Q2]`:** Hai request đồng thời dùng cùng voucher có `usage_limit = 1` -> đúng 1 request thành công (`200 OK`), request còn lại bị từ chối (`409 Conflict`) và `used_count = 1` (Oracle: API responses + read-only SQL trên bảng `vouchers`).

## Guardrails & Output Verification
- [ ] Mọi mục trong `A. CONFIRMED` đều có trích dẫn nguồn cụ thể.
- [ ] Mọi câu hỏi trong `C. OPEN QUESTIONS` đều có đủ cả `Recommended Default` và `Risk if Wrong`.
- [ ] Mọi statement `A1..An` đều có điều kiện rõ, kết quả quan sát được (không dùng từ mơ hồ như "hoạt động tốt", "nhanh", "đúng"), và chỉ rõ Oracle kiểm chứng.
- [ ] Các statement phụ thuộc vào câu hỏi chưa chốt đều được đánh dấu `[PENDING Q<n>]` để chặn việc chạy test dựa trên suy đoán.
