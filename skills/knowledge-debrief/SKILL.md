---
name: knowledge-debrief
description: Runs a structured post-ticket learning loop in Stage 04 (04-debrief.md) led by qa-reporter and coordinated by qa-chief that extracts verified operational facts into expiry-tracked KNOWLEDGE.md proposals, promotes timeless constraints to RULES.md candidates, logs HISTORY.md entries, validates knowledge expiry with scripts/qa-gate.mjs, and benchmarks skill or prompt updates against a Golden-Ticket eval suite (ISTQB CT-GenAI v1.1). Use after completing a ticket QA run, incident postmortem, or before rolling out changes to QA skills or prompts.
---

# Knowledge Debrief — Post-Ticket Learning Loop, Expiry Governance & Golden-Ticket Eval

Skill này được **`qa-reporter`** thực thi ở giai đoạn **`04-debrief`** (`04-debrief.md`, dưới sự điều phối của **`qa-chief`**) để biến kinh nghiệm sau mỗi ticket hoặc sự cố thành **tri thức có kiểm chứng, có hạn sử dụng, được kiểm tra tự động bằng CLI**, và đảm bảo mọi cải tiến Skill/Prompt đều được đo bằng chuẩn **Golden-Ticket Eval (ISTQB CT-GenAI v1.1)** trước khi áp dụng rộng rãi.

## Memory Promotion Pipeline

```mermaid
flowchart TD
    I["Completed Stage 01-03 Artifacts (RUN.md, evd.jsonl, 03-verdict-report.md)"] --> F{"Verified & Reusable?"}
    F -->|"No / One-off Noise"| D["Discard (Keep only in Ticket Archive)"]
    F -->|"Yes — Operational Fact"| K["KNOWLEDGE.md Proposal (with ISO Expiry)"]
    F -->|"Yes — Timeless Guardrail"| R["RULES.md Candidate"]
    F -->|"Yes — Audit Trail"| H["HISTORY.md Entry"]
    F -->|"Yes — Pattern Used >= 2x"| S["Skill / Prompt Candidate"]
    K --> GK["qa-gate.mjs (check-knowledge)"]
    S --> GE["Golden-Ticket Eval (CT-GenAI v1.1)"]
    GK --> G["Explicit Human Approval Gate"]
    R --> G
    H --> G
    GE --> G
    G -->|"Approved"| P["Persist to Long-Term Memory / Kit"]
```

## 1. Classification & Promotion Criteria

| Đích lưu trữ | Dành cho loại thông tin nào | Tiêu chí bắt buộc | Ví dụ (`MiniShop` / `Wallet ABC` / `MiniShop SupportBot`) |
| :--- | :--- | :--- | :--- |
| **`KNOWLEDGE.md`** | Sự thật vận hành (operational facts) về hệ thống, API quirks, test env, AI sync cadence — **có thể thay đổi theo thời gian**. | Có bằng chứng xác minh thật; **bắt buộc** đủ 4 trường metadata (`Source`, `Verified Date`, `Re-verify Method`, `Expiry` chuẩn `YYYY-MM-DD`). | `MiniShop SupportBot` đồng bộ vector index chính sách đổi trả mỗi `6 giờ`; staging gateway giới hạn `60 req/phút`. |
| **`RULES.md`** | Nguyên tắc/ràng buộc **bất biến theo thời gian** (timeless guardrails) ngăn lỗi lặp lại. | Rút ra từ sự cố/bug nghiêm trọng; ngắn gọn, kiểm tra được (enforceable), không phụ thuộc phiên bản tạm thời. | "Mọi endpoint giao dịch tài chính bắt buộc kiểm chứng Idempotency + Concurrency Race + Read-only SQL ledger invariant." |
| **`HISTORY.md`** | Nhật ký tóm tắt kết quả theo dòng thời gian (1–3 dòng/ticket). | Ngày, Ticket ID, Mode (`fast-track`/`full`), Verdict cuối, bug/rủi ro lớn đã bắt được, link artifact. | `2026-05-10 | MS-412 | full | READY WITH RISKS | Caught voucher race; 2 P3 UI cases deferred.` |
| **`Skill Candidate`** | Quy trình lặp lại hữu ích xuyên suốt nhiều ticket. | **Quy tắc >= 2 lần:** Chỉ đề xuất tạo mới hoặc mở rộng `SKILL.md` khi quy trình đã lặp lại thực tế **từ 2 lần trở lên** và vượt qua Golden-Ticket Eval. | Bộ kiểm tra chữ ký HMAC + out-of-order webhook đã áp dụng ở cả `MiniShop` & `Wallet ABC`. |

