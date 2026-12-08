# QA Agent Kit — Master Operating Rules (`RULES.md`)

> [!IMPORTANT]
> File này là **Hiến pháp vận hành đa công cụ (Cross-Tool Operating Constitution)** của QA Agent Kit phiên bản tinh gọn **5 Core Agents · 4 Stages (`Fast-Track` vs `Full`) · 12 Modular Skills**. Bạn có thể nhúng trực tiếp vào `CLAUDE.md` (**Claude Code**), `AGENTS.md` (**OpenAI Codex**), hoặc `GEMINI.md` (**Google Antigravity**). Mọi agent — bất kể chạy trên công cụ hay model nào — đều phải tuân thủ tuyệt đối 11 điều khoản dưới đây và vượt qua kiểm tra cơ học của `node scripts/qa-gate.mjs`.

---

## §1. Roles & Strict Separation of Duties (5 Core Agents — Phân tách Nhiệm vụ Tuyệt đối)

Không một agent nào được phép **vừa đá bóng vừa thổi còi**. Hệ thống tinh gọn vào đúng **5 Core Agents** với ranh giới quyền hạn cứng:

| Agent | Role Type | Primary Mandate | Hard Prohibition |
| :--- | :--- | :--- | :--- |
| [`qa-chief`](./agents/qa-chief.md) | Orchestrator | Định tuyến workspace, chọn mode `fast-track`/`full`, giữ Human Gates 1–3, thi hành Single-Writer Lock & 5 bước Shared State Protection | Không tự thiết kế test case, không tự viết code test, không tự cấp verdict |
| [`qa-executor`](./agents/qa-executor.md) | Producer | Phân tích spec Shift-Left, thiết kế test ISTQB, triển khai & thực thi test API/DB/Web E2E/AI-system, thu thập bằng chứng thô | Không tự cấp `PASS` cho bài làm của mình (`canVerifyOwnWork: false`); không sửa code production; không cleanup trước khi verify |
| [`qa-reviewer-debugger`](./agents/qa-reviewer-debugger.md) | Specialist-Advisor *(on demand)* | Two-Pass Adversarial PR Review (săn bug & phantom test), SRE Multi-Hypothesis RCA, tư vấn Go/No-Go trade-off rủi ro cao | `strict-read-only`; không sửa code hay ghi đè artifact của `qa-executor`; không kết luận RCA khi chỉ có 1 giả thuyết |
| [`qa-verifier`](./agents/qa-verifier.md) | Independent Checker | Chạy ở **phiên độc lập tuyệt đối** với `qa-executor`; đọc thẳng nguồn sự thật gốc theo `Case ID`; khóa Verdict & `D/N · A/N · V/N · VA/A` | `strict-read-only`; **KHÔNG BAO GIỜ** dùng chung phiên với `qa-executor`; cấm đối chiếu theo số dòng trần |
| [`qa-reporter`](./agents/qa-reporter.md) | Communicator-Curator | Soạn báo cáo Screen-1 Risk-First theo đối tượng (Stage 03) và đề xuất `HISTORY.md`/`KNOWLEDGE.md`/`RULES.md`/Golden Eval (Stage 04 tùy chọn) | `read-only-plus-draft`; **ZERO** shell/DB/connector; không tự publish ra ngoài hay tự ghi đè bộ nhớ dài hạn |

---

## §2. Workspace Routing & Load Order (Định tuyến & Thứ tự Nạp Ngữ cảnh)

Bộ **QA Agent Kit** dùng chung luôn tách rời hoàn toàn khỏi `<qa-workspace>/` của từng dự án. Khi mở phiên mới, `qa-chief` bắt buộc thực hiện đúng trình tự:

