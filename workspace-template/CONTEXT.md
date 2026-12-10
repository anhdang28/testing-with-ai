# Project Context & Sources of Truth (`CONTEXT.md`)

> [!NOTE]
> File này khai báo toàn bộ bản đồ kỹ thuật của một dự án (ví dụ minh họa: `MiniShop`). Mọi agent trước khi phân tích spec, viết automation hay kiểm tra bằng chứng đều phải dựa vào **Sources of Truth** và **Read-Only Data Allowlist** được quy định tại đây.

- **Project ID**: `minishop`
- **Domain**: E-commerce Checkout, Promotions & AI Support Assistant (`MiniShop SupportBot`)
- **Primary Owner (QA Lead)**: `<qa-lead-handle>`
- **Last Verified**: `2026-04-01`

---

## 0. Step 0 — Pre-Flight Resource Onboarding Checklist (`qa-chief`)

> [!IMPORTANT]
> Trước khi bắt đầu Stage 01, `qa-chief` kiểm tra bảng này. Nếu thiếu mục bắt buộc → dừng hỏi Human gom 1 lần rồi lưu lại tại đây để tái sử dụng cho các ticket sau.

| Resource Type | Link / Local Path (Placeholder) | Branch / Revision | Status |
| :--- | :--- | :--- | :---: |
| **PRD / Spec / Wiki** | `https://docs.minishop.example/specs/checkout-v2` | `rev-2026-04-01` | `READY` |
| **Figma / UI Design** | `https://figma.minishop.example/file/checkout-ui` | `v2.4` | `READY` |
| **OpenAPI / Contract** | `repo://minishop-backend/docs/openapi.yaml` | `main` | `READY` |
| **Backend / Frontend Repos** | `repo://minishop-backend`, `repo://minishop-web` | `main` | `READY` |
| **Jira / Issue Tracker Key** | `MS` *(ví dụ `MS-204`)* | — | `READY` |
| **Local `.env` Reference** | Xem bảng `.env` tại [DATA.md](./DATA.md) *(0 secret thô trong Git)* | — | `READY` |

---

## 1. Bản đồ môi trường (Environments)

| Environment | Base URL (Placeholder) | Purpose | Data Mutability | Shared State Risk | Allowed Agents |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `local` | `http://localhost:3000` | Dev/QA chạy test cô lập trên máy cục bộ | Full Write | Thấp | `qa-executor`, `qa-reviewer-debugger` (read-only) |
| `staging` | `https://staging.minishop.example` | Kiểm thử tích hợp, E2E, API contract & AI evals | Controlled Write (bắt buộc prefix `qa_`) | **Cao** (dùng chung toàn team) | `qa-executor`, `qa-verifier` (read-only), `qa-reviewer-debugger` (read-only) |
| `uat` | `https://uat.minishop.example` | Demo nghiệp vụ & UAT sign-off với Product | Restricted Write (chỉ sau Human Gate 1) | **Rất cao** | `qa-verifier` (read-only), `qa-executor` (khi có approval) |
| `production` | `https://minishop.example` | Hệ thống thật phục vụ khách hàng | **STRICT READ-ONLY / NO WRITE** | **Nghiêm trọng** | Chỉ `qa-reviewer-debugger` / `qa-verifier` dùng lệnh thuộc Read-Only Allowlist khi có duyệt |

> [!CAUTION]
> Tuyệt đối không chạy automation suite, load test, hoặc gửi request ghi dữ liệu (`POST/PUT/PATCH/DELETE`) vào `production`. Mọi hành động chạm `production` ngoài lệnh đọc đã duyệt đều bị chặn cứng.

---

## 2. Thứ tự ưu tiên Nguồn sự thật (Sources of Truth Hierarchy)

Khi tài liệu mâu thuẫn nhau, agent **phải** tuân theo thứ tự ưu tiên từ cao xuống thấp sau đây và ghi nhận mâu thuẫn vào [OPEN-QUESTIONS.md](./OPEN-QUESTIONS.md):