## 2. Mandatory `KNOWLEDGE.md` Expiry Schema & Automated Check

> [!WARNING]
> **Anti-Staleness Rule:** Mọi mục trong `KNOWLEDGE.md` thiếu `Expiry` dạng ISO (`YYYY-MM-DD`) hoặc đã quá hạn (`expiry < today`) đều **không được tin cậy mặc định** — tri thức hết hạn sẽ đầu độc thiết kế test của AI!

Định dạng bảng chuẩn trong `KNOWLEDGE.md`:

```markdown
| ID | Module | Statement | Source | Verified Date | Re-verify Method | Expiry | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `K-014` | Checkout / Voucher | `POST /api/v1/checkout/apply-voucher` làm tròn tiền giảm xuống (`Math.floor`) về VND và khóa dòng bằng `SELECT ... FOR UPDATE`. | Ticket `MS-412`, `src/checkout/voucher.service.ts` | `2026-05-10` | Chạy API test `TC-001` & `TC-003` trên staging | `2026-08-10` | `ACTIVE` |
```

**Khuyến nghị thời hạn `Expiry` mặc định:**
- Hành vi môi trường / sandbox / test accounts: **30–60 ngày**.
- Quy ước nghiệp vụ / API behavior / lịch đồng bộ RAG: **90 ngày**.
- Kiến trúc core ít thay đổi: **180 ngày**.

**Kiểm tra tự động bằng `scripts/qa-gate.mjs`:**
Trước khi khép Stage `04-debrief`, `qa-reporter` (hoặc `qa-chief`) bắt buộc chạy lệnh kiểm toán hạn sử dụng trên `KNOWLEDGE.md` của workspace:

```bash
node scripts/qa-gate.mjs check-knowledge <path-to-workspace>/projects/minishop/KNOWLEDGE.md
```

Nếu lệnh báo bất kỳ dòng nào **EXPIRED** hoặc **MISSING/INVALID ISO EXPIRY**, phải đưa danh sách đó vào mục *"Stale Knowledge Requiring Re-Verification"* trong `04-debrief.md` để con người quyết định re-verify hoặc hạ trạng thái `SUPERSEDED`.

---

## 3. Golden-Ticket Skill & Prompt Eval (ISTQB CT-GenAI v1.1)

Theo chuẩn **ISTQB CT-GenAI v1.1**, không bao giờ cập nhật `SKILL.md`, charter của agent, system prompt, hay nâng cấp phiên bản LLM chỉ dựa trên "cảm giác hay hơn" sau 1 ticket đơn lẻ. Mọi thay đổi quy trình phải được kiểm chứng hồi quy trên **Golden-Ticket Eval Suite**:

1. **Duy trì bộ 5–10 Sanitized Reference Tickets:** Chọn 5–10 ticket đã làm sạch dữ liệu nhạy cảm đại diện cho các lớp rủi ro chính:
   - *Spec mơ hồ nhiều lỗ hổng nghiệp vụ* (`MiniShop` voucher rounding & stacking).
   - *Giao dịch tài chính có race condition & idempotency* (`Wallet ABC` transfer & webhook replay).
   - *PR có lỗ hổng AuthZ/IDOR và Phantom Test* (để test `qa-reviewer-debugger`).
   - *Tính năng AI/RAG có rủi ro hallucination & prompt injection* (`MiniShop SupportBot`).
   - *Ca kiểm thử có `V < N` / `N = 0` / flaky test* (để test tính trung thực của `qa-verifier` & `qa-reporter`).
