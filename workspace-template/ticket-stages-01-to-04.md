# Ticket Lifecycle Pipeline — 4 Canonical Stages (`01` to `04`)

> [!IMPORTANT]
> Đây là **bản thiết kế chuẩn cho vòng đời 4 giai đoạn** của mọi ticket trong `<qa-workspace>/projects/<project_id>/tickets/<TICKET-ID>/`. Mọi tên stage, tên file artifact, quyền Single-Writer, và 3 cổng Human Gate khớp 100% với [`../../RULES.md`](../RULES.md), [`../../config/agent-routing.json`](../config/agent-routing.json), và [`../../skills/run-ticket/SKILL.md`](../skills/run-ticket/SKILL.md).

---

## 1. Kiến trúc 2 Chế độ (`Fast-Track` vs `Full`) & Vòng đời Trạng thái

```mermaid
flowchart TD
    S1["Stage 01: 01-analyze-and-design (01-plan-and-cases.md)"] --> G1{"Batched Human Gate 1: Scope N + Open Questions + Staging Plan"}
    G1 -->|"Changes Requested"| S1
    G1 -->|"APPROVED"| S2["Stage 02: 02-execute-and-audit (02-execution-evidence.md)"]
    S2 -->|"Optional PR Audit / SRE RCA (qa-reviewer-debugger)"| S2
    S2 -->|"IN_REVIEW (No Early Cleanup!)"| S3["Stage 03: 03-verify-and-report (03-verdict-report.md)"]
    S3 -->|"Verdict = FAIL"| S2
    S3 -->|"Verdict = PASS / PARTIAL"| G2{"Human Gate 2: Sign-Off + Cleanup / Restore & Re-read"}
    G2 -->|"fast-track (~70% tickets)"| END_FT["Done (Skip Stage 04)"]
    G2 -->|"full mode + New Facts/Traps/Rules"| S4["Stage 04 (Optional): 04-debrief (04-debrief.md)"]
    S4 --> G3{"Human Gate 3: Approve Memory / Eval Updates"}
    G3 -->|"APPROVED"| END_FULL["Update HISTORY / KNOWLEDGE / RULES / Golden Eval"]
```

### Quy tắc Trạng thái File (`Document Status Lifecycle`)

Mọi file artifact `01-*.md` đến `04-*.md` đều mang frontmatter trạng thái và tuân thủ **Single-Writer Lock**:

| Status | Ý nghĩa | Quy tắc chuyển trạng thái |
| :--- | :--- | :--- |
| `DRAFT` | Tác giả duy nhất (Single-Writer) đang soạn thảo | Chưa đủ điều kiện chuyển sang stage tiếp theo |
| `IN_REVIEW` | Đã hoàn tất bản nháp, sẵn sàng cho `qa-verifier` hoặc Human Gate | Khóa nội dung; không chỉnh sửa âm thầm khi đang kiểm toán |
| `APPROVED` | Đã qua Human Gate tương ứng và vượt qua `scripts/qa-gate.mjs` | Mở khóa stage tiếp theo |
| `STALE` | PRD/Code/Open Question thay đổi làm mất hiệu lực bản đã duyệt | Bắt buộc cập nhật lại từ stage bị ảnh hưởng trước khi tiếp tục |

---

## 2. Bản đồ 4 Giai đoạn Chuẩn (Canonical Stage Map)

