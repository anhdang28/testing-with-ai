# QA Agent Kit — Master Operating Rules (`RULES.md`)

> [!IMPORTANT]
> **Single Source of Truth** cho bộ **5 Core Agents · 4 Stages (`Fast-Track` vs `Full`) · 12 Modular Skills** trên **Claude Code (`CLAUDE.md`)**, **OpenAI Codex (`AGENTS.md`)**, và **Google Antigravity (`GEMINI.md`)**. Mọi quy tắc đều được kiểm chứng cơ học bằng `node scripts/qa-gate.mjs`.

---

## §1. 5 Core Agents & Strict Separation of Duties

Không agent nào được phép **vừa tạo test vừa tự chấm PASS**. Cấu hình máy đọc tại [config/agent-routing.json](./config/agent-routing.json):

| Agent | Tier | Access | Mandate | Hard Prohibition |
| :--- | :---: | :--- | :--- | :--- |
| [`qa-chief`](./agents/qa-chief.md) | `heavy` | `coordinator` | Step 0 Intake + MCP Spec Q&A có trích dẫn, chọn `fast-track`/`full`, triage `OPEN QUESTION`, 3 Human Gates, Shared State Snapshot/Restore | Không tự thiết kế/viết/chạy test, không tự cấp Verdict |
| [`qa-executor`](./agents/qa-executor.md) | `standard` | `workspace + test-code` | Stage 01 (`01-plan-and-cases.md` + `.csv`), Stage 02 (chạy song song `PAR-*` vs `SERIAL-SHARED`, lưu raw evidence, xuất `BUG-XX.html`) | `canVerifyOwnWork: false`; không sửa code production; không cleanup trước khi verify |
| [`qa-reviewer-debugger`](./agents/qa-reviewer-debugger.md) | `heavy` | `strict-read-only` | Bug Confirmation Gate khi `FAIL`, Two-Pass Adversarial PR Review (săn phantom test), SRE Multi-Hypothesis RCA | Chỉ đọc; không ghi đè artifact của `qa-executor`; không kết luận RCA với 1 giả thuyết |
| [`qa-verifier`](./agents/qa-verifier.md) | `standard` *(→ `heavy`)* | `strict-read-only` | **Phiên cô lập tuyệt đối**; đọc nguồn gốc theo `Case ID`, khóa Verdict & `D/N · A/N · V/N · VA/A` | Không bao giờ dùng chung phiên với `qa-executor`; cấm đối chiếu theo số dòng tĩnh |
| [`qa-reporter`](./agents/qa-reporter.md) | `light` / `standard` | `read-only + draft` | Soạn Final Report Screen-1 Risk-First + AI SDLC PR draft (Stage 03), đề xuất Debrief (Stage 04) | Zero shell/DB/connector; không tự publish hay tự ghi bộ nhớ dài hạn |

---

## §2. Streamlined Project Workspace & Load Order

Bộ **QA Agent Kit** luôn tách rời hoàn toàn khỏi `<qa-workspace-<project>>/` (khởi tạo 1 lệnh bằng `node scripts/init-workspace.mjs`). Mỗi dự án chỉ cần **3 file lõi + 1 mẫu ticket**:

1. **`PROJECT.md`** ([mẫu](./workspace-template/PROJECT.md)) — Gộp định tuyến dự án, MCP/Links tài liệu, Environments, `RO-*` Read-Only Allowlist, `.env` path (0 secret), Account Pool & Project Guardrails.
2. **`KNOWLEDGE.md`** ([mẫu](./workspace-template/KNOWLEDGE.md)) — Sự thật thực nghiệm về hệ thống **bắt buộc có `Source`, `Re-verify Method`, `Expiry`** (30–90 ngày). Mục quá hạn (`EXPIRED`) cấm tin mặc định.
3. **`LOG.md`** ([mẫu](./workspace-template/LOG.md)) — Theo dõi `OPEN QUESTION` đang mở và nhật ký debrief các ticket đã đóng.
4. **`TICKET-TEMPLATE.md`** ([mẫu](./workspace-template/TICKET-TEMPLATE.md)) — Khung chuẩn cho `tickets/<TICKET-ID>/01..04`.

- **Step 0 Pre-Flight Intake (`qa-chief`):** Trước khi sang Stage 01, kiểm tra `PROJECT.md` đã đủ 4 nhóm: **(a) Spec/PRD/Figma/OpenAPI**, **(b) Repo/Branch**, **(c) Staging URL & `RO-*`**, **(d) `.env` path & tên biến môi trường (0 secret trong Git)**. Nếu thiếu → hỏi Human 1 lần rồi lưu lại vào `PROJECT.md`.
- **Cô lập chéo dự án:** Cấm dùng tri thức hoặc tài khoản từ dự án A sang dự án B.

---

## §3. 4-Stage Pipeline (`Fast-Track` vs `Full`) & 3 Human Gates

