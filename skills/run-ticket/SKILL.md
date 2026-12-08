---
name: run-ticket
description: Orchestrates a resumable 4-stage QA ticket lifecycle (01-analyze-and-design, 02-execute-and-audit, 03-verify-and-report, and optional 04-debrief) across 5 core agents (qa-chief, qa-executor, qa-reviewer-debugger, qa-verifier, qa-reporter) in either Fast-Track (3-step everyday mode) or Full (4-stage high-risk mode), enforced by scripts/qa-gate.mjs. Use when a user provides a ticket, user story, pull request, AI feature, or release candidate requiring structured, independently verified QA execution.
---

# Run Ticket — 4-Stage QA Orchestration (`Fast-Track` vs `Full`)

Skill này điều phối trọn vẹn vòng đời kiểm thử cho một ticket bởi **`qa-chief`** qua **4 giai đoạn chuẩn** và **5 Core Agents**, hỗ trợ 2 chế độ vận hành linh hoạt (**`Fast-Track`** cho ticket thường ngày và **`Full`** cho tính năng rủi ro cao), đảm bảo tính **resumable**, **separation of duties**, **honest coverage**, và **executable gate enforcement** qua [`../../scripts/qa-gate.mjs`](../../scripts/qa-gate.mjs).

## 2 Execution Modes: `Fast-Track` vs `Full`

| Tiêu chí | **`fast-track`** (Mặc định cho ticket thường ngày) | **`full`** (Bắt buộc cho tính năng rủi ro cao) |
| :--- | :--- | :--- |
| **Khi nào chọn** | Bug fix vừa/nhỏ, thay đổi UI/API phạm vi hẹp, không đụng tiền tệ/bảo mật/schema/AI policy. | Thanh toán (`MiniShop` / `Wallet ABC`), Auth/RBAC, migration DB, webhook/concurrency, tính năng AI/LLM/RAG (`MiniShop SupportBot`), hoặc Release Candidate. |
| **Luồng giai đoạn** | **3 bước:** `01-analyze-and-design` → `02-execute-and-audit` → `03-verify-and-report` | **4 giai đoạn:** `01-analyze-and-design` → `02-execute-and-audit` → `03-verify-and-report` → `04-debrief` |
| **Agents tham gia** | **3 agents:** `qa-chief`, `qa-executor`, `qa-verifier` | **Tối đa 5 agents:** `qa-chief`, `qa-executor`, `qa-reviewer-debugger`, `qa-verifier`, `qa-reporter` |
| **PR Audit / Debug** | Chỉ gọi `qa-reviewer-debugger` khi gặp fail/flaky bất thường. | Chủ động chạy Two-Pass PR Audit & Multi-Hypothesis RCA khi có diff phức tạp hoặc lỗi. |
| **Báo cáo & Debrief** | `qa-verifier` khóa verdict & bảng gọn trong `03-verdict-report.md`; bỏ qua `04-debrief` nếu không có fact/rule mới. | `qa-verifier` khóa verdict + metrics, `qa-reporter` xuất báo cáo đa đối tượng (EM/Dev/PM) và chạy `04-debrief`. |

## 4-Stage Workflow Overview

```mermaid
flowchart LR
    S1["01-analyze-and-design (01-plan-and-cases.md)"] --> HG{"Batched Human Gate (Scope + Defaults + Env)"}
    HG -->|"Changes Requested"| S1
    HG -->|"Approved"| S2["02-execute-and-audit (02-execution-evidence.md)"]
    S2 --> GSEP["qa-gate.mjs (check-separation)"]
    GSEP --> S3["03-verify-and-report (03-verdict-report.md)"]
    S3 --> GCOV["qa-gate.mjs (check-coverage)"]
    GCOV -->|"Full Mode / New Fact"| S4["04-debrief (04-debrief.md - Optional)"]
    S1 -.-> R["RUN.md (Resumable State Ledger)"]
    S2 -.-> R
    S3 -.-> R
    S4 -.-> R
```