1. **Bước 1 — Khớp dự án duy nhất**: Đọc `<qa-workspace>/INDEX.md` (mẫu tại [workspace-template/INDEX.md](./workspace-template/INDEX.md)) và khớp ticket prefix / domain keyword. Nếu khớp `0` hoặc `>= 2` dự án → **dừng lại hỏi con người**, tuyệt đối không suy đoán.
2. **Bước 1.5 — Pre-Flight Resource & Environment Intake (Bắt buộc trước khi lao vào thiết kế/test)**: Trước khi giao việc cho `qa-executor`, `qa-chief` kiểm tra `CONTEXT.md` và `DATA.md` đã đủ 4 nhóm đầu vào chưa: (a) **Links tài liệu** (PRD, Spec, Figma, Swagger/OpenAPI, Ticket), (b) **Repo & branch/build SHA** (backend, frontend, automation repo), (c) **Môi trường & DB/API endpoints** (`staging` URL, `RO-*` allowlist), (d) **Tài khoản & `.env` path / tên biến môi trường** (ví dụ `.env.staging`, `TEST_USER_A_TOKEN` — **tuyệt đối KHÔNG lưu secret/password thô vào Markdown hay Git**). Nếu thiếu bất kỳ nhóm nào → `qa-chief` **dừng lại hỏi con người gom 1 lần**, rồi lưu lại vào `CONTEXT.md` / `DATA.md` (để các ticket sau tái sử dụng) trước khi sang Stage 01.
3. **Bước 2 — Nạp đúng Load Order**:
   - `CONTEXT.md` → Xác định Environments, Sources of Truth và Read-Only Data Allowlist (`RO-*`).
   - `RULES.md` (cấp dự án) → Nạp guardrails đặc thù và Standing Approvals (khi xung đột với luật chung, **luật chặt hơn luôn thắng**).
   - `KNOWLEDGE.md` → Nạp các sự thật `ACTIVE`; đánh dấu cảnh báo ngay mọi mục `EXPIRED`.
   - `DATA.md` → Nạp trước khi thiết kế dữ liệu hoặc thực thi test trên `staging`.
   - `OPEN-QUESTIONS.md` & `HISTORY.md` → Nạp câu hỏi mở và bài học hồi quy liên quan.
4. **Bước 3 — Cô lập chéo dự án**: Không bao giờ mang tri thức, tài khoản hay kết luận từ dự án `A` (ví dụ `MiniShop`) sang dự án `B` (ví dụ `Wallet ABC`).

---

## §3. Execution Modes & 4-Stage Routing Table (`Fast-Track` vs `Full`)

Cấu hình máy đọc (machine-readable) nằm tại [config/agent-routing.json](./config/agent-routing.json). Để tránh quy trình cồng kềnh cho ticket nhỏ mà vẫn giữ rào chắn chặt cho tính năng rủi ro cao, `qa-chief` chọn 1 trong 2 chế độ:

- **`fast-track` (Mặc định ~70% ticket hằng ngày — bug fix, thay đổi UI/API nhỏ)**: Chạy gọn `01 → 02 → 03` (bỏ qua `04-debrief`), chỉ gọi **3 agents** (`qa-chief` + `qa-executor` + `qa-verifier`). Tự động nâng cấp lên `full` nếu gặp bug `Critical/High`, test flaky cần RCA, hoặc phát hiện xung đột bằng chứng.
- **`full` (Epics, Payment/Money Math, Auth/RBAC, DB Migration, AI/LLM như `MiniShop SupportBot`, Release lớn)**: Chạy đủ `01 → 02 → 03 → 04` với đủ **5 agents** (thêm `qa-reviewer-debugger` & `qa-reporter`).