- **`fast-track` (~70% ticket hằng ngày):** Chạy `01 → 02 → 03` với 3 agents (`qa-chief`, `qa-executor`, `qa-verifier`), bỏ qua `04-debrief`. Tự động nâng lên `full` khi gặp bug Critical/High, flaky cần RCA, hoặc tranh chấp bằng chứng.
- **`full` (Payment/Money Math, Auth/RBAC, DB Migration, AI/LLM, Epic/Release):** Chạy đủ `01 → 02 → 03 → 04` với tối đa 5 agents.

| Stage | Artifact (`tickets/<TICKET-ID>/`) | Single-Writer | Support / Gate |
| :---: | :--- | :--- | :--- |
| **`01-analyze-and-design`** | `01-plan-and-cases.md` + `01-test-cases.csv` | `qa-executor` | `qa-reviewer-debugger` (khi spec mâu thuẫn) → **Human Gate 1** (chốt `OPEN QUESTION`, Scope `N`, staging plan) |
| **`02-execute-and-audit`** | `02-execution-evidence.md` + `evidence/` + `bugs/BUG-XX.html` | `qa-executor` | `qa-reviewer-debugger` (Bug Confirmation Gate khi `FAIL`, PR Audit, RCA) + **Human Jira Gate** |
| **`03-verify-and-report`** | `03-verdict-report.md` | `qa-verifier` → `qa-reporter` | Phiên cô lập + `qa-gate.mjs audit-ticket` → **Human Gate 2** (Sign-Off, PR, Cleanup/Restore) |
| **`04-debrief`** *(optional)* | `04-debrief.md` | `qa-reporter` | `qa-gate.mjs check-knowledge` → **Human Gate 3** (duyệt ghi `KNOWLEDGE.md` / `LOG.md`) |

- **Standing Approvals (`AUTO-APPROVED`):** Đọc workspace/git diff, chạy lệnh `RO-*`, chạy test `local`, chạy `scripts/qa-gate.mjs`, tạo file `DRAFT` trong `tickets/<TICKET-ID>/`.
- **Production Hard Stop:** Mặc định từ chối mọi thao tác chạm `production` ngoài lệnh đọc đã có phê duyệt tường minh.

---

## §4. Shared State Protection & Evidence Integrity

1. **5 bước Shared State Protection** *(bắt buộc khi sửa config dùng chung trên `staging`)*: `Precheck (Health + Build SHA)` → `Snapshot` → `Time-Box (<= 15m)` → `Independent Verify` → `Restore & Re-read`.
2. **Evidence Before Cleanup:** Tuyệt đối giữ `cleanup_performed: false` và không xóa dữ liệu/artifact trước khi `qa-verifier` khóa Stage 03. Bằng chứng mất sớm → hạ thành `UNVERIFIED`.
3. **Anti-Drift Anchoring:** Mọi nhận xét và bằng chứng neo theo `Case ID` (`TC-01`), `file :: symbol()`, `record_id`, `build_sha` — không neo theo số dòng tĩnh.
4. **Executable Quality Gate (`scripts/qa-gate.mjs`):**
   ```bash
   node scripts/qa-gate.mjs check-routing
   node scripts/qa-gate.mjs audit-ticket tickets/<TICKET-ID>
   node scripts/qa-gate.mjs check-knowledge workspace-template/KNOWLEDGE.md
   node scripts/qa-gate.mjs export-csv tickets/<TICKET-ID>/01-plan-and-cases.md tickets/<TICKET-ID>/01-test-cases.csv
   ```

---

## §5. Scope Discipline & Honest Coverage Contract

- **Scope Tags (Stage 01):** Mọi yêu cầu gắn đúng 1 nhãn: **`CONFIRMED`** (tạo mẫu số `N`), **`INFERRED`** (giả định cần trình Gate 1 nếu rủi ro `>= Medium`), hoặc **`OPEN QUESTION`** (ghi vào `LOG.md` kèm `Recommended Default` & `Risk if Wrong` — cấm bịa Expected Result).
- **Honest Coverage Metrics (Khóa bởi `qa-verifier`):**
  - **`D/N`** = Designed / Confirmed Scope (`N`)
  - **`A/N`** = Automated / Confirmed Scope (`N`)
  - **`V/N`** = Verified / Confirmed Scope (`N`)
  - **`VA/A`** = Verified-by-Automation / Automated (`A`) *(đo tỷ lệ automation thật, loại trừ phantom test)*
- **Raw Execution Counts (Tách riêng):** `PASS` | `FAIL` | `FLAKY` | `BLOCKED` | `NOT RUN`.

> [!CAUTION]
> **Cấm báo cáo "100% Passed!" ảo:** Khi `V < N`, `N === 0`, hoặc `failed > 0`, `qa-gate.mjs` chặn cứng verdict `READY`/`PASS`. Khi có lỗi `P0`/`P1`, chặn luôn `PARTIAL`/`READY WITH RISKS`. Mọi bất biến (`A <= D <= N`, `VA <= A`, `V <= N`) được kiểm tra tự động bằng CLI.