## Input, Agent Routing & Stage Artifacts Contract

| Stage | Artifact bắt buộc | Primary / Writer | Reviewer / Specialist | Skills kích hoạt |
| :--- | :--- | :--- | :--- | :--- |
| **`01-analyze-and-design`** | `01-plan-and-cases.md` (+ optional `01-test-cases.csv`) | `qa-executor` (điều phối bởi `qa-chief`) | `qa-verifier` (kiểm tra tính kiểm chứng & RTM) | [`../spec-refinement/SKILL.md`](../spec-refinement/SKILL.md), [`../test-case-design/SKILL.md`](../test-case-design/SKILL.md) |
| **`02-execute-and-audit`** | `02-execution-evidence.md` (+ `evidence/<group>-evd.jsonl`, `bugs/BUG-XX.html`) | `qa-executor` | `qa-reviewer-debugger` (Bug Confirmation Gate, PR audit & RCA) | [`../api-testing/SKILL.md`](../api-testing/SKILL.md), [`../db-testing/SKILL.md`](../db-testing/SKILL.md), [`../web-e2e-testing/SKILL.md`](../web-e2e-testing/SKILL.md), [`../ai-system-testing/SKILL.md`](../ai-system-testing/SKILL.md), [`../pr-review-qa/SKILL.md`](../pr-review-qa/SKILL.md), [`../root-cause-debug/SKILL.md`](../root-cause-debug/SKILL.md), [`../bug-reporting/SKILL.md`](../bug-reporting/SKILL.md) |
| **`03-verify-and-report`** | `03-verdict-report.md` | `qa-verifier` khóa Verdict & Metrics → `qa-reporter` soạn báo cáo (`full` mode) | `qa-verifier` (phiên độc lập, strict read-only) | [`../test-reporting/SKILL.md`](../test-reporting/SKILL.md) |
| **`04-debrief`** *(Optional)* | `04-debrief.md` | `qa-reporter` (điều phối bởi `qa-chief`) | Human Approval Gate | [`../knowledge-debrief/SKILL.md`](../knowledge-debrief/SKILL.md) |

---

## 4-Stage Execution Playbook

### Stage 01 — `01-analyze-and-design` (`01-plan-and-cases.md`)
1. **Bước 0 — Intake, Resource/Repo/`.env` Onboarding & Resume Check (`qa-chief`, `heavy` tier):** Đọc `runs/<ticket-id>/RUN.md` (nếu có) để resume đúng stage đang dở; kiểm tra `CONTEXT.md` & `DATA.md` đã đủ 4 nhóm đầu vào chưa (**link tài liệu** PRD/Spec/Figma/OpenAPI, **code repo/branch**, **URL môi trường**, **đường dẫn `.env`/tên biến môi trường** — tuyệt đối không lưu secret thô vào Markdown/Git). Nếu thiếu → dừng hỏi Human gom 1 lần rồi lưu lại vào `CONTEXT.md`/`DATA.md` trước khi chạy test. Chọn `fast-track` hay `full` và kiểm tra `node scripts/qa-gate.mjs check-routing`.
2. **Spec Refinement & 2-Tier Question Escalation (`qa-executor` → `qa-chief` → Human):** `qa-executor` (`standard` tier) kích hoạt [`../spec-refinement/SKILL.md`](../spec-refinement/SKILL.md) tách `A. CONFIRMED`, `B. INFERRED`, `C. OPEN QUESTIONS` và gửi về `qa-chief` (`heavy` tier) trước. `qa-chief` chỉ trả lời câu có trích dẫn nguồn xác thực; **cấm tự suy diễn** — mọi câu chưa chắc chắn được gom lên **Batched Human Gate 1**.
3. **Test Case Design, Parallel Sharding & Scope Lock (`qa-executor`):** Kích hoạt [`../test-case-design/SKILL.md`](../test-case-design/SKILL.md), áp dụng kỹ thuật ISTQB, gán `P1–P3`, chia nhóm thực thi song song (`PAR-API`, `PAR-DB-RO`, `PAR-UI-1`, `PAR-UI-2`, `PAR-AI` vs `SERIAL-SHARED`), xác định `N` (Scoped Test Cases) và `D/N` (Designed / N), map 100% `A1..An` vào RTM trong `01-plan-and-cases.md`. Để con người review test case thuận tiện trên Excel / Google Sheets, xuất thêm file `01-test-cases.csv` (UTF-8 BOM + chống formula injection):
   ```bash
   node scripts/qa-gate.mjs export-csv \
     runs/<ticket-id>/01-plan-and-cases.md \
     runs/<ticket-id>/01-test-cases.csv
   ```
