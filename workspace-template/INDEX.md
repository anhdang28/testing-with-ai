# Project Workspace Router (`INDEX.md`)

> [!IMPORTANT]
> **Nguyên tắc tách biệt Kit và Workspace**: Thư mục `<qa-workspace>/` luôn nằm **tách rời hoàn toàn** khỏi kho QA Agent Kit dùng chung (``). Kho Kit chỉ chứa hiến pháp, 5 core agents, 11 skills và cổng kiểm tra `scripts/qa-gate.mjs`; toàn bộ ngữ cảnh dự án, lịch sử ticket, tri thức có hạn sử dụng và dữ liệu test thuộc về Workspace riêng của team hoặc dự án.

File `INDEX.md` đóng vai trò **bảng định tuyến cấp cao nhất (Multi-Project Keyword Router)** giúp `qa-chief` xác định chính xác dự án cần nạp ngữ cảnh ngay từ câu lệnh đầu tiên của kỹ sư QA.

---

## 1. Cấu trúc chuẩn của một QA Workspace

```text
<qa-workspace>/
├── INDEX.md                        # File này — Router đa dự án
└── projects/
    ├── minishop/
    │   ├── CONTEXT.md              # Môi trường, Sources of Truth, Read-Only Allowlist
    │   ├── RULES.md                # Quy tắc riêng dự án, Standing Approvals, Prechecks
    │   ├── KNOWLEDGE.md            # Tri thức đã xác minh kèm hạn sử dụng (Expiry)
    │   ├── DATA.md                 # Tài khoản test (env vars), quy tắc khóa & cô lập dữ liệu
    │   ├── HISTORY.md              # Nhật ký debrief ticket theo thứ tự mới nhất trước
    │   ├── OPEN-QUESTIONS.md       # Theo dõi điểm mơ hồ chưa chốt với Product/Dev
    │   └── tickets/
    │       └── MS-204/
    │           ├── 01-plan-and-cases.md
    │           ├── 02-execution-evidence.md
    │           ├── 03-verdict-report.md
    │           └── 04-debrief.md   # Optional (chỉ tạo khi có bài học/luật mới)
    └── wallet-abc/
        └── ...
```

---

## 2. Bảng định tuyến dự án (Routing Table)

Khi nhận yêu cầu mới, `qa-chief` đối chiếu từ khóa (ticket prefix, tên dịch vụ, domain keyword) theo bảng dưới đây trước khi đọc bất kỳ file chi tiết nào.

| Project ID | Folder Path | Ticket Prefix | Domain Keywords | Primary Stack / Surface | Active Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `minishop` | `projects/minishop/` | `MS-`, `SHOP-` | `MiniShop`, `cart`, `checkout`, `voucher`, `flash-sale`, `SupportBot` | Web (React/Playwright), REST API, PostgreSQL, LLM/RAG | `ACTIVE` |
| `wallet-abc` | `projects/wallet-abc/` | `WLT-`, `PAY-` | `Wallet ABC`, `top-up`, `transfer`, `ledger`, `kyc`, `settlement` | Mobile/API, Event-driven Ledger, Redis | `ACTIVE` |
| `<project-a>` | `projects/<project-a>/` | `<PREFIX>-` | `<domain-keyword-1>`, `<domain-keyword-2>` | `<stack>` | `TEMPLATE` |

---

## 3. Quy tắc định tuyến bắt buộc (Routing Protocol)

```mermaid
flowchart TD
    IN["User Prompt / Ticket Request"] --> MATCH{"Khớp duy nhất 1 Project ID?"}
    MATCH -->|"Có (1 match)"| LOAD["Nạp theo Load Order: CONTEXT -> RULES -> KNOWLEDGE -> DATA -> OPEN-QUESTIONS"]
    MATCH -->|"Trùng >= 2 dự án"| ASK["Dừng lại & hỏi Human xác nhận Project ID"]
    MATCH -->|"Không khớp (0 match)"| FALLBACK{"Có đường dẫn repo hiện tại?"}
    FALLBACK -->|"Có"| SUGGEST["Đề xuất Project ID gần nhất & chờ xác nhận"]
    FALLBACK -->|"Không"| ASK
    LOAD --> ROUTE["qa-chief chọn mode (fast-track / full) & ủy quyền qa-executor"]
```

1. **No Guessing Rule**: Nếu yêu cầu không nêu rõ ticket prefix hoặc từ khóa khớp từ 2 dự án trở lên, `qa-chief` **không được tự suy đoán** — phải dừng lại hỏi người dùng xác nhận dự án mục tiêu.
2. **Strict Load Order**: Sau khi khớp dự án, nạp ngữ cảnh đúng thứ tự:
   - `CONTEXT.md` (Biết hệ thống nằm ở đâu và lệnh `RO-*` nào được phép chạy)
   - `RULES.md` (Biết ranh giới an toàn và Standing Approvals của dự án)
   - `KNOWLEDGE.md` (Kiểm tra các sự thật còn hạn `ACTIVE`, cảnh báo mục `EXPIRED`)
   - `DATA.md` (Chỉ nạp khi chuẩn bị thực thi test hoặc tạo test data)
   - `OPEN-QUESTIONS.md` & `HISTORY.md` (Nạp phần liên quan đến module/ticket đang làm)
3. **Cross-Project Isolation**: Tuyệt đối không dùng tri thức (`KNOWLEDGE.md`) hoặc dữ liệu (`DATA.md`) của `minishop` để suy luận cho `wallet-abc`.

---

## 4. Liên kết nhanh trong Template

- Cấu hình môi trường & Sources of Truth: [CONTEXT.md](./CONTEXT.md)
- Quy tắc dự án & Standing Approvals: [RULES.md](./RULES.md)
- Cơ sở tri thức có hạn sử dụng: [KNOWLEDGE.md](./KNOWLEDGE.md)
- Dữ liệu test & cô lập tài khoản: [DATA.md](./DATA.md)
- Nhật ký bài học sau ticket: [HISTORY.md](./HISTORY.md)
- Danh sách câu hỏi mở: [OPEN-QUESTIONS.md](./OPEN-QUESTIONS.md)
- Vòng đời 4 giai đoạn của ticket: [ticket-stages-01-to-04.md](./ticket-stages-01-to-04.md)