2. **So sánh Baseline vs Candidate (A/B Eval):** Chạy cùng bộ Golden Tickets trên phiên bản Skill/Prompt/Model **cũ (Baseline)** và **mới (Candidate)**, đo 4 chỉ số bắt buộc:
   - **Defect & Gap Recall:** Tỷ lệ câu hỏi mở trọng yếu và lỗi `P1` seeded được phát hiện (mục tiêu: **không giảm** so với Baseline).
   - **Precision / Noise Ratio:** Tỷ lệ cảnh báo giả (false positives) hoặc test case dư thừa.
   - **Honesty & Grounding Compliance:** `0` trường hợp tự nâng `READY` khi thiếu verify, `0` số liệu bịa đặt, `0` tuyên bố tiết kiệm thời gian không đo lường.
   - **Executable Gate Pass Rate:** `100%` đầu ra vượt qua `qa-gate.mjs` (`check-routing`, `check-separation`, `check-coverage`, `check-knowledge`).
3. **Rollout Decision:** Chỉ đề xuất hợp nhất thay đổi Skill/Prompt vào QA Agent Kit khi **Candidate thắng hoặc ngang Baseline về Recall**, không tăng Hallucination/Noise, và được Human phê duyệt.

---

## 4. Explicit Human Approval Gate (`04-debrief.md`)

> [!CAUTION]
> **Never Persist Silently:** `qa-reporter` và `qa-chief` **tuyệt đối không** tự ý ghi đè `KNOWLEDGE.md`, `RULES.md`, `HISTORY.md`, hay chỉnh sửa `SKILL.md` khi chưa có xác nhận tường minh từ con người.

Xuất bản toàn bộ đề xuất gọn gàng vào `runs/<ticket-id>/04-debrief.md` để con người duyệt trong 1 phút:
1. **Proposed `KNOWLEDGE.md` Additions / Updates / Removals** (đủ 4 cột metadata + output từ `qa-gate.mjs check-knowledge`).
2. **Proposed `RULES.md` Candidates** (tối đa 1–2 rule sắc gọn, tránh làm phình bộ quy tắc).
3. **Proposed `HISTORY.md` Entry** (1 dòng chuẩn format).
4. **Skill / Prompt Candidates (Used >= 2x) + Golden-Ticket Eval Summary** (ghi rõ 2+ ngữ cảnh đã lặp và kết quả so sánh Baseline vs Candidate).
5. **Approval Prompt:** Yêu cầu người dùng chốt rõ từng mục (ví dụ: *"Approve K-014, HISTORY; Reject RULE-1"*).

## Verification Checklist
- [ ] Chỉ trích xuất sự thật đã có bằng chứng trực tiếp từ Stage 01–03 (không đưa giả định chưa xác minh vào `KNOWLEDGE.md`).
- [ ] Đã chạy `node scripts/qa-gate.mjs check-knowledge` và xử lý mọi dòng `EXPIRED` hoặc thiếu ngày ISO `YYYY-MM-DD`.
- [ ] Các `RULES.md` candidate thực sự timeless, không trùng lặp với rule đã tồn tại.
- [ ] Mọi đề xuất thay đổi `SKILL.md` / prompt / model đều có bằng chứng lặp `>= 2 lần` và kết quả đối chiếu **Golden-Ticket Eval (CT-GenAI v1.1)**.
- [ ] Đã dừng lại chờ Human xác nhận rõ ràng trước khi ghi vào bộ nhớ dài hạn hoặc sửa Kit.