4. **Batched Human Gate (Checkpoint duy nhất):**

> [!IMPORTANT]
> **Không hỏi lắt nhắt ở từng bước.** Gom toàn bộ `OPEN QUESTIONS`, `INFERRED`, phạm vi `N` (`P1–P3`), danh sách `Deferred`, và kế hoạch thao tác môi trường/shared state vào **một gói duyệt duy nhất** trước khi sang Stage 02.

### Stage 02 — `02-execute-and-audit` (`02-execution-evidence.md`)
1. **Parallel & Sequential Test Execution (`qa-executor`):** Chạy song song các nhóm `PAR-*` (mỗi nhóm dùng tài khoản/data cô lập trong `DATA.md` và ghi `evidence/<group>-evd.jsonl` riêng) và chạy tuần tự `SERIAL-SHARED` sau Snapshot. Chọn đúng skill theo tầng hệ thống:
   - **API & Webhooks:** [`../api-testing/SKILL.md`](../api-testing/SKILL.md)
   - **Database & Ledger:** [`../db-testing/SKILL.md`](../db-testing/SKILL.md)
   - **Web UI / E2E:** [`../web-e2e-testing/SKILL.md`](../web-e2e-testing/SKILL.md)
   - **AI / ML / LLM / RAG Features:** [`../ai-system-testing/SKILL.md`](../ai-system-testing/SKILL.md)
2. **Immediate Bug Confirmation Gate, HTML Bug Report & Jira Prompt (`qa-executor` + `qa-reviewer-debugger` + `qa-chief`):**
   - Ngay khi bất kỳ case nào `FAIL`, giữ nguyên raw evidence và gọi ngay **`qa-reviewer-debugger`** chạy [`../root-cause-debug/SKILL.md`](../root-cause-debug/SKILL.md) xác nhận chắc chắn **`CONFIRMED Product Bug`** hay `Test/Env/Spec/Flaky`.
   - Nếu đúng bug thật, dùng [`../bug-reporting/SKILL.md`](../bug-reporting/SKILL.md) xuất artifact **HTML chuẩn ISTQB (`bugs/BUG-XX.html`)** đủ Test Data, ảnh chụp, raw evidence và **hỏi Human** muốn *(1) Tạo Jira Bug mới*, *(2) Comment vào ticket nào*, hay *(3) Giữ local*.
   - Trong `full` mode hoặc khi PR chạm logic nhạy cảm: `qa-reviewer-debugger` chạy thêm Two-Pass PR Audit theo [`../pr-review-qa/SKILL.md`](../pr-review-qa/SKILL.md).
3. **Update Test Status (Layer 1 — `Exec Status`) & Persist Evidence:** Với từng `Case ID` khởi tạo `NOT RUN` từ Stage 01, cập nhật trực tiếp **`Exec Status`** (`NOT RUN → PASS | FAIL | FLAKY | BLOCKED`) trong `02-execution-evidence.md`, đồng thời lưu đầy đủ bằng chứng vào thư mục `evidence/` theo `Case ID` (`evidence/<group>-evd.jsonl`, `evidence/TC-XX-trace.zip`, `evidence/TC-XX-fail.png`, `evidence/RO-XX-snapshot.txt`, đã mask token/PII). Ghi rõ `producer_session` và `producer_agent: qa-executor` trong `RUN.md`.