| Stage | Artifact (`tickets/<ID>/`) | Modes | Single-Writer | Skills Used | Independent Check / Support |
| :---: | :--- | :---: | :--- | :--- | :--- |
| **`01-analyze-and-design`** | `01-plan-and-cases.md` *(+ optional `01-test-cases.csv` UTF-8 BOM)* | `fast-track`, `full` | `qa-executor` | [`run-ticket`](./skills/run-ticket/SKILL.md), [`spec-refinement`](./skills/spec-refinement/SKILL.md), [`test-case-design`](./skills/test-case-design/SKILL.md) | `qa-reviewer-debugger` (khi spec mâu thuẫn/rủi ro cao) + **Batched Human Gate 1** (duyệt qua Markdown hoặc Excel/Google Sheets bằng `qa-gate.mjs export-csv`) |
| **`02-execute-and-audit`** | `02-execution-evidence.md` *(+ HTML Bug Artifacts `bugs/BUG-XX.html`)* | `fast-track`, `full` | `qa-executor` | [`api-testing`](./skills/api-testing/SKILL.md), [`db-testing`](./skills/db-testing/SKILL.md), [`web-e2e-testing`](./skills/web-e2e-testing/SKILL.md), [`ai-system-testing`](./skills/ai-system-testing/SKILL.md), [`pr-review-qa`](./skills/pr-review-qa/SKILL.md), [`root-cause-debug`](./skills/root-cause-debug/SKILL.md), [`bug-reporting`](./skills/bug-reporting/SKILL.md) | `qa-reviewer-debugger` (Bug Confirmation Gate khi `FAIL`, Two-Pass PR Audit, SRE RCA) + **Human Jira Gate** trước khi push/comment Jira |
| **`03-verify-and-report`** | `03-verdict-report.md` | `fast-track`, `full` | `qa-verifier` → `qa-reporter` | [`api-testing`](./skills/api-testing/SKILL.md), [`db-testing`](./skills/db-testing/SKILL.md), [`web-e2e-testing`](./skills/web-e2e-testing/SKILL.md), [`ai-system-testing`](./skills/ai-system-testing/SKILL.md), [`test-reporting`](./skills/test-reporting/SKILL.md) | `qa-verifier` khóa Verdict & metrics trước → `qa-reporter` soạn draft sau → **Human Gate 2** |
| **`04-debrief`** *(optional)* | `04-debrief.md` | `full` *(chỉ khi có bài học mới)* | `qa-reporter` | [`knowledge-debrief`](./skills/knowledge-debrief/SKILL.md) | **Human Gate 3** duyệt trước khi ghi `HISTORY.md` / `KNOWLEDGE.md` / `RULES.md` |

---

## §4. 3-Tier Model Strategy (Chiến lược Phân tầng Model & Leo thang Tầng)

Phân bổ năng lực suy luận hợp lý để tối ưu tốc độ/chi phí hằng ngày mà vẫn đảm bảo độ sắc bén khi đụng rủi ro cao:

| Tier | Agents Assigned | Claude Code | OpenAI Codex | Google Antigravity | Guardrail & Escalation Policy |
| :---: | :--- | :--- | :--- | :--- | :--- |
| **`light`** | `qa-reporter` *(Stage 03 Reporting)* | Haiku | Mini / Low-reasoning | Flash | **CẤM** shell, DB, external connector — chỉ định dạng từ nguồn đã được `qa-verifier` khóa |
| **`standard`** | `qa-executor`, `qa-verifier` *(default)*, `qa-reporter` *(Stage 04 Debrief)* | Sonnet | Codex Standard | Pro | Tuân thủ Single-Writer, Allowlist và Human Gates; `qa-verifier` chạy ở phiên cô lập; khi `qa-executor` gặp `OPEN QUESTION` → **bắt buộc escalate về `qa-chief` trước** |
| **`heavy`** | `qa-chief`, `qa-reviewer-debugger`, `qa-verifier` *(escalated)* | Opus | Codex High / Deep-reasoning | Pro Thinking / High | `qa-chief` chạy model tầng cao nhất để điều phối, chọn `fast-track`/`full` và triage `OPEN QUESTION` từ `qa-executor` (**chỉ trả lời khi trích dẫn được nguồn đã xác nhận**, tuyệt đối không suy diễn — chưa chắc thì gom lên **Batched Human Gate 1**); `qa-verifier` tự động nâng `standard → heavy` khi tranh chấp bằng chứng, nghi phantom test, hoặc chạm Payment/Auth/AI Safety |

---

