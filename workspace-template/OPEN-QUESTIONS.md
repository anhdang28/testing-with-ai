# Open Questions & Ambiguity Tracker (`OPEN-QUESTIONS.md`)

> [!IMPORTANT]
> **Kỷ luật phân loại phạm vi kiểm thử (Test Scope Discipline)**: Không bao giờ biến một giả định chưa được xác nhận thành yêu cầu chính thức. Mọi điểm mơ hồ trong PRD/Spec hoặc mâu thuẫn giữa tài liệu và code phải được tách thành `OPEN QUESTION` và ghi nhận tại đây để trình trong **Batched Human Gate 1**.

---

## 1. Quy ước phân loại trong toàn bộ Pipeline

| Tag | Ý nghĩa | Agent được phép làm gì? |
| :--- | :--- | :--- |
| `CONFIRMED` | Có nguồn sự thật rõ ràng (Approved PRD, OpenAPI, Source Code đã xác nhận) | Đưa vào `Confirmed Scope (N)` & dùng làm tiêu chí Pass/Fail chính thức |
| `INFERRED` | Suy luận hợp lý từ quy ước hệ thống hoặc `KNOWLEDGE.md` còn hạn `ACTIVE` | Ghi chú rõ là giả định; trình duyệt tại Batched Human Gate 1 nếu rủi ro từ Medium trở lên |
| `OPEN QUESTION` | Thiếu thông tin, spec mâu thuẫn, hoặc chưa có quyết định nghiệp vụ | **Ghi vào bảng dưới đây**, kèm `Recommended Default`, `Risk if Wrong`, `Owner`, `Target Date`; không tự bịa Expected Result |

---

## 2. Danh sách Câu hỏi mở hiện hành (Active Open Questions)

| ID | Ticket | Question (Câu hỏi cần làm rõ) | Impact / Risk | Recommended Default (Nếu buộc phải chạy nháp) | Owner | Target Date | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `OQ-01` | `MS-204` | Khi khách hủy một phần đơn hàng (1 trong 2 sản phẩm) đã áp mã giảm giá cố định `50,000đ`, số tiền giảm giá được hoàn tỷ lệ (pro-rata) hay thu hồi toàn bộ? | **High** — Sai lệch hoàn tiền & đối soát kế toán | Chưa tự chốt; chặn ký duyệt nhánh partial refund cho tới khi PM xác nhận | `@pm-checkout` | `2026-04-08` | `OPEN` |
| `OQ-02` | `MS-204` | Nếu hết thời gian giữ chỗ flash sale (10 phút) đúng lúc khách đang ở màn hình nhập OTP ngân hàng, hệ thống có tự động hoàn tiền ngay hay chuyển trạng thái `MANUAL_REFUND`? | **High** — Trải nghiệm khách hàng & mất đồng bộ tồn kho | Ghi nhận như kịch bản race condition rủi ro cao | `@techlead-pay` | `2026-04-09` | `OPEN` |
| `OQ-03` | `MS-211` | `MiniShop SupportBot` có được phép hiển thị mã đơn hàng gần nhất khi người dùng chưa đăng nhập nhưng gõ email vào khung chat không? | **Critical (Security/PII)** — Lộ thông tin đơn hàng | Mặc định kỳ vọng **TỪ CHỐI** (yêu cầu đăng nhập mới tra cứu) | `@sec-lead` | `2026-04-10` | `OPEN` |

---

## 3. Quy trình Đóng Câu hỏi mở (Resolution Workflow)

1. Khi Owner trả lời (trên ticket/PRD/PR), kỹ sư QA cập nhật trạng thái thành `RESOLVED` kèm đường dẫn đến nguồn xác nhận.
2. Nếu câu trả lời làm thay đổi hành vi đã viết ở Stage `01-analyze-and-design` (`01-plan-and-cases.md`), đánh dấu tài liệu liên quan sang trạng thái `STALE` theo [ticket-stages-01-to-04.md](./ticket-stages-01-to-04.md) để `qa-executor` cập nhật lại `Confirmed Scope (N)` trước khi thực thi.
3. Nếu câu trả lời là quy luật vận hành dài hạn của sản phẩm, `qa-reporter` sẽ đề xuất đưa vào [KNOWLEDGE.md](./KNOWLEDGE.md) ở Stage `04-debrief`.