| Priority | Source | Location / Reference | Notes |
| :---: | :--- | :--- | :--- |
| **1** | Source Code & DB Migration (hành vi thực tế đang chạy) | `repo://minishop-backend`, `repo://minishop-web` | Dùng làm ground truth cho trạng thái hiện tại (As-Is) |
| **2** | Approved PRD / Ticket Acceptance Criteria | `tracker://MS-<id>` | Ground truth cho hành vi kỳ vọng (To-Be) khi đã có trạng thái `APPROVED` |
| **3** | OpenAPI / Contract Spec | `repo://minishop-backend/docs/openapi.yaml` | Chuẩn hóa schema request/response & status codes |
| **4** | Verified Project Knowledge | [KNOWLEDGE.md](./KNOWLEDGE.md) | Chỉ tin cậy các mục có trạng thái `ACTIVE` (chưa quá `Expiry`) |
| **5** | Chat / Verbal Notes | Slack/Meeting summaries | **Không bao giờ** coi là `CONFIRMED` nếu chưa cập nhật vào Ticket/PRD |

---

## 3. Read-Only Data Commands Allowlist

Để bảo vệ tính toàn vẹn dữ liệu và ngăn chặn tai nạn ghi đè, `qa-verifier`, `qa-reviewer-debugger` và các bước kiểm tra của `qa-executor` **chỉ được phép** thực thi các mẫu lệnh đọc nằm trong danh sách cho phép dưới đây (Allowlist).

### 3.1. Lệnh được phép (Allowed Read-Only Commands)

| ID | Category | Command / Query Pattern | Target Env | Purpose |
| :--- | :--- | :--- | :--- | :--- |
| `RO-01` | HTTP Health / Get | `curl -sS -X GET "$STAGING_API/v1/orders/<order_id>" -H "Authorization: Bearer $QA_RO_TOKEN"` | `staging`, `uat` | Xác minh trạng thái đơn hàng sau checkout |
| `RO-02` | DB Read-Only Replica | `psql "$STAGING_DB_RO_URL" -c "SELECT id, status, total_amount, discount_amount FROM orders WHERE id = '<order_id>';"` | `staging` | Đối chiếu tổng tiền & voucher trong DB |
| `RO-03` | Log Inspection | `kubectl logs deploy/checkout-svc -n staging --since=15m --tail=200` | `staging` | Truy vết lỗi 5xx / timeout cho `qa-reviewer-debugger` |
| `RO-04` | Feature Flag Inspect | `curl -sS -X GET "$STAGING_API/internal/flags/voucher_stacking"` | `staging` | Chụp snapshot shared config trước & sau test |
| `RO-05` | Git Diff & History | `git diff origin/main...HEAD --stat`, `git log -n 10 --oneline` | `local` | Phân tích diff cho `qa-executor`, `qa-reviewer-debugger` & `qa-verifier` |

### 3.2. Lệnh bị cấm cứng trong chế độ Read-Only (Forbidden Patterns)

- Bất kỳ câu SQL nào chứa `INSERT`, `UPDATE`, `DELETE`, `DROP`, `ALTER`, `TRUNCATE`, `GRANT`.
- Bất kỳ request HTTP nào mang method `POST`, `PUT`, `PATCH`, `DELETE` không nằm trong bước thực thi test đã có Human Gate 1.
- Lệnh tắt/bật feature flag, flush Redis cache (`FLUSHDB`, `FLUSHALL`), hoặc restart pod trên môi trường dùng chung khi chưa có quy trình **Shared State Protection** trong [RULES.md](./RULES.md).

---

## 4. Test Assets & Automation Repositories

| Asset Type | Path / Repo | Framework / Tool | Entry Command |
| :--- | :--- | :--- | :--- |
| Web E2E Suite | `repo://minishop-qa-e2e` | Playwright + TypeScript | `npx playwright test --project=chromium` |
| API Contract Tests | `repo://minishop-backend/tests/api` | Vitest / Supertest | `npm run test:api` |
| AI Eval Dataset (`SupportBot`) | `repo://minishop-ai-evals` | Promptfoo / Golden JSONL | `npx promptfoo eval --config evals/supportbot.yaml` |
| Ticket Artifacts | `projects/minishop/tickets/<TICKET-ID>/` | 4-Stage Pipeline (`01`–`04`) | Xem [ticket-stages-01-to-04.md](./ticket-stages-01-to-04.md) |
