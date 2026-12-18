# Ticket Artifact Templates (`tickets/<TICKET-ID>/`)

> [!TIP]
> Dùng khung dưới đây cho 3 file bắt buộc (`01`, `02`, `03`) và 1 file tùy chọn (`04`) trong `tickets/<TICKET-ID>/`. Cấu trúc bảng tương thích trực tiếp với `node scripts/qa-gate.mjs export-csv` và `node scripts/qa-gate.mjs audit-ticket`.

---

## 1. `01-plan-and-cases.md` (Stage 01 — `qa-executor`)

```markdown
---
ticket_id: MS-204
mode: full
stage: 01-analyze-and-design
writer: qa-executor
status: APPROVED
---
```

| Case ID | Req ID | Priority | Exec Group | ISTQB Technique | Title & Key Input | Expected Result | Automation Decision |
| :--- | :--- | :---: | :--- | :--- | :--- | :--- | :---: |
| `TC-01` | `REQ-01` | `P0` | `PAR-API` | BVA | Đơn lẻ `99,999đ` áp voucher `SAVE10` + freeship | Tổng giảm làm tròn đúng, `201 Created`, tồn kho `-1` | `Automate` |
| `TC-02` | `REQ-02` | `P0` | `PAR-API` | Security / AuthZ | User B đọc đơn của User A qua `GET /v1/orders/:id` | Trả `403 Forbidden`, không lộ payload | `Automate` |

---

## 2. `02-execution-evidence.md` (Stage 02 — `qa-executor`)

```markdown
---
ticket_id: MS-204
stage: 02-execute-and-audit
writer: qa-executor
producer_session: sess-exec-204
build_sha: a1b2c3d
target_env: staging
cleanup_performed: false
---
```

| Case ID | Mode | Exec Status | Evidence Path | Anchor (`file :: symbol()` / `record_id`) |
| :--- | :---: | :---: | :--- | :--- |
| `TC-01` | `Auto` | `PASS` | `evidence/PAR-API-evd.jsonl` | `tests/api/promo.spec.ts :: voucher_stack_99999` |
| `TC-02` | `Auto` | `PASS` | `evidence/PAR-API-evd.jsonl` | `tests/api/authz.spec.ts :: cross_user_403` |

---

## 3. `03-verdict-report.md` (Stage 03 — `qa-verifier` → `qa-reporter`)

```markdown
---
ticket_id: MS-204
stage: 03-verify-and-report
producer_agent: qa-executor
producer_session: sess-exec-204
verifier_agent: qa-verifier
verifier_session: sess-verify-204
verdict: READY
---
```

| Case ID | Priority | Mode | Verify Status | Auditor Note |
| :--- | :---: | :---: | :---: | :--- |
| `TC-01` | `P0` | `Auto` | `VERIFIED-PASS` | Đọc thẳng assertion + `evidence/PAR-API-evd.jsonl` + `RO-02` |
| `TC-02` | `P0` | `Auto` | `VERIFIED-PASS` | Xác nhận `403` thực tế, không có phantom fallback |

---

## 4. `04-debrief.md` *(Optional — Stage 04 `qa-reporter` → Human Gate 3)*

- **Promoted to `KNOWLEDGE.md`:** `K-005` (`Source`, `Re-verify Method`, `Expiry`)
- **Promoted to `LOG.md`:** Tóm tắt 3 dòng bài học hồi quy + Golden Eval (nếu có)
