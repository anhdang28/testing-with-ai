# Project Workspace Config (`PROJECT.md`)

> [!IMPORTANT]
> **File cấu hình trung tâm duy nhất của dự án** (gộp Routing, MCP/Spec Links, Environments, Read-Only Allowlist, `.env` References & Project Guardrails). Điền 1 lần khi onboard (~2 phút) — **tuyệt đối 0 mật khẩu / token thô trong file này hoặc Git**.

- **Project ID:** `minishop` | **Ticket Prefix:** `MS-`
- **Domain Keywords:** `MiniShop`, `checkout`, `voucher`, `flash-sale`, `SupportBot`
- **Owner:** `<qa-lead-handle>` | **Last Verified:** `2026-04-01`

---

## 1. Sources of Truth & MCP Connectors (Step 0 Intake)

| Resource | Link / Repo / MCP Source (Read-Only Default) | Branch / Rev | Status |
| :--- | :--- | :--- | :---: |
| **PRD / Wiki (Confluence)** | `https://docs.minishop.example/specs/checkout-v2` | `rev-2026-04-01` | `READY` |
| **Jira / Tracker** | Project key `MS` *(ví dụ `MS-204`)* | — | `READY` |
| **Figma / UI** | `https://figma.minishop.example/file/checkout-ui` | `v2.4` | `READY` |
| **Code & OpenAPI (GitHub)** | `repo://minishop-backend`, `repo://minishop-web` | `main` | `READY` |

*Thứ tự ưu tiên khi mâu thuẫn:* **1.** Source Code/DB (As-Is) → **2.** Approved PRD/AC (To-Be) → **3.** OpenAPI → **4.** `KNOWLEDGE.md` (`ACTIVE`) → **5.** Chat/Notes (không coi là `CONFIRMED`). Mọi mâu thuẫn ghi vào [LOG.md](./LOG.md).

---

## 2. Environments & Read-Only Allowlist (`RO-*`)

| Env | Base URL (Placeholder) | Mutability | Shared State Risk |
| :--- | :--- | :--- | :---: |
| `local` | `http://localhost:3000` | Full Write | Thấp |
| `staging` | `https://staging.minishop.example` | Controlled Write (prefix `qa_`) | **Cao** |
| `production` | `https://minishop.example` | **STRICT READ-ONLY (Hard Stop)** | **Nghiêm trọng** |

| ID | Allowed Read-Only Command (`qa-verifier` & `qa-reviewer-debugger`) | Target |
| :--- | :--- | :--- |
| `RO-01` | `curl -sS "$STAGING_API/v1/orders/<id>" -H "Authorization: Bearer $QA_RO_TOKEN"` | `staging` |
| `RO-02` | `psql "$STAGING_DB_RO_URL" -c "SELECT id, status, total_amount, discount_amount FROM orders WHERE id = '<id>';"` | `staging` |
| `RO-03` | `kubectl logs deploy/checkout-svc -n staging --since=15m --tail=200` | `staging` |
| `RO-04` | `curl -sS "$STAGING_API/internal/flags/voucher_stacking"` *(Snapshot & Re-read)* | `staging` |

---

## 3. Local `.env` Path, Account Pool & Parallel Shards (0 Secret in Git)

- **Local `.env` Paths (NGOÀI Git):** `.env.local` (`LOCAL_API_URL`, `LOCAL_BUYER_PAR_API_TOKEN`) · `.env.staging` (`STAGING_API`, `MINISHOP_QA_STD01_PASS`, `MINISHOP_QA_STD02_PASS`, `MINISHOP_QA_RO_TOKEN`).
- **Naming Convention bắt buộc:** `qa_<ticket_id>_<group>_<yyyymmdd>_<short_rand>`.

| Exec Group | Mode | Dedicated Account Alias | Secret Env Var | Evidence Shard | Lock Status |
| :--- | :---: | :--- | :--- | :--- | :---: |
| `PAR-API` | Parallel | `acc_std_01` | `$MINISHOP_QA_STD01_PASS` | `evidence/PAR-API-evd.jsonl` | `AVAILABLE` |
| `PAR-DB-RO` | Parallel | `acc_ro_auditor` | `$MINISHOP_QA_RO_TOKEN` | `evidence/PAR-DB-RO-evd.jsonl` | `AVAILABLE` |
| `PAR-UI-1` | Parallel | `acc_std_02` | `$MINISHOP_QA_STD02_PASS` | `evidence/PAR-UI-1-evd.jsonl` | `AVAILABLE` |
| `SERIAL-SHARED` | Sequential *(after Snapshot)* | `acc_std_01` *(Exclusive)* | `$MINISHOP_QA_STD01_PASS` | `evidence/SERIAL-SHARED-evd.jsonl` | `AVAILABLE` |

---

## 4. Project-Specific Guardrails

1. **Money Math / Payment / AI Safety (`MiniShop SupportBot`)** → bắt buộc chạy mode **`full`**.
2. **Evidence Before Cleanup:** Luôn giữ `cleanup_performed: false` cho đến khi `qa-verifier` hoàn tất Stage 03 và vượt qua `qa-gate.mjs audit-ticket`.
3. **Shared Config trên `staging`** → bắt buộc 5 bước: `Precheck (health + build_sha)` → `Snapshot` → `Time-Box (<= 15m)` → `Verify` → `Restore & Re-read`.

*Xem thêm:* [KNOWLEDGE.md](./KNOWLEDGE.md) · [LOG.md](./LOG.md) · [TICKET-TEMPLATE.md](./TICKET-TEMPLATE.md)