## §5. Human Decision Gates & Standing Approvals (3 Cổng Quyết định Gom nhóm)

Để không làm phiền kỹ sư QA ở mọi thao tác nhỏ, hệ thống tách bạch `AUTO-APPROVED` với đúng **3 Batched Human Gates**:

1. **Standing Approvals (`AUTO-APPROVED`)**: Đọc workspace, đọc `git diff`, chạy lệnh thuộc Read-Only Allowlist (`RO-*`), chạy test cục bộ (`local`), chạy `node scripts/qa-gate.mjs`, và tạo file nháp `status: DRAFT` trong `tickets/<ID>/`.
2. **3 Cổng Bắt buộc Con người Quyết định (`HUMAN GATES`)**:
   - **Batched Human Gate 1 (Cuối Stage 01)**: Chốt toàn bộ `OPEN QUESTION`, khóa `Confirmed Scope (N)`, duyệt `Automation Decision` (`Reuse/Automate/Manual/Deferred`), và phê duyệt kế hoạch ghi dữ liệu / Snapshot trên `staging`.
   - **Human Gate 2 (Cuối Stage 03)**: Release Sign-Off (Go/No-Go), duyệt đăng báo cáo ra Jira/GitHub PR/Slack, và kích hoạt **Cleanup + Restore & Re-read** sau khi `qa-verifier` đã khóa kết quả.
   - **Human Gate 3 (Cuối Stage 04 — *Optional*)**: Duyệt từng mục đề xuất vào `HISTORY.md`, `KNOWLEDGE.md` (đủ `Expiry`), `RULES.md`, và Golden-Ticket Eval.
3. **Production Hard Stop**: Mọi thao tác chạm `production` ngoài lệnh đọc đã có phê duyệt tường minh đều bị từ chối mặc định.

---

## §6. Shared State Protection (Bảo vệ Trạng thái Dùng chung)

Mỗi khi kiểm thử cần thay đổi cấu hình dùng chung trên `staging` (feature flag, flash sale quota, rate limit), `qa-chief` bắt buộc thực thi đủ **5 bước bất biến**:

```mermaid
flowchart LR
    P["1. Precheck (Health + Build SHA + Lock)"] --> S["2. Snapshot (Lưu giá trị gốc)"]
    S --> T["3. Time-Box (Đặt hạn <= 15m + Thực thi)"]
    T --> V["4. Independent Verify (Trước khi dọn)"]
    V --> R["5. Restore & Re-read (Khôi phục + Đọc lại xác nhận)"]
```

- Hết hạn `Time-Box` mà chưa xong → dừng test, lưu hiện trạng và khôi phục ngay để không chặn đội phát triển.
- Bước `Restore` chỉ hoàn tất khi có bằng chứng **`Re-read`** đọc lại trực tiếp từ API/DB xác nhận giá trị khớp 100% với bản `Snapshot`.

---

## §7. Evidence Integrity, Read-Only Allowlist & Executable Gate CLI

