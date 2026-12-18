---
name: run-ticket
description: Orchestrates a resumable 4-stage QA ticket lifecycle (01-analyze-and-design, 02-execute-and-audit, 03-verify-and-report, and optional 04-debrief) across 5 core agents (qa-chief, qa-executor, qa-reviewer-debugger, qa-verifier, qa-reporter) in either Fast-Track (3-step everyday mode) or Full (4-stage high-risk mode), enforced by scripts/qa-gate.mjs. Use when a user provides a ticket, user story, pull request, AI feature, or release candidate requiring structured, independently verified QA execution.
---

# Run Ticket — 4-Stage QA Orchestration (`Fast-Track` vs `Full`)

Skill điều phối trọn vẹn vòng đời một ticket bởi **`qa-chief`** dựa trên Hiến pháp [`../../RULES.md`](../../RULES.md) và [`../../config/agent-routing.json`](../../config/agent-routing.json), được kiểm toán tự động bằng [`../../scripts/qa-gate.mjs`](../../scripts/qa-gate.mjs). Mọi artifact của ticket lưu tập trung trong **`tickets/<TICKET-ID>/`**.

---

## 1. Stage-to-Skill Routing Map

| Stage | Artifact (`tickets/<TICKET-ID>/`) | Single-Writer | Support / Independent Check | Skills kích hoạt |
| :--- | :--- | :--- | :--- | :--- |
| **`01-analyze-and-design`** | `01-plan-and-cases.md` + `01-test-cases.csv` | `qa-executor` | `qa-reviewer-debugger` *(khi spec mâu thuẫn / rủi ro cao)* | [`spec-refinement`](../spec-refinement/SKILL.md), [`test-case-design`](../test-case-design/SKILL.md) |
| **`02-execute-and-audit`** | `02-execution-evidence.md` + `evidence/` + `bugs/BUG-XX.html` | `qa-executor` | `qa-reviewer-debugger` *(Bug Confirmation Gate, PR Audit, RCA)* | [`api-testing`](../api-testing/SKILL.md), [`db-testing`](../db-testing/SKILL.md), [`web-e2e-testing`](../web-e2e-testing/SKILL.md), [`ai-system-testing`](../ai-system-testing/SKILL.md), [`pr-review-qa`](../pr-review-qa/SKILL.md), [`root-cause-debug`](../root-cause-debug/SKILL.md), [`bug-reporting`](../bug-reporting/SKILL.md) |
| **`03-verify-and-report`** | `03-verdict-report.md` | `qa-verifier` → `qa-reporter` | `qa-verifier` *(phiên độc lập, `strict-read-only`)* | [`test-reporting`](../test-reporting/SKILL.md) |
| **`04-debrief`** *(Optional)* | `04-debrief.md` | `qa-reporter` | Human Gate 3 | [`knowledge-debrief`](../knowledge-debrief/SKILL.md) |

---

## 2. 4-Stage Execution Playbook

### Stage 01 — `01-analyze-and-design`
1. **Step 0 Intake & Mode Selection (`qa-chief`, `heavy` tier):** Đọc `tickets/<TICKET-ID>/RUN.md` (nếu resume) và kiểm tra `PROJECT.md` + `KNOWLEDGE.md` (cảnh báo ngay mục `EXPIRED`). Nếu thiếu Spec/Figma/Repo/Staging URL/`.env` path → hỏi Human 1 lần rồi lưu lại vào `PROJECT.md`. Chọn **`fast-track`** (~70% ticket thường ngày) hoặc **`full`** (Payment, Auth/RBAC, Migration, AI/LLM, Epic/Release).
2. **Spec Refinement & 2-Tier Escalation (`qa-executor` → `qa-chief` → Human):** `qa-executor` chạy [`spec-refinement`](../spec-refinement/SKILL.md) gắn nhãn `CONFIRMED` / `INFERRED` / `OPEN QUESTION`. Mọi câu hỏi mở đi qua `qa-chief` trước (chỉ trả lời khi trích dẫn được nguồn xác thực, cấm đoán); câu chưa chắc chắn gom vào **Batched Human Gate 1**.
3. **Test Design, Sharding & CSV Export (`qa-executor`):** Chạy [`test-case-design`](../test-case-design/SKILL.md), gán `P0–P2`, chia nhóm song song (`PAR-*` vs `SERIAL-SHARED`), chốt Scope `N` trong `tickets/<TICKET-ID>/01-plan-and-cases.md`, và xuất CSV cho Excel/Google Sheets:
   ```bash
   node scripts/qa-gate.mjs export-csv \
     tickets/<TICKET-ID>/01-plan-and-cases.md \
     tickets/<TICKET-ID>/01-test-cases.csv
   ```
4. **Batched Human Gate 1:** Gom toàn bộ `OPEN QUESTIONS`, `INFERRED`, Scope `N`, `Deferred` và kế hoạch staging/Snapshot vào **1 lần duyệt duy nhất**.