| Stage ID | Artifact File | Mode | Single-Writer | Core Activities | Exit Gate |
| :--- | :--- | :---: | :--- | :--- | :--- |
| **`01-analyze-and-design`** | `01-plan-and-cases.md` *(+ optional `01-test-cases.csv` UTF-8 BOM)* | `fast-track`, `full` | `qa-executor` | Intake, Shift-Left (`CONFIRMED`/`INFERRED`/`OPEN QUESTION`), ISTQB test cases (`TC-01..N`), Automation Decision (`Reuse/Automate/Manual/Deferred`), khóa `Confirmed Scope (N)`, tùy chọn xuất Excel/Google Sheets qua `qa-gate.mjs export-csv` | **Batched Human Gate 1** |
| **`02-execute-and-audit`** | `02-execution-evidence.md` | `fast-track`, `full` | `qa-executor` *(+ `qa-reviewer-debugger` on demand)* | Precheck + Snapshot/Time-Box (nếu đổi shared config), viết & chạy API/DB/E2E/AI tests, thu thập raw evidence **KHÔNG cleanup sớm**, PR Audit / SRE RCA nếu cần | `status: IN_REVIEW` + Raw Evidence Complete |
| **`03-verify-and-report`** | `03-verdict-report.md` | `fast-track`, `full` | `qa-verifier` → `qa-reporter` | Phiên độc lập `qa-verifier` đọc nguồn gốc theo `Case ID`, khóa Verdict (`PASS`/`PARTIAL`/`FAIL`) & `D/N · A/N · V/N · VA/A` + Execution counts → `qa-reporter` soạn báo cáo Screen-1 Risk-First | **Human Gate 2** (Sign-Off + Cleanup/Restore & Re-read) |
| **`04-debrief`** *(optional)* | `04-debrief.md` | `full` *(khi có bài học mới)* | `qa-reporter` (`standard` tier) | Đề xuất `HISTORY.md`, `KNOWLEDGE.md` (đủ `Source`, `Re-verify Method`, `Expiry`), `RULES.md`, và Golden-Ticket Eval | **Human Gate 3** (Approve Memory Updates) |

---

## 3. Khung Mẫu Nhanh cho 4 File Artifact

### 3.1. `01-plan-and-cases.md` (Stage `01-analyze-and-design`)

> [!TIP]
> Sau khi `qa-executor` hoàn tất bảng Test Cases trong `01-plan-and-cases.md`, có thể xuất ngay file **`01-test-cases.csv` (UTF-8 BOM)** bằng lệnh `node scripts/qa-gate.mjs export-csv` để QA reviewer duyệt thoải mái trên cả **Markdown** lẫn **Excel / Google Sheets** tại Batched Human Gate 1.

```markdown
---
ticket_id: MS-204
project: minishop
mode: full # fast-track | full
stage: 01-analyze-and-design
writer: qa-executor
status: DRAFT # DRAFT | IN_REVIEW | APPROVED | STALE
---

# 01 — Analyze & Design: <TICKET-ID>

## 1. Intake & Context Summary
- **Target Env**: `staging` (`MiniShop`)
- **In-Scope Systems**: Checkout API, PostgreSQL Orders/Vouchers, Playwright Web E2E
- **Knowledge Warnings**: Liệt kê mục `EXPIRED` trong `KNOWLEDGE.md` (nếu có)

## 2. Shift-Left Spec Refinement
| Req ID | Requirement Statement | Tag (`CONFIRMED` / `INFERRED` / `OPEN QUESTION`) | Source / Anchor | Risk if Wrong |
| :--- | :--- | :--- | :--- | :--- |
| `REQ-01` | ... | `CONFIRMED` | `tracker://MS-204` | High |

## 3. ISTQB Test Case Matrix & Automation Decision
- **Confirmed Scope (`N`)**: `18` | **Designed (`D`)**: `18` (`D/N = 18/18`)

| Case ID | Req ID | Priority | ISTQB Technique | Title & Key Input | Automation Decision (`Reuse` / `Automate` / `Manual` / `Deferred`) |
| :--- | :--- | :---: | :--- | :--- | :---: |
| `TC-01` | `REQ-01` | `P0` | BVA | Đơn lẻ `99,999đ` áp voucher % + freeship | `Automate` |

## 4. Batched Human Gate 1 Package
- **Open Questions needing decision**: `OQ-01`, `OQ-02` (kèm `Recommended Default`)
- **Staging Write / Shared Config Snapshot Plan**: `flag:voucher_stacking` (Time-Box `<= 15m`)
- **Gate 1 Decision**: `PENDING` | `APPROVED by <handle> on <YYYY-MM-DD>`
```

### 3.2. `02-execution-evidence.md` (Stage `02-execute-and-audit`)

```markdown
---
ticket_id: MS-204
stage: 02-execute-and-audit
writer: qa-executor
status: IN_REVIEW
build_sha: <git-commit-sha>
target_env: staging
cleanup_performed: false # BẮT BUỘC false trước khi Stage 03 hoàn tất!
---

# 02 — Execution & Audit Evidence: <TICKET-ID>

## 1. Precheck & Shared-State Snapshot Log
- `health_http=200`, `build_sha=<sha>`
- **Snapshot Ref**: `/tmp/qa_snapshot_voucher_stacking.json` (Time-Box: `15m`, Locked Account: `acc_std_01`)