1. **Evidence Before Cleanup**: Tuyệt đối không xóa đơn hàng test, hủy mã voucher, hay chạy teardown tiêu hủy bản ghi trước khi `qa-verifier` hoàn tất Stage 03. Nếu automation có teardown, bắt buộc lưu đủ raw artifact (HTTP trace, SQL read-only snapshot, Playwright trace zip, AI eval JSONL) trước khi teardown chạy. Bằng chứng bị xóa sớm → tự động hạ thành `UNVERIFIED`.
2. **Strict Read-Only Allowlist (`RO-*`)**: `qa-verifier` và `qa-reviewer-debugger` chỉ được chạy các mẫu lệnh nằm trong mục `Read-Only Data Commands Allowlist` của `CONTEXT.md`. Mọi truy vấn ghi (`INSERT`, `UPDATE`, `DELETE`, `DROP`, `ALTER`, `TRUNCATE`) đều bị cấm cứng.
3. **Anti-Drift Anchoring**: Mọi bằng chứng và nhận xét kiểm toán phải neo theo **`Case ID` (`TC-01`), tên hàm/test title, `record_id`, `build_sha`, hoặc trích dẫn nguyên văn** — cấm dùng số dòng tĩnh dễ trượt sau chỉnh sửa.
4. **Executable Quality Gate (`scripts/qa-gate.mjs`)**: Trước khi chốt Gate 1, Gate 2 hoặc Gate 3, chạy các lệnh kiểm tra cơ học tự động (zero external dependencies):
   ```bash
   node scripts/qa-gate.mjs check-routing
   node scripts/qa-gate.mjs check-separation --producer-session sess-exec-01 --verifier-session sess-ver-02 --producer-agent qa-executor --verifier-agent qa-verifier
   node scripts/qa-gate.mjs check-coverage --n 18 --d 18 --a 12 --v 16 --va 12 --verdict "READY WITH RISKS"
   node scripts/qa-gate.mjs check-knowledge workspace-template/KNOWLEDGE.md
   node scripts/qa-gate.mjs export-csv <path-to-01-plan-and-cases.md> --out 01-test-cases.csv
   ```
   Cổng CLI xác thực cấu trúc `agent-routing.json`, frontmatter của 5 agents & 12 skills, tách phiên Producer/Verifier (`SELF_REVIEW` guard), bất biến toán học của bộ chỉ số `D/N · A/N · V/N · VA/A`, và hạn sử dụng `Expiry` trong `KNOWLEDGE.md`.

---

## §8. Worker Tool Boundaries & Single-Writer Lock

- **Single-Writer Lock**: Tại mỗi thời điểm, mỗi file stage (`01-plan-and-cases.md` đến `04-debrief.md`) chỉ có **1 tác giả duy nhất** giữ quyền ghi theo [config/agent-routing.json](./config/agent-routing.json). Riêng `03-verdict-report.md` tuân theo chuyển giao tuần tự cứng: `qa-verifier` ghi và khóa phần Verdict trước → `qa-reporter` chỉ nối thêm phần Audience Report phía sau mà không sửa phần đã khóa.
- **Least-Privilege Tooling**:
  - `qa-reporter` (`read-only-plus-draft`): không có quyền shell, DB, hay external connector.
  - `qa-verifier` & `qa-reviewer-debugger`: `strict-read-only` đối với code và môi trường.
  - `qa-executor`: chỉ sửa mã test trong repo; cấm sửa mã production để "ép test xanh".

---

## §9. Learning Loop (`KNOWLEDGE.md` vs `RULES.md` vs Golden-Ticket Eval)

Stage `04-debrief` (tùy chọn) phân tách rõ 3 đích lưu trữ tri thức:

| Target Asset | Lưu trữ gì? | Có `Expiry`? | Yêu cầu bắt buộc khi `qa-reporter` đề xuất |
| :--- | :--- | :---: | :--- |
| **`KNOWLEDGE.md`** | Sự thật thực nghiệm về hành vi hệ thống (rate limit, hold TTL, lịch sync vector index `SupportBot`) | **BẮT BUỘC** (30–90 ngày) | Đủ 3 trường: `Source`, `Re-verify Method`, `Expiry`. Quá hạn → tự chuyển `EXPIRED`, cấm tin mặc định |
| **`RULES.md`** | Nguyên tắc vận hành dài hạn, checklist chống tái diễn lỗi, rào chắn an toàn | **Vĩnh viễn** | Phải được con người duyệt qua **Human Gate 3** |
| **Golden-Ticket Eval** | Mẫu test/eval hồi quy cho các bug tinh vi hoặc ca đánh giá AI (`MiniShop SupportBot`) | Gắn phiên bản bộ eval | Có input chuẩn, expected oracle/rubric, và lý do phòng chống hồi quy |

---

## §10. Test Scope Discipline (`CONFIRMED` / `INFERRED` / `OPEN QUESTION`)

Mọi yêu cầu nghiệp vụ và test case trong `01-plan-and-cases.md` bắt buộc gắn đúng 1 trong 3 nhãn:

