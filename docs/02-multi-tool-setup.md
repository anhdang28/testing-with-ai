# Hướng Dẫn Cài Đặt 5 Phút — Claude Code, OpenAI Codex & Google Antigravity

> [!TIP]
> Toàn bộ 5 Agents ([`../agents/`](../agents/qa-chief.md)), 12 Modular Skills ([`../skills/`](../skills/run-ticket/SKILL.md)), Hiến pháp [`../RULES.md`](../RULES.md) và CLI [`../scripts/qa-gate.mjs`](../scripts/qa-gate.mjs) đều **độc lập với nhà cung cấp AI (Vendor-Neutral)**. Team có thể dùng đồng thời cả 3 công cụ trên cùng 1 bộ chuẩn duy nhất.

---

## 1. Bước Chuẩn Bị Chung (2 Phút)

1. **Clone bộ QA Agent Kit dùng chung:**
   ```bash
   git clone https://github.com/anhdang28/testing-with-ai.git
   cd testing-with-ai
   npm test
   ```
2. **Tạo Project Workspace tách riêng cho từng dự án thật (NGOÀI repo code sản phẩm):**
   ```bash
   cp -R workspace-template ../qa-workspace-my-project
   ```
3. **Điền thông tin Bước 0 (không ghi mật khẩu thô):**
   - Mở `CONTEXT.md`: ghi link PRD/Spec/Figma, URL repo, môi trường `staging`, danh sách câu lệnh read-only `RO-*`.
   - Mở `DATA.md`: chỉ ghi **đường dẫn file `.env` cục bộ** (ví dụ `.env.staging`) và **tên biến môi trường** (`TEST_USER_A_TOKEN`, `TEST_USER_B_TOKEN`) — **tuyệt đối không lưu password/token thật vào Markdown hay Git**.

---

## 2. Kết Nối Với Từng Công Cụ AI (3 Phút)

| Công cụ AI | File tự động nạp gốc | Cách gắn Agents & Skills | Phân tầng Model khuyến nghị |
| :--- | :---: | :--- | :--- |
| **Claude Code** | [`CLAUDE.md`](../CLAUDE.md) | Copy `./agents/*.md` vào `.claude/agents/` và `./skills/*` vào `.claude/skills/` | Heavy: `Opus` · Standard: `Sonnet` · Light: `Haiku` |
| **OpenAI Codex** | [`AGENTS.md`](../AGENTS.md) | Trỏ trực tiếp tới `./skills/*` (hoặc copy vào `~/.codex/skills/`) | Heavy: `Codex High` · Standard: `Codex Standard` · Light: `Mini` |
| **Google Antigravity** | [`GEMINI.md`](../GEMINI.md) | Trỏ trực tiếp tới `./skills/*` (hoặc copy vào `~/.gemini/config/skills/`) | Heavy: `Pro Thinking` · Standard: `Pro` · Light: `Flash` |

---

## 3. Câu Lệnh Mở Đầu Phiên Chuẩn Cho Team QA

Khi bắt đầu test 1 ticket mới (ví dụ `MS-204`), chỉ cần gọi đúng 1 prompt ngắn gọn giao quyền cho `qa-chief`:

```text
Act as qa-chief following RULES.md and config/agent-routing.json.
Project workspace: ../qa-workspace-my-project
Ticket: MS-204 (Checkout Voucher Stacking + Wallet ABC Payment)

Step 0: Check CONTEXT.md and DATA.md first. If any PRD/Spec/Figma link, repo path,
staging URL, or .env variable reference is missing, stop and ask me once before starting Stage 01.
Otherwise choose fast-track vs full mode and run Stage 01 (export 01-plan-and-cases.md + 01-test-cases.csv).
```

---

## 4. Quy Tắc Cô Lập Phiên Khi Chạy `qa-verifier` (Stage 03)

> [!CAUTION]
> **Không gọi `qa-verifier` trong cùng cửa sổ chat vừa chạy `qa-executor`.** Hãy mở một **phiên/subagent độc lập hoàn toàn** (chỉ cấp quyền đọc), đưa cho `qa-verifier` đường dẫn `01-plan-and-cases.md`, `02-execution-evidence.md`, thư mục `evidence/`, và chạy `node scripts/qa-gate.mjs check-separation` trước khi chốt báo cáo.

---

## 5. Tài Liệu Liên Quan

- [7 Nguyên Lý Testing with AI](./01-testing-with-ai-principles.md)
- [Slide Demo 15 Phút](./demo-15min-slides.html) · [Kịch Bản Thuyết Trình](./demo-15min-speaker-script.md)
- [Hiến pháp vận hành `RULES.md`](../RULES.md)
