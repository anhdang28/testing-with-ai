# Hướng Dẫn Cài Đặt Nhanh — Claude Code, OpenAI Codex & Google Antigravity

![Bản đồ 12 Modular Skills và Cài đặt Cross-Tool 1 Lệnh](../assets/map-04-twelve-modular-skills-and-cross-tool.svg)

> [!TIP]
> Toàn bộ 5 Agents ([`../agents/`](../agents/qa-chief.md)), 12 Modular Skills ([`../skills/`](../skills/run-ticket/SKILL.md)), Hiến pháp [`../RULES.md`](../RULES.md) và bộ CLI [`../scripts/qa-gate.mjs`](../scripts/qa-gate.mjs) + [`../scripts/init-workspace.mjs`](../scripts/init-workspace.mjs) đều **độc lập với nhà cung cấp AI (Vendor-Neutral)**.

---

## 1. Khởi Tạo Project Workspace Trong 1 Lệnh (2 Phút)

```bash
# 1. Clone bộ QA Agent Kit dùng chung & chạy kiểm chứng
git clone https://github.com/anhdang28/testing-with-ai.git
cd testing-with-ai
npm test

# 2. Tạo Project Workspace cô lập (NGOÀI repo sản phẩm) kèm hướng dẫn nối tool AI
node scripts/init-workspace.mjs \
  --project my-project \
  --dir ../qa-workspace-my-project \
  --tool antigravity \
  --ticket MS-204
```

Lệnh trên tự sinh bộ khung tinh gọn gồm **3 file lõi + 1 mẫu ticket**:
- `PROJECT.md` — Điền link PRD/Spec/Figma, URL staging, danh sách lệnh đọc `RO-*`, đường dẫn `.env` cục bộ *(0 secret trong Git)* và pool tài khoản.
- `KNOWLEDGE.md` — Tri thức dự án có hạn sử dụng `Expiry`.
- `LOG.md` — Gom Open Questions & lịch sử debrief ticket.
- `TICKET-TEMPLATE.md` — Khung mẫu copy cho từng `tickets/<TICKET-ID>/`.

---

## 2. Kết Nối Với Từng Công Cụ AI

| Công cụ AI | File tự động nạp gốc | Cách gắn Agents & Skills | Phân tầng Model khuyến nghị |
| :--- | :---: | :--- | :--- |
| **Claude Code** | [`CLAUDE.md`](../CLAUDE.md) | Copy `./agents/*.md` vào `.claude/agents/` và `./skills/*` vào `.claude/skills/` | Heavy: `Opus` · Standard: `Sonnet` · Light: `Haiku` |
| **OpenAI Codex** | [`AGENTS.md`](../AGENTS.md) | Trỏ trực tiếp tới `./skills/*` (hoặc copy vào `~/.codex/skills/`) | Heavy: `Codex High` · Standard: `Codex Standard` · Light: `Mini` |
| **Google Antigravity** | [`GEMINI.md`](../GEMINI.md) | Trỏ trực tiếp tới `./skills/*` (hoặc copy vào `~/.gemini/config/skills/`) | Heavy: `Pro Thinking` · Standard: `Pro` · Light: `Flash` |

---

## 3. Câu Lệnh Mở Đầu Phiên Chuẩn Cho Team QA

```text
Act as qa-chief following RULES.md and config/agent-routing.json.
Project workspace: ../qa-workspace-my-project
Ticket: MS-204 (Checkout Voucher Stacking + Wallet ABC Payment)

Step 0: Check PROJECT.md and KNOWLEDGE.md first. If any Spec/Figma link, repo path,
staging URL, or .env variable reference is missing, stop and ask me once before starting Stage 01.
Otherwise choose fast-track vs full mode and run Stage 01 (export 01-plan-and-cases.md + 01-test-cases.csv).
```

---

## 4. Kiểm Toán Thực Tế Bằng `audit-ticket` Trước Khi Đóng Ticket

> [!CAUTION]
> **Không gọi `qa-verifier` trong cùng cửa sổ chat vừa chạy `qa-executor`.** Mở phiên độc lập cho `qa-verifier`, sau khi chốt `03-verdict-report.md` chạy thẳng kiểm toán trên thư mục ticket thật:
> ```bash
> node scripts/qa-gate.mjs audit-ticket ../qa-workspace-my-project/tickets/MS-204
> ```
> Lệnh sẽ tự đọc `01-plan-and-cases.md`, `02-execution-evidence.md`, `evidence/*.jsonl` và `03-verdict-report.md` để xác nhận file bằng chứng tồn tại thật trên ổ đĩa, `cleanup_performed: false`, tách phiên `producer_session !== verifier_session`, và bất biến `D/N · A/N · V/N · VA/A`.

---

## 5. Tài Liệu Liên Quan

- [7 Nguyên Lý Testing with AI](./01-testing-with-ai-principles.md)
- [Slide Demo 15 Phút](./demo-15min-slides.html) · [Kịch Bản Thuyết Trình](./demo-15min-speaker-script.md)
- [Hiến pháp vận hành `RULES.md`](../RULES.md)