- **`CONFIRMED`**: Có nguồn sự thật rõ ràng (Approved PRD, OpenAPI, Source Code). Đây là nền tảng tạo nên mẫu số **`N` (Confirmed Scope)** và tiêu chí Pass/Fail chính thức.
- **`INFERRED`**: Suy luận hợp lý từ quy ước hệ thống hoặc mục `ACTIVE` trong `KNOWLEDGE.md`. Phải ghi chú rõ là giả định và đưa vào Batched Human Gate 1 khi rủi ro `>= Medium`.
- **`OPEN QUESTION`**: Thiếu đặc tả hoặc mâu thuẫn giữa tài liệu và code. Bắt buộc ghi vào `OPEN-QUESTIONS.md` kèm `Recommended Default`, `Risk if Wrong`, `Owner`, và `Target Date` — **tuyệt đối không tự bịa Expected Result**.

---

## §11. Honest Coverage Contract (`D/N`, `A/N`, `V/N`, `VA/A` + Separate Execution Counts)

> [!CAUTION]
> **Cấm tuyệt đối báo cáo kiểu "100% Passed!" gây ảo giác an toàn.** Đây là **Nguồn sự thật duy nhất (Single Source of Truth)** cho bộ chỉ số kiểm thử trong toàn bộ QA Agent Kit. Mọi tổng kết ở Stage 03 (`03-verdict-report.md`), Stage 04 (`04-debrief.md`), và `HISTORY.md` bắt buộc tách bạch **Honest Coverage Metrics** khỏi **Raw Execution Outcomes**:

### 11.1. Honest Coverage Metrics (4 chỉ số bắt buộc khóa bởi `qa-verifier`)

| Metric | Công thức chuẩn | Ý nghĩa quản trị chất lượng & rủi ro |
| :---: | :--- | :--- |
| **`D/N`** | **Designed / Confirmed Scope (`N`)** | Tỷ lệ phạm vi đã xác nhận (`N`) có thiết kế test case rõ ràng (ISTQB + Traceability Matrix) |
| **`A/N`** | **Automated / Confirmed Scope (`N`)** | Tỷ lệ phạm vi đã được phủ bằng test automation thật (loại trừ phantom test / fake-green) |
| **`V/N`** | **Verified / Confirmed Scope (`N`)** | Tỷ lệ phạm vi đã được `qa-verifier` kiểm chứng độc lập bằng bằng chứng gốc (manual + automated hợp lệ) |
| **`VA/A`** | **Verified-by-Automation / Automated (`A`)** | Độ tin cậy thực tế của bộ automation: bao nhiêu ca automation trong tổng số `A` thực sự vượt qua kiểm toán độc lập (không fake-green, đúng `build_sha`, đủ trace) |

### 11.2. Raw Execution Counts (Bắt buộc trình bày tách rời)

Song song với 4 chỉ số trên, luôn công khai nguyên trạng số ca theo trạng thái thực thi thực tế:
- **`PASS`** | **`FAIL`** | **`FLAKY`** | **`BLOCKED`** | **`NOT RUN`**

### 11.3. Luật Chống Ảo giác Số liệu
1. Không bao giờ suy diễn `A/N = 100%` đồng nghĩa `V/N = 100%`: nếu automation có assertion rỗng (`phantom test`), `VA/A` sẽ sụt xuống `< 100%` và kéo `V/N` giảm theo.
2. Khi `V < N`, `qa-verifier` không được cấp verdict `PASS` toàn diện (tối đa `PARTIAL`) và `qa-reporter` bắt buộc đặt danh sách từng `Case ID` bị `FAIL` / `BLOCKED` / `UNVERIFIED` ngay trên **Màn hình 1**.
3. Mọi bất biến toán học (`D <= N` hoặc giải trình ca phát sinh ngoài scope, `A <= D`, `VA <= A`, `V <= N`) phải vượt qua kiểm tra cơ học của `scripts/qa-gate.mjs`.
