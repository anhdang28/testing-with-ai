# Testing with AI — Cross-Tool QA Agent Kit, Skills & Executable Quality Gates

> **Use AI to test software faster — without falling for self-review bias, phantom tests, or fake "100% Passed" reports.**  
> Bộ **QA Agent Kit** chuẩn thực chiến cho **QA Engineer** áp dụng **ISTQB CTFL v4.0.1 + ISTQB CT-GenAI v1.1 + AI SDLC**, chạy thống nhất trên **Claude Code**, **OpenAI Codex**, và **Google Antigravity**.

[![Verify & Test](https://github.com/anhdang28/testing-with-ai/actions/workflows/verify.yml/badge.svg)](https://github.com/anhdang28/testing-with-ai/actions/workflows/verify.yml)
![ISTQB Alignment](https://img.shields.io/badge/ISTQB-CTFL_v4.0.1_%2B_CT--GenAI_v1.1-2563EB)
![QA Agent Kit](https://img.shields.io/badge/QA_Agent_Kit-5_Agents_%7C_4_Stages_%7C_12_Skills-7C3AED)
![Visual Maps](https://img.shields.io/badge/Visual_Maps-Hero_%2B_5_SVG_Maps-0D9488)
![Cross Tool](https://img.shields.io/badge/Tools-Claude_Code_%7C_Codex_%7C_Antigravity-0EA5E9)
![Node.js 22+](https://img.shields.io/badge/Gate_CLI-Node.js_22%2B_Zero_Deps-2EAD33)

![Testing with AI Multi-Agent QA Engineering, Independent Verification and Quality Gate Banner](./assets/hero-testing-with-ai-banner.jpg)

---

## 1. Tại sao cần repo riêng về **Testing with AI**?

Trong thực tế áp dụng AI cho kiểm thử phần mềm, có hai bài toán khác hẳn nhau theo chuẩn ISTQB:
- **Testing with AI (`testing-with-ai` — repo này):** Cách tổ chức AI thành một **đội ngũ QA có kỷ luật** (Multi-Agent, Modular Skills, Human Gates, Independent Verification, Honest Metrics, HTML Bug Reporting, Executable CLI Gates) để áp dụng ngay vào dự án hằng ngày.
- **Testing AI Systems ([anhdang28/AI-testing](https://github.com/anhdang28/AI-testing)):** Giáo trình ôn thi **ISTQB CT-AI v2.0** (7 chương, 2 đề thi thử 40 câu), kiểm thử hệ thống ML/LLM/RAG (Red Teaming, Metamorphic Testing, Drift) và dự án E2E Demo SQLite.

Repo **`testing-with-ai`** được thiết kế **tinh gọn, cắm-là-chạy (plug-and-play)** để mọi QA team có thể clone về, mở slide demo 15 phút cho team, và áp dụng ngay trong sprint hiện tại.

---

## Bản đồ Kiến trúc & Hình ảnh Minh họa (Visual Maps)

![Bản đồ 5 Core Agents, 4 Stages và 3 Human Gates](./assets/map-01-five-agents-and-four-stages-flow.svg)

| Bản đồ trực quan (`assets/`) | Phạm vi minh họa | Xem trực tiếp trong tài liệu |
| :--- | :--- | :--- |
| **[map-01-five-agents-and-four-stages-flow.svg](./assets/map-01-five-agents-and-four-stages-flow.svg)** | **5 Core Agents** (`Heavy`/`Standard`/`Light`), **4 Stages (`Fast-Track` vs `Full`)** & **3 Human Gates** | [README.md](./README.md) · [RULES.md](./RULES.md) |
| **[map-02-separation-of-duties-and-anti-bias.svg](./assets/map-02-separation-of-duties-and-anti-bias.svg)** | Chống **Self-Review Bias & Phantom Tests** bằng phiên cô lập `qa-verifier` + Bug Confirmation Gate | [docs/01-testing-with-ai-principles.md](./docs/01-testing-with-ai-principles.md) |
| **[map-03-honest-metrics-and-qa-gate-cli.svg](./assets/map-03-honest-metrics-and-qa-gate-cli.svg)** | 4 tỷ lệ trung thực **`D/N · A/N · V/N · VA/A`**, luật khóa Verdict & **6 lệnh `scripts/qa-gate.mjs`** | [docs/01-testing-with-ai-principles.md](./docs/01-testing-with-ai-principles.md) |
| **[map-04-twelve-modular-skills-and-cross-tool.svg](./assets/map-04-twelve-modular-skills-and-cross-tool.svg)** | Hệ sinh thái **12 Modular Skills** (4 nhóm) & cài đặt **Cross-Tool 1 lệnh** (Claude Code · Codex · Antigravity) | [docs/02-multi-tool-setup.md](./docs/02-multi-tool-setup.md) |
| **[map-05-testing-with-ai-best-practices-and-interview.svg](./assets/map-05-testing-with-ai-best-practices-and-interview.svg)** | **10 Best Practices**, **Top 20 Câu hỏi Phỏng vấn Testing with AI (3 cấp độ)** & ranh giới `testing-with-ai` vs `AI-testing` | [docs/03-best-practices-and-interview-qa.md](./docs/03-best-practices-and-interview-qa.md) |

---

## 2. Kiến trúc 5 Core Agents · 4 Stages (`Fast-Track` vs `Full`) · 12 Modular Skills

```mermaid
flowchart TD
    USER["QA Engineer / Ticket or PR Request"] --> CHIEF["qa-chief (Orchestrator - Heavy Tier)"]
    CHIEF -->|"Step 0: Route via INDEX.md + Intake Missing Links/Repo/.env"| WS["Project Workspace (CONTEXT / RULES / KNOWLEDGE / DATA)"]
    CHIEF --> MODE{"Choose Execution Mode"}

    MODE -->|"fast-track (~70% Everyday Tickets)"| S1["Stage 01: 01-analyze-and-design (qa-executor -> .md + .csv)"]
    MODE -->|"full (Payment / Auth / Migration / AI / Epic)"| S1

    S1 -->|"OPEN QUESTION -> qa-chief triage (Zero Guessing)"| G1{"Batched Human Gate 1: Scope N + OQs + Staging Plan"}
    G1 -->|"Changes Requested"| S1
    G1 -->|"APPROVED"| S2["Stage 02: 02-execute-and-audit (Parallel PAR-* + SERIAL-SHARED)"]

    S2 -.->|"On FAIL: Immediate Bug Confirmation Gate + PR Audit / RCA"| REV["qa-reviewer-debugger (Heavy Tier - Strict Read-Only)"]
    REV -.->|"CONFIRMED Product Bug -> BUG-XX.html + Human Jira Gate"| S2

    S2 -->|"Raw Evidence (NO Early Cleanup)"| VER["Stage 03a: qa-verifier (Isolated Session - Std -> Heavy)"]
    VER -->|"Verdict = FAIL"| CHIEF
    VER -->|"Locked Verdict + D/N, A/N, V/N, VA/A"| REP["Stage 03b: qa-reporter (Light Tier - Zero Shell -> Screen-1 Risk-First)"]
    REP -->|"03-verdict-report.md + Optional AI SDLC PR Draft"| G2{"Human Gate 2: Sign-Off + GitHub PR + Cleanup/Restore"}

    G2 -->|"Fast-Track Done"| DONE_FT["Ticket Closed + Env Restored & Re-read"]
    G2 -->|"Full Mode & New Facts/Rules"| S4["Stage 04 (Optional): qa-reporter (Standard Tier -> 04-debrief.md)"]
    S4 -->|"HISTORY / KNOWLEDGE (Expiry) / RULES / Golden Eval"| G3{"Human Gate 3: Approve Long-Term Memory"}
    G3 -->|"APPROVED"| WS
```

### 2.1. 5 Core Agents (`./agents/`)

| # | Agent | Role Type | Model Tier | Access Level | Trách nhiệm cốt lõi | Charter |
| :---: | :--- | :--- | :---: | :--- | :--- | :--- |
| 1 | **`qa-chief`** | Orchestrator | `heavy` | `coordinator` | Bước 0 Pre-Flight Intake (hỏi & lưu links/repo/`.env` path), triage `OPEN QUESTION` (`executor → chief → Human`, cấm suy diễn), chọn `fast-track`/`full`, 3 Human Gates, thực thi Jira/GitHub PR sau khi Human duyệt | [qa-chief.md](./agents/qa-chief.md) |
| 2 | **`qa-executor`** | Producer | `standard` | `workspace-and-repo-write-controlled-env` | Shift-Left Spec Refinement, thiết kế test ISTQB, xuất `01-test-cases.csv` (Excel/Sheets), chia nhóm chạy song song `PAR-*` vs `SERIAL-SHARED`, đổi Layer-1 `Exec Status`, lưu raw evidence & xuất HTML Bug Report | [qa-executor.md](./agents/qa-executor.md) |
| 3 | **`qa-reviewer-debugger`** | Specialist-Advisor | `heavy` | `strict-read-only` | Cổng xác nhận `CONFIRMED Product Bug` chống spam bug giả, Two-Pass Adversarial PR Review săn phantom test, SRE Multi-Hypothesis RCA & tư vấn Go/No-Go | [qa-reviewer-debugger.md](./agents/qa-reviewer-debugger.md) |
| 4 | **`qa-verifier`** | Independent Checker | `standard` *(nâng `heavy`)* | `strict-read-only` | **Phiên cô lập tuyệt đối** với `qa-executor`; đọc thẳng nguồn gốc theo `Case ID`, đổi Layer-2 `Verify Status`, khóa `Verdict` & `D/N · A/N · V/N · VA/A` | [qa-verifier.md](./agents/qa-verifier.md) |
| 5 | **`qa-reporter`** | Communicator-Curator | `light` *(report)* / `standard` *(debrief)* | `read-only-plus-draft` | **ZERO** shell/DB/connector; soạn báo cáo Screen-1 Risk-First + cặp AI SDLC (`test-plan.md` & `qa-report.md` + Checklist 6 điểm) và đề xuất Stage 04 Debrief | [qa-reporter.md](./agents/qa-reporter.md) |

### 2.2. 12 Modular Skills (`./skills/`)

| # | Skill | Primary Consumers | Trọng tâm | File |
| :---: | :--- | :--- | :--- | :--- |
| 1 | **`run-ticket`** | `qa-chief`, `qa-executor` | Điều phối vòng đời 4 Stage (`fast-track` vs `full`), Bước 0 Intake & Resumable `RUN.md` | [SKILL.md](./skills/run-ticket/SKILL.md) |
| 2 | **`spec-refinement`** | `qa-executor`, `qa-verifier`, `qa-reviewer-debugger` | Phân rã PRD/Spec/Diff, gắn nhãn `CONFIRMED` / `INFERRED` / `OPEN QUESTION` | [SKILL.md](./skills/spec-refinement/SKILL.md) |
| 3 | **`test-case-design`** | `qa-executor`, `qa-verifier`, `qa-reviewer-debugger` | Thiết kế test ISTQB (EP, BVA, Decision Table, State Transition), RTM & xuất CSV | [SKILL.md](./skills/test-case-design/SKILL.md) |
| 4 | **`api-testing`** | `qa-executor`, `qa-verifier`, `qa-reviewer-debugger` | Contract REST/GraphQL, schema, Auth/RBAC, idempotency, webhook retry & negative payloads | [SKILL.md](./skills/api-testing/SKILL.md) |
| 5 | **`db-testing`** | `qa-executor`, `qa-verifier`, `qa-reviewer-debugger` | ACID/locking (`SELECT ... FOR UPDATE`), làm tròn tiền tệ & truy vấn read-only `RO-*` | [SKILL.md](./skills/db-testing/SKILL.md) |
| 6 | **`web-e2e-testing`** | `qa-executor`, `qa-verifier` | Playwright chuẩn sản xuất: semantic locators, web-first assertions, trace zip, zero `waitForTimeout` | [SKILL.md](./skills/web-e2e-testing/SKILL.md) |
| 7 | **`ai-system-testing`** | `qa-executor`, `qa-verifier`, `qa-reviewer-debugger` | Golden evals, groundedness, prompt injection, PII refusal & drift cho tính năng LLM/RAG | [SKILL.md](./skills/ai-system-testing/SKILL.md) |
| 8 | **`pr-review-qa`** | `qa-reviewer-debugger` | Two-Pass Adversarial PR Review săn race condition, trust boundary & phantom tests | [SKILL.md](./skills/pr-review-qa/SKILL.md) |
| 9 | **`root-cause-debug`** | `qa-reviewer-debugger` | Điều tra lỗi chuẩn SRE: timestamped timeline + 2–3 giả thuyết cạnh tranh có phép thử loại trừ | [SKILL.md](./skills/root-cause-debug/SKILL.md) |
| 10 | **`bug-reporting`** | `qa-executor`, `qa-reviewer-debugger`, `qa-reporter` | Xác nhận bug thật qua reviewer, xuất **HTML Defect Report chuẩn ISTQB** kèm ảnh/data & Human Jira Gate | [SKILL.md](./skills/bug-reporting/SKILL.md) |
| 11 | **`test-reporting`** | `qa-reporter` | Báo cáo Screen-1 Risk-First (`D/N · A/N · V/N · VA/A`) + AI SDLC GitHub PR Delivery | [SKILL.md](./skills/test-reporting/SKILL.md) |
| 12 | **`knowledge-debrief`** | `qa-reporter` | Đúc kết Stage 04: `KNOWLEDGE.md` (có `Expiry`), `RULES.md`, `HISTORY.md` & Golden Eval | [SKILL.md](./skills/knowledge-debrief/SKILL.md) |

---

## 3. Bộ Tài Liệu Demo 15 Phút & Hướng Dẫn Thực Chiến (`./docs/`)

| Tài liệu | Mục đích sử dụng |
| :--- | :--- |
| **[docs/demo-15min-slides.html](./docs/demo-15min-slides.html)** *(+ [PDF](./docs/demo-15min-slides.pdf))* | **Slide chia sẻ 15 phút cho Team Dev (11 slides 16:9)** — 4 lỗi test xanh giả thật, góc nhìn bổ trợ Dev & QA, 5 Agents, 12 Skills, bản đồ chặng + 3 vòng lặp SVG & kết quả chạy thử MiniShop; kèm **PDF 11 trang** |
| **[docs/demo-15min-speaker-script.md](./docs/demo-15min-speaker-script.md)** | Kịch bản thuyết trình theo từng phút và bảng trả lời 7 câu hỏi khó từ team |
| **[skills/bug-reporting/references/istqb-bug-report-template.html](./skills/bug-reporting/references/istqb-bug-report-template.html)** | **Mẫu HTML Bug Report chuẩn ISTQB CTFL v4.0.1** mở trực tiếp trên trình duyệt (đủ 11 khối, RCA, Evidence Gallery, nút Copy Jira) |
| **[docs/01-testing-with-ai-principles.md](./docs/01-testing-with-ai-principles.md)** | 7 nguyên lý cốt lõi của Testing with AI theo **ISTQB CT-GenAI v1.1** (chống Hallucination, Automation Bias, Phantom Tests) |
| **[docs/02-multi-tool-setup.md](./docs/02-multi-tool-setup.md)** | Hướng dẫn cài đặt 1 lệnh với `scripts/init-workspace.mjs` cho **Claude Code (`CLAUDE.md`)**, **OpenAI Codex (`AGENTS.md`)**, và **Google Antigravity (`GEMINI.md`)** |
| **[docs/03-best-practices-and-interview-qa.md](./docs/03-best-practices-and-interview-qa.md)** | **10 Best Practices Testing with AI (Do vs Don't)** & **Top 20 Câu hỏi Phỏng vấn AI-Assisted QA Engineering** (3 cấp độ kèm dẫn chứng code thật từ `qa-gate.mjs`) |
| **[RULES.md](./RULES.md)** | Hiến pháp vận hành tinh gọn (Single Source of Truth) dùng chung cho mọi công cụ AI |
| **[workspace-template/](./workspace-template/PROJECT.md)** | Bộ khung tinh gọn 3 file lõi (`PROJECT.md`, `KNOWLEDGE.md`, `LOG.md` + `TICKET-TEMPLATE.md`), khởi tạo 1 lệnh bằng `init-workspace.mjs` |

---

## 4. Chạy Kiểm Chứng & Gate CLI Ngay (`Node.js 22+`, Zero External Dependencies)

```bash
# 1. Chạy toàn bộ bộ kiểm định cấu trúc (links, Mermaid, frontmatter, sanitization) + 21/21 Gate CLI tests
npm test

# 2. Khởi tạo Project Workspace mới trong 1 lệnh (tạo PROJECT.md, KNOWLEDGE.md, LOG.md, TICKET-TEMPLATE.md)
node scripts/init-workspace.mjs --project minishop --dir /tmp/qa-workspace-minishop --tool antigravity

# 3. Kiểm tra tính toàn vẹn của 5 Agents · 4 Stages · 12 Skills
node scripts/qa-gate.mjs check-routing

# 4. Kiểm toán trực tiếp thư mục ticket thật (đọc 01/02/03, kiểm tra file evidence trên đĩa, JSONL, separation & coverage)
node scripts/qa-gate.mjs audit-ticket <path-to-tickets/TICKET-ID>

# 5. Chặn lỗi tự làm tự chấm (SELF_REVIEW) & bất biến Honest Coverage (D/N, A/N, V/N, VA/A)
node scripts/qa-gate.mjs check-separation \
  --producer-session sess-exec-204 --verifier-session sess-verify-204 \
  --producer-agent qa-executor --verifier-agent qa-verifier
node scripts/qa-gate.mjs check-coverage \
  --n 18 --d 18 --a 12 --v 16 --va 12 --verdict "READY WITH RISKS"

# 6. Quét hạn sử dụng (Expiry) của KNOWLEDGE.md & xuất CSV chống Formula Injection cho Excel/Sheets
node scripts/qa-gate.mjs check-knowledge workspace-template/KNOWLEDGE.md --date 2026-04-01
node scripts/qa-gate.mjs export-csv workspace-template/TICKET-TEMPLATE.md /tmp/01-test-cases.csv
```

---

## 5. Tuyên bố Dữ liệu & Bảo mật

> [!NOTE]
> Toàn bộ tài liệu, mẫu workspace, báo cáo HTML và kịch bản ví dụ trong repository công khai này sử dụng hoàn toàn **miền dữ liệu mô phỏng (`MiniShop ↔ Wallet ABC` & `MiniShop SupportBot`)**. Không chứa dữ liệu dự án thật, URL nội bộ, hay bất kỳ mật khẩu/token nào.