> [!CAUTION]
> **Verify-First, Cleanup-After Rule:** Tuyệt đối **không xóa test data** và **không restore shared state** trước khi `qa-verifier` hoàn tất xác minh độc lập ở Stage 03. Thứ tự bất biến: `Execute -> Persist Evidence -> Independent Verify -> Cleanup / Restore`.

### Stage 03 — `03-verify-and-report` (`03-verdict-report.md`)
1. **Enforce Separation of Duties (`qa-chief`):** Khởi tạo phiên hoàn toàn độc lập cho `qa-verifier` và chạy gate tự động:
   ```bash
   node scripts/qa-gate.mjs check-separation \
     --producer-session "<producer_session_id>" \
     --verifier-session "<verifier_session_id>" \
     --producer-agent qa-executor \
     --verifier-agent qa-verifier
   ```
2. **Independent Verification & Status Lock (Layer 2 — `Verify Status`):** `qa-verifier` đọc thẳng nguồn gốc (`01-plan-and-cases.md`, `02-execution-evidence.md`, mã test thật, `evidence/evd.jsonl`, truy vấn read-only), neo theo `Case ID` / `request_id` (không dùng số dòng trần). Ghi rõ chuyển đổi trạng thái **`Verify Status`** cho từng `Case ID` (`PENDING → VERIFIED-PASS | VERIFIED-FAIL | UNVERIFIED | REJECTED-PHANTOM`) vào `03-verdict-report.md`, khóa cứng bộ chỉ số trung thực **`D/N`, `A/N`, `V/N`, `VA/A`** và **`Verdict`** (có thể chạy `qa-gate.mjs export-csv` để xuất bảng kết quả cuối cùng `03-test-results.csv`).
3. **Enforce Coverage & Ready Gate:** Chạy kiểm tra tự động để đảm bảo toán học nhất quán và chặn `READY` giả khi `V < N` hoặc `N === 0`:
   ```bash
   node scripts/qa-gate.mjs check-coverage \
     --n 20 --d 20 --a 14 --v 20 --va 14 --verdict READY
   ```
4. **Honest Report Drafting & Optional AI SDLC GitHub PR Delivery:**
   - Trong **`fast-track`**: `qa-verifier` xuất trực tiếp phần Verdict + Coverage + Risks gọn trong `03-verdict-report.md`.
   - Trong **`full`**: `qa-reporter` kích hoạt [`../test-reporting/SKILL.md`](../test-reporting/SKILL.md) để biên tập `03-verdict-report.md` (3 góc nhìn EM / Dev / PM) và — nếu dự án dùng quy trình **AI SDLC** — đọc lại ticket/spec revision, soạn cặp nháp `test-plan.md` + `qa-report.md` kèm checklist 6 điểm theo [`../test-reporting/references/ai-sdlc-pr-delivery.md`](../test-reporting/references/ai-sdlc-pr-delivery.md).
5. **Human Sign-Off, GitHub PR (If Approved) & Cleanup:** Trình con người ký release sign-off tại **Human Gate 2**; nếu con người duyệt nộp PR tài liệu AI SDLC, **`qa-chief`** tạo `git worktree` riêng trên nhánh `qa/<TICKET-ID>-<slug>`, kiểm quyền push và mở PR vào `<product-docs-repo>` (không tự merge/ghi Jira); sau cùng thực thi Cleanup & Restore + Re-read shared state.

