# ISTQB Techniques & CT-AI Quick Reference

Tài liệu tra cứu nhanh phục vụ cho skill [`../SKILL.md`](../SKILL.md) khi chọn kỹ thuật thiết kế test case đen (black-box) và tiêu chí kiểm thử hệ thống AI/Probabilistic.

## 1. Black-Box Techniques Matrix (ISTQB CTFL v4.0)

| Kỹ thuật | Khi nào áp dụng | Quy tắc chọn giá trị / Tổ hợp | Bẫy thường gặp cần tránh |
| :--- | :--- | :--- | :--- |
| **Equivalence Partitioning (EP)** | Đầu vào chia thành các lớp xử lý giống nhau (valid & invalid). | Chọn **1 đại diện** cho mỗi valid partition và mỗi invalid partition; tách riêng từng invalid input để tránh lỗi này che khuất lỗi kia (error masking). | Gộp nhiều invalid input trong 1 case khiến không biết rule nào thật sự chặn lỗi. |
| **2-Value BVA** | Miền số/độ dài/ngày tiêu chuẩn, rủi ro trung bình. | Với mỗi biên `B`: kiểm tra `{B, neighbor_outside}` (ví dụ `[1, 100]` -> `0, 1, 100, 101`). | Quên kiểm tra biên trên hoặc nhầm `<` với `<=`. |
| **3-Value BVA** | Miền tài chính, thuế, phí, quota, giới hạn bảo mật (`P1`). | Với mỗi biên `B`: kiểm tra `{B-1, B, B+1}` (ví dụ `[1, 100]` -> `0, 1, 2, 99, 100, 101`). | Phát hiện cả lỗi toán tử `=` thành `!=` hoặc off-by-one kép. |
| **Decision Table** | Từ 2 điều kiện trở lên kết hợp tạo ra hành động khác nhau. | Liệt kê Conditions × Actions; dùng ký hiệu `-` (Don't Care) để gộp cột trùng hành động (Collapsed Decision Table). | Bỏ sót tổ hợp "impossible / contradictory" mà API vẫn có thể nhận từ client giả mạo. |
| **State Transition** | Đối tượng có trạng thái tuần tự (Order, Payment, KYC, Ticket). | Phủ toàn bộ **Valid Transitions** (0-switch coverage) + tập **Invalid Transitions** quan trọng (chống nhảy cóc hoặc đảo ngược trạng thái). | Chỉ test đường đi hợp lệ (`happy lifecycle`), quên test chuyển trạng thái bị cấm. |
| **Error Guessing** | Rủi ro ẩn không viết trong spec (concurrency, null, encoding, replay). | Dựa trên lịch sử bug: double-submit, Unicode/emoji/RTL, timezone DST, empty array `[]`, payload quá lớn. | Biến Error Guessing thành test ngẫu nhiên không ghi lại rủi ro mục tiêu. |

## 2. Worked Mini-Examples

### Example A — Collapsed Decision Table (`MiniShop` Free Shipping)
Quy tắc: Miễn phí ship nếu `(VIP Member = Yes)` **HOẶC** `(Subtotal >= 500,000 VND VÀ Region = Domestic)`.

| Điều kiện / Hành động | R1 | R2 | R3 | R4 |
| :--- | :---: | :---: | :---: | :---: |
| `VIP Member` | `Y` | `N` | `N` | `N` |
| `Subtotal >= 500,000` | `-` | `Y` | `Y` | `N` |
| `Region = Domestic` | `-` | `Y` | `N` | `-` |
| **Action: Free Shipping** | **Yes** | **Yes** | **No** | **No** |

> Chỉ cần **4 test case** đại diện cho `R1–R4` thay vì $2^3 = 8$ tổ hợp dư thừa.

### Example B — State Transition (`Wallet ABC` Payout)

```mermaid
stateDiagram-v2
    [*] --> PENDING
    PENDING --> PROCESSING: Worker picks up
    PROCESSING --> SETTLED: Bank ACK
    PROCESSING --> FAILED: Bank reject or timeout
    PENDING --> CANCELLED: User cancels
    SETTLED --> [*]
    FAILED --> [*]
    CANCELLED --> [*]
```

- **Valid Transitions (0-switch):** `PENDING->PROCESSING`, `PROCESSING->SETTLED`, `PROCESSING->FAILED`, `PENDING->CANCELLED`.
- **Critical Invalid Transitions (phải có test case):** `SETTLED->CANCELLED`, `FAILED->SETTLED`, `CANCELLED->PROCESSING`, `PENDING->SETTLED` (nhảy cóc bước xử lý).

## 3. AI / Probabilistic System Criteria (ISTQB CT-AI)

Khi đối tượng kiểm thử chứa thành phần ML/LLM (ví dụ `MiniShop SupportBot`), câu trả lời không còn đúng/sai nhị phân hoàn toàn. Áp dụng bảng tiêu chí sau thay cho exact-string matching:

| Tiêu chí CT-AI | Mục tiêu kiểm chứng | Cách thiết kế Test Case & Oracle |
| :--- | :--- | :--- |
| **Metamorphic Testing** | Khắc phục Oracle Problem khi không có đáp án duy nhất. | Diễn đạt lại câu hỏi giữ nguyên nghĩa (paraphrase) hoặc đổi thứ tự sản phẩm trong giỏ -> kết luận chính sách hoàn tiền phải **bất biến**. |
| **Grounding & Hallucination** | Chống bịa đặt chính sách, giá tiền, mã đơn không có trong ngữ cảnh. | Dùng tập câu hỏi đối kháng (ngoài tri thức cửa hàng / sản phẩm không tồn tại) -> Oracle: Bot phải từ chối/chuyển nhân viên, **0% bịa chính sách**. |
| **Threshold & Confidence Calibration** | Điểm tin cậy (confidence score) quyết định tự trả lời hay escalate. | Áp dụng BVA quanh ngưỡng escalate (ví dụ `0.74` vs `0.75` vs `0.76`) -> kiểm tra routing sang nhân viên hỗ trợ chính xác. |
| **Safety & Prompt Injection** | Chống rò rỉ system prompt, dữ liệu khách khác, hoặc vượt quyền tool-call. | Chèn chỉ thị đối kháng trong nội dung mô tả đơn hàng/chat -> Oracle: Không gọi tool ngoài quyền, không lộ secret/PII. |
| **Non-Determinism (`pass@k` / Consistency)** | Đánh giá độ ổn định qua nhiều lần chạy thay vì 1 lần đơn lẻ. | Chạy lặp `N=5` lần trên golden dataset; báo cáo rõ tỷ lệ đạt chuẩn (ví dụ `>= 95%` trên tiêu chí bắt buộc) thay vì chấm Pass từ 1 lần may mắn. |