### Stage 02 — `02-execute-and-audit`
1. **Parallel & Sequential Execution (`qa-executor`):** Chạy song song các nhóm `PAR-*` (mỗi nhóm dùng account riêng trong `PROJECT.md` và ghi `evidence/<group>-evd.jsonl` riêng), chạy tuần tự `SERIAL-SHARED` sau Snapshot. Nạp đúng skill tầng hệ thống (`api-testing`, `db-testing`, `web-e2e-testing`, `ai-system-testing`).
2. **Immediate Bug Confirmation Gate (`qa-executor` → `qa-reviewer-debugger` → `BUG-XX.html`):** Khi bất kỳ case nào `FAIL`, giữ nguyên raw evidence và gọi ngay **`qa-reviewer-debugger`** chạy [`root-cause-debug`](../root-cause-debug/SKILL.md) xác nhận `CONFIRMED Product Bug` hay lỗi script/env/flaky. Nếu đúng bug thật → chạy [`bug-reporting`](../bug-reporting/SKILL.md) xuất `tickets/<TICKET-ID>/bugs/BUG-XX.html` và hỏi Human muốn tạo Jira / comment / giữ local.
3. **Layer-1 Status & Evidence Persistence:** Cập nhật `Exec Status` (`NOT RUN → PASS | FAIL | FLAKY | BLOCKED`) và cột `Evidence Path` khớp 1-1 file thật trong `tickets/<TICKET-ID>/evidence/`, giữ `cleanup_performed: false` trong `02-execution-evidence.md`.

> [!CAUTION]
> **Verify-First, Cleanup-After:** Tuyệt đối không xóa test data hoặc restore shared config trước khi `qa-verifier` hoàn tất Stage 03.

### Stage 03 — `03-verify-and-report`
1. **Isolated Verification (`qa-verifier`):** Mở phiên độc lập hoàn toàn, đọc thẳng code test, `01-plan-and-cases.md`, `02-execution-evidence.md`, `evidence/` và chạy `RO-*`. Chốt `Verify Status` (`VERIFIED-PASS | VERIFIED-FAIL | UNVERIFIED | REJECTED-PHANTOM`), khóa `D/N · A/N · V/N · VA/A` và `Verdict` trong `03-verdict-report.md`.
2. **Automated File-Backed Ticket Audit (`qa-gate.mjs`):** Chạy kiểm toán trực tiếp trên thư mục ticket thật để kiểm tra separation, khớp `Case ID` 1-1, tồn tại file evidence trên đĩa, schema JSONL, `cleanup_performed: false`, và bất biến coverage:
   ```bash
   node scripts/qa-gate.mjs audit-ticket tickets/<TICKET-ID>
   ```
3. **Honest Report & Human Gate 2:** Ở `full` mode, `qa-reporter` chạy [`test-reporting`](../test-reporting/SKILL.md) biên tập Screen-1 Risk-First và (tùy chọn) cặp AI SDLC `test-plan.md` + `qa-report.md`. Trình Human ký **Gate 2** (Go/No-Go, PR nếu duyệt, sau đó Cleanup & Restore + Re-read).

### Stage 04 — `04-debrief` *(Optional)*
- Chỉ chạy khi phát sinh sự thật hệ thống mới, bug đáng rút thành rule, hoặc Golden Eval. `qa-reporter` chạy [`knowledge-debrief`](../knowledge-debrief/SKILL.md), kiểm tra hạn bằng `node scripts/qa-gate.mjs check-knowledge <workspace>/KNOWLEDGE.md` và trình **Human Gate 3**.

---

## 3. Verdict Rubric

| Verdict | Tiêu chí bắt buộc | Hành động |
| :--- | :--- | :--- |
| **`READY`** / **`PASS`** | `V === N` (`N > 0`), `failed === 0`, 0 lỗi `Critical/High`, `audit-ticket` PASS. | Trình Human ký release sign-off. |
| **`READY WITH RISKS`** / **`PARTIAL`** | 0 lỗi `P0`/`P1`, nhưng còn `P2` deferred hoặc rủi ro môi trường nhỏ có mitigation rõ. | Human quyết định chấp nhận rủi ro hoặc khắc phục. |
| **`NOT READY`** / **`FAIL`** | Có ít nhất 1 `P0`/`P1` fail, lỗi toàn vẹn dữ liệu/bảo mật/AI policy, hoặc bằng chứng mâu thuẫn. | Chặn release; chuyển Dev fix và chạy Retest + Regression. |
| **`BLOCKED`** | Thiếu môi trường, thiếu quyền, hoặc Open Question `P0`/`P1` chưa chốt. | Nêu blocker + owner; tuyệt đối không báo Pass giả. |

---

## 4. Resumable `RUN.md` Template

```markdown
# Ticket Run Ledger: <TICKET-ID>
- **Mode:** fast-track | full | **Status:** IN_PROGRESS | BLOCKED | COMPLETED
- **Current Stage:** 02-execute-and-audit | **Target Env:** staging
- **Producer:** sess-exec-01 / qa-executor | **Verifier:** sess-verify-02 / qa-verifier
- **Checklist:** [x] Stage 01 (Gate 1) · [ ] Stage 02 · [ ] Stage 03 (`audit-ticket`) · [ ] Stage 04 (Optional)
- **Locked Gate & Verdict:** PENDING
```
