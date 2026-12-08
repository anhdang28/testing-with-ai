---
name: pr-review-qa
description: Conducts QA-perspective pull request reviews using git diff edge-case scouting, two-pass Critical vs Informational classification, AI-generated code risk hunting, phantom/false-green test detection, and blast-radius regression scoping. Use when reviewing developer PRs before merge or evaluating regression risk of incoming code changes.
---

# PR Review (QA Perspective) — Edge-Case Scouting & Phantom Test Hunting

Skill này giúp QA review Pull Request theo góc nhìn **rủi ro nghiệp vụ, biên dữ liệu và chất lượng kiểm thử**, bổ sung cho code review kiến trúc của Dev — đặc biệt hiệu quả để bắt các lỗi ẩn trong code do AI sinh ra.

## Review Workflow

```mermaid
flowchart TD
    D["Step 1: Edge-Case Scouting (git diff)"] --> P1["Step 2A: Pass 1 — Critical / Blocking"]
    P1 --> P2["Step 2B: Pass 2 — Informational / Improvement"]
    P2 --> PT["Phantom / False-Green Test Audit"]
    PT --> BR["Blast Radius & Regression Scope"]
```

## Step 1 — Edge-Case Scouting (`git diff`)

Trước khi đọc chi tiết từng dòng, quét nhanh phạm vi thay đổi:
```bash
git diff --stat origin/main...HEAD
git diff origin/main...HEAD -- <changed-files>
```
Tập trung rà soát 6 vùng rủi ro cao:
1. **Boundary & Math:** Toán tử `<` vs `<=`, chia cho `0`, làm tròn tiền tệ, xử lý `null`/`undefined`/mảng rỗng `[]`.
2. **AuthN / AuthZ & Scope:** Endpoint mới có middleware kiểm tra quyền và kiểm tra chủ sở hữu (`user_id` / `tenant_id`) chưa?
3. **Concurrency & State:** Có race condition khi 2 request cùng sửa 1 bản ghi không? Có kiểm tra state trước khi chuyển trạng thái không?
4. **Error Handling:** Có khối `try/catch` nuốt lỗi im lặng (`catch (e) { return null; }`) hoặc trả `200 OK` khi thao tác thất bại không?
5. **DB & Migrations:** Thay đổi schema có tương thích ngược với code cũ khi rolling deploy không? Có query N+1 hay thiếu index không?
6. **External Calls & Retries:** Gọi API ngoài có timeout, retry an toàn (idempotent), và fallback rõ ràng chưa?

## Step 2 — Two-Pass Review Classification

Phân tách rạch ròi mọi nhận xét thành 2 mức để Dev biết chính xác điều gì **phải sửa trước khi merge**:

| Pass | Mức độ | Tiêu chí phân loại | Yêu cầu trước khi Merge |
| :--- | :--- | :--- | :--- |
| **Pass 1** | **`Critical / Blocking`** | Sai logic nghiệp vụ/tiền tệ, lỗ hổng AuthZ/IDOR, mất/hỏng dữ liệu, breaking contract, thiếu negative test cho luồng `P1`, hoặc test "xanh giả" che lỗi thật. | **Bắt buộc sửa & re-verify** mới cho merge. |
| **Pass 2** | **`Informational / Improvement`** | Thiếu log quan sát (`request_id`), đặt tên test khó hiểu, dọn trùng lặp test helper, gợi ý mở rộng edge case `P3`. | Không chặn merge; có thể ghi nhận làm follow-up. |

## Step 3 — Hunting AI-Generated Code Risks & "Phantom / False-Green Tests"

> [!WARNING]
> Code và unit test do AI sinh ra thường **trông rất gọn gàng và pass 100%**, nhưng lại chứa những "bài test bóng ma" (phantom tests) — tức là test vẫn **xanh** ngay cả khi tính năng thật bị hỏng hoàn toàn!

Kiểm tra 6 dấu hiệu **Phantom / False-Green Test**:
1. **Over-mocking the System Under Test:** Mock luôn cả service/hàm đang cần test, thực chất chỉ đang assert giá trị mock tự trả về.
2. **Weak / Meaningless Assertions:** Chỉ kiểm tra `expect(res).toBeDefined()`, `expect(res.status).toBeTruthy()`, hoặc không assert body/DB state.
3. **Tautological Assertions:** Dùng chính công thức lỗi trong production code để tính expected value trong test (hoặc `expect(result).toEqual(result)`).
4. **Swallowed Failures:** Quên `await` trên async assertion, hoặc đặt `expect(...)` trong `catch` block mà không có `expect.assertions(1)` nên khi hàm **không ném lỗi**, test vẫn Pass!
5. **Happy-Path Echo Chamber:** Có 8 test case nhưng tất cả đều kiểm tra nhánh thành công, không có case biên (`0`, âm, unauthorized, duplicate).
6. **AI Code Hallucinations:** Tự bịa config flag/header không tồn tại trong codebase, bắt nhầm HTTP status code, hoặc quên ràng buộc đa ngôn ngữ/múi giờ.

**Phép thử nhanh (Mental Mutation Check):** Tự hỏi: *"Nếu tôi đổi `>=` thành `>`, hoặc xóa dòng trừ tồn kho trong PR này, test đi kèm trong PR có ĐỎ không?"* — Nếu câu trả lời là **KHÔNG**, đó là Phantom Test (`Critical / Blocking`).

## Step 4 — Blast Radius & Regression Scope

Đánh giá mức lan tỏa của PR để đề xuất chạy đúng bộ test (không bỏ sót rủi ro, không lãng phí CI):

| Phạm vi ảnh hưởng | Phân tích từ PR | Bộ Regression đề xuất |
| :--- | :--- | :--- |
| **Direct Impact** | Endpoint/Component bị sửa trực tiếp (ví dụ `POST /checkout/apply-voucher`). | Full unit + API contract + E2E mới cho tính năng này. |
| **Indirect / Downstream** | Module dùng chung (ví dụ `pricing-utils`, bảng `orders`, webhook hóa đơn). | Targeted API + SQL reconciliation cho luồng thanh toán & xuất hóa đơn. |
| **Shared Infra / Schema** | Auth middleware, DB migration, thư viện core. | Full smoke + critical `P1` regression suite trên staging. |

## PR Review Output Contract

Trình bày nhận xét PR gọn gàng theo mẫu:
1. **QA Verdict:** `APPROVE` | `APPROVE WITH COMMENTS` | `REQUEST CHANGES (BLOCKING)`
2. **Pass 1 — Critical / Blocking Findings:** `[File:Line] -> Risk -> Concrete Failure Scenario -> Suggested Fix`
3. **Pass 2 — Informational Findings:** Danh sách ngắn gọn gợi ý cải thiện.
4. **Test Quality Audit:** Đánh giá độ thật của test trong PR (có Phantom Test hay thiếu negative/boundary case không).
5. **Recommended Regression Scope:** Chính xác các suite cần chạy trước khi release.