## 2. Execution & Raw Evidence Table (Anchored by Case ID)
| Case ID | Mode (`Auto` / `Manual`) | Raw Outcome (`PASS`/`FAIL`/`FLAKY`/`BLOCKED`/`NOT RUN`) | Primary Evidence Anchor (`test title`, `record_id`, `RO-*` output, trace path) |
| :--- | :---: | :---: | :--- |
| `TC-01` | `Auto` | `PASS` | `tests/api/promo.spec.ts :: voucher_stack_99999` · `order_id=qa_MS204_20260405_a7f2` |

## 3. On-Demand Specialist Audit (`qa-reviewer-debugger`, if invoked)
- **PR Review Findings (Pass 1 & Pass 2)**: `PR-01` (anchor by `file :: symbol()`)
- **SRE Multi-Hypothesis RCA**: Link/summary of competing hypotheses & falsification test
```

### 3.3. `03-verdict-report.md` (Stage `03-verify-and-report`)

```markdown
---
ticket_id: MS-204
stage: 03-verify-and-report
verifier_session: isolated-session-id
verifier_tier: standard # standard | heavy (escalated)
locked_verdict: PARTIAL # PASS | PARTIAL | FAIL
status: IN_REVIEW
---

# 03 — Independent Verification & Risk-First Report: <TICKET-ID>

## Part A — Locked Independent Verification (Author: `qa-verifier`, Immutable)
- **Locked Verdict**: `PARTIAL`
- **Honest Coverage Contract (Single Source of Truth — `RULES.md §11`)**:
  - **`D/N` (Designed / Confirmed Scope)**: `18/18`
  - **`A/N` (Automated / Confirmed Scope)**: `12/18`
  - **`V/N` (Verified / Confirmed Scope)**: `16/18`
  - **`VA/A` (Verified-by-Automation / Automated)**: `12/12`
- **Raw Execution Counts (Separate from Coverage)**:
  - `PASS: 16` | `FAIL: 0` | `FLAKY: 0` | `BLOCKED: 2` (`TC-17`, `TC-18`) | `NOT RUN: 0`
- **Primary Source Audit Notes (Anchored by Case ID)**:
  - `TC-01`: Verified via `RO-02` (`orders.id = qa_MS204_20260405_a7f2`) + assertion audit passed.
  - `TC-17`, `TC-18`: `UNVERIFIED` (`BLOCKED` — payment sandbox maintenance).
- **Gate CLI Result**: `node scripts/qa-gate.mjs` -> `OK`

## Part B — Screen-1 Risk-First Report Draft (Author: `qa-reporter` / compact in `fast-track`)
- **Top Risks & Unverified Gaps (Screen 1)**: Liệt kê `TC-17`, `TC-18` và ticket theo dõi `MS-219`.
- **Audience Summary**: PM / Release Manager & Engineering PR notes.

## Part C — Human Gate 2: Sign-Off + Post-Verification Cleanup & Restore
- **Release Sign-Off**: `PENDING` | `APPROVED by <handle> on <YYYY-MM-DD>`
- **Cleanup & Restore Re-read Proof**: `RESTORED & VERIFIED` (dán output đọc lại sau khi khôi phục snapshot và giải phóng lock `DATA.md`).
```

### 3.4. `04-debrief.md` (Stage `04-debrief` — *Optional*)

```markdown
---
ticket_id: MS-204
stage: 04-debrief
writer: qa-reporter
model_tier: standard
status: DRAFT
---

# 04 — Post-Ticket Debrief Proposals: <TICKET-ID>

> Chỉ tạo khi có sự thật hệ thống mới, bẫy kiểm thử mới, luật quy trình mới, hoặc ca hồi quy Golden-Ticket Eval.

## 1. Proposed `HISTORY.md` Entry
(Mẫu chuẩn theo `HISTORY.md`)

## 2. Proposed `KNOWLEDGE.md` Entries (Mandatory: `Source`, `Re-verify Method`, `Expiry`)
- `K-005`: ... (`Expiry: YYYY-MM-DD`)

## 3. Proposed `RULES.md` Guardrail / Golden-Ticket Eval Updates
- Guardrail: ...
- Golden-Ticket Eval Case: ...

## 4. Human Gate 3 Approval
- **Decision**: `PENDING` | `APPROVED by <handle> on <YYYY-MM-DD>`
```