### Stage 04 — `04-debrief` (`04-debrief.md`, Optional)
- Bắt buộc trong **`full`** mode; tùy chọn trong **`fast-track`** (chỉ chạy khi phát hiện operational fact mới, bug đáng rút thành rule, hoặc quy trình lặp `>= 2` lần).
- `qa-reporter` (dưới sự điều phối của `qa-chief`) kích hoạt [`../knowledge-debrief/SKILL.md`](../knowledge-debrief/SKILL.md), soạn đề xuất cho `KNOWLEDGE.md`, `RULES.md`, `HISTORY.md`, `Skill Candidate`, và chạy `node scripts/qa-gate.mjs check-knowledge <path-to-KNOWLEDGE.md>` để kiểm tra hạn `Expiry` trước khi trình Human duyệt.

---

## Verdict Rubric

| Verdict | Tiêu chí bắt buộc | Hành động đề xuất |
| :--- | :--- | :--- |
| **`READY`** | `V/N = 100%` (`V === N`, `N > 0`), 100% `P1` verified độc lập & Pass (1st try), `0` bug `Critical/High`, `0` AI Red-Team critical violation; cleanup sẵn sàng sau verify. | Trình Human ký release sign-off. |
| **`READY WITH RISKS`** | 100% `P1` Pass, nhưng tồn tại bug `Medium/Low`, mục `P2/P3` bị `Deferred`, hoặc giới hạn môi trường nhỏ đã ghi nhận kèm mitigation rõ ràng. | Human quyết định chấp nhận rủi ro hoặc khắc phục trước khi release. |
| **`NOT READY`** | Có ít nhất 1 `P1` Fail, có bug `Critical/High` chưa sửa, vi phạm toàn vẹn dữ liệu/bảo mật/AI policy guardrail, hoặc bằng chứng xác minh mâu thuẫn yêu cầu. | Chặn merge/release; chuyển Dev khắc phục và re-verify. |
| **`BLOCKED`** | Thiếu môi trường, thiếu quyền truy cập, phụ thuộc ngoài sập, hoặc Open Question trọng yếu ở `P1` chưa chốt (`V < N` ở `P1`). | Nêu rõ blocker và owner cần gỡ bỏ; tuyệt đối không chấm Pass giả. |

## Resumable `RUN.md` Template

```markdown
# Ticket Run Ledger: <TICKET-ID>
- **Mode:** fast-track | full
- **Status:** IN_PROGRESS | BLOCKED | COMPLETED
- **Current Stage:** 02-execute-and-audit
- **Target Env:** staging (MiniShop)
- **Producer Session / Agent:** sess-exec-01 / qa-executor
- **Verifier Session / Agent:** sess-verify-02 / qa-verifier
- **Last Updated:** YYYY-MM-DD HH:MM UTC

## 4-Stage Checklist
- [x] 01-analyze-and-design (`01-plan-and-cases.md`) — Human Gate Approved on YYYY-MM-DD
- [ ] 02-execute-and-audit (`02-execution-evidence.md`)
- [ ] 03-verify-and-report (`03-verdict-report.md`)
- [ ] 04-debrief (`04-debrief.md`, optional in fast-track)

## Confirmed Decisions & Assumptions
- Q1: ... -> Approved default: ...

## Locked Gate & Verdict
- **qa-gate separation:** PENDING | PASS
- **qa-gate coverage:** D/N=..., A/N=..., V/N=..., VA/A=...
- **Verdict:** PENDING
```

## Guardrails & Verification Checklist
- [ ] `RUN.md` đã chọn rõ `fast-track` hoặc `full` và được cập nhật sau mỗi stage.
- [ ] Mọi câu hỏi mở đã được gom tại một Batched Human Gate duy nhất cuối Stage 01.
- [ ] `qa-gate.mjs check-separation` xác nhận `qa-verifier` chạy ở phiên tách biệt hoàn toàn với `qa-executor`.
- [ ] `qa-gate.mjs check-coverage` xác nhận không có mâu thuẫn số học và không tự nâng `Verdict` thành `READY` khi `V < N` hoặc `N === 0`.
- [ ] Cleanup chỉ diễn ra **sau** Stage 03 verification; không tự ý tuyên bố release khi chưa có Human sign-off.
