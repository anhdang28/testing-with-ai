# Kịch Bản Thuyết Trình 15 Phút — Demo QA Agent Kit (`Testing with AI`)

> [!TIP]
> Mở file slide tương tác [demo-15min-slides.html](./demo-15min-slides.html) trực tiếp trên Chrome/Safari (không cần internet): nhấn **`F`** để toàn màn hình, **`→`/`←`** chuyển slide, **`S`** bật Speaker Notes, **`T`** bật đồng hồ đếm ngược 15:00, và bấm **`PDF`** nếu muốn xuất gửi team sau buổi họp.

---

## 1. Phân bổ Thời gian 15 Phút (12 Slides)

| Phút | Slide | Trọng tâm trình bày | Thông điệp chốt (Key Takeaway) |
| :---: | :---: | :--- | :--- |
| `00:00–00:45` | **Slide 1** | Mở đầu & Tổng quan | Đưa AI trong QA từ "chatbot hỏi đáp" thành **5 Agents · 4 Stages · 12 Skills · Gate CLI** chuẩn ISTQB. |
| `00:45–01:45` | **Slide 2** | 4 Cái bẫy của "1 prompt làm tất" | Self-review bias, tự bịa Spec khi thiếu `.env`/links, spam bug giả cho Dev, và số liệu "100% Passed" ảo. |
| `01:45–03:00` | **Slide 3** | **Cấu trúc File & Thư mục thực tế** | Tách đôi **QA Agent Kit** dùng chung (`CLAUDE.md`/`AGENTS.md`/`GEMINI.md`, `agents/`, `skills/`, `scripts/`) vs **Project Workspace** cô lập từng dự án (`CONTEXT.md`, `DATA.md` 0 secret thô, `tickets/MS-204/`). |
| `03:00–05:00` | **Slide 4** | **Giới thiệu 5 Core Agents** | Ai làm gì, chạy model tầng nào (`Heavy`/`Standard`/`Light`), và **bị cấm gì** để không giẫm chân hay tự chấm nhau. |
| `05:00–06:30` | **Slide 5** | **Giới thiệu ngắn gọn 12 Skills** | 4 cụm SOP theo chặng: *Điều phối & Thiết kế (3)* · *Thực thi đa tầng (4)* · *Audit/Debug/Bug HTML (3)* · *Báo cáo & Tri thức (2)*. |
| `06:30–08:30` | **Slide 6** | **Sơ đồ Hoá Luồng AI Call Nhau (SVG)** | Nhìn trọn luồng gọi nhau qua 4 chặng: Bước 0 Intake → `executor → chief` (OQ) → `executor → reviewer` (FAIL Bug Gate) → `verifier` phiên cô lập → `reporter` → Human Gates & `Fast-Track`/`Full`. |
| `08:30–09:45` | **Slide 7** | CSV Excel Review & Parallel Shards | Xuất `01-test-cases.csv` (UTF-8 BOM, chống formula injection) + chạy song song `PAR-*` tách `SERIAL-SHARED`. |
| `09:45–11:00` | **Slide 8** | Skill `bug-reporting` chuẩn ISTQB | `FAIL` → gọi ngay `qa-reviewer-debugger` xác nhận chắc chắn bug → xuất `BUG-XX.html` đủ ảnh/data → hỏi Human tạo/comment Jira. |
| `11:00–12:15` | **Slide 9** | Phiên Độc Lập & `D/N · A/N · V/N · VA/A` | 2 lớp status (`Exec Status` → `Verify Status`), Verify-First Cleanup-After, chặn xanh giả bằng `qa-gate.mjs`. |
| `12:15–13:45` | **Slide 10** | **LIVE DEMO (1.5 phút)** | Chạy `npm test`, demo chặn `SELF_REVIEW` & `READY` giả trên terminal, mở trực tiếp `istqb-bug-report-template.html`. |
| `13:45–14:25` | **Slide 11** | Đa Công Cụ & AI SDLC PR | 1 bộ Kit chạy chung Claude Code / Codex / Antigravity + xuất `test-plan.md`/`qa-report.md` PR + `KNOWLEDGE.md` có `Expiry`. |
| `14:25–15:00` | **Slide 12** | Lộ trình 3 tuần & Q&A | Tuần 1 Pilot Fast-Track → Tuần 2 Verifier & HTML Bug → Tuần 3 Living Knowledge Base. |

---

## 2. Chuẩn bị 2 Phút Trước Giờ Demo (Pre-Flight Checklist)

1. Mở sẵn **Tab 1 trình duyệt:** `docs/demo-15min-slides.html` (nhấn `F` toàn màn hình).
2. Mở sẵn **Tab 2 trình duyệt:** `skills/bug-reporting/references/istqb-bug-report-template.html` (để bấm chuyển tab show giao diện Bug Report HTML ngay ở phút 12).
3. Mở sẵn **1 cửa sổ Terminal** tại thư mục gốc `testing-with-ai` và chuẩn bị sẵn 3 lệnh live demo:
   ```bash
   # Lệnh 1: Toàn bộ bộ kiểm chứng & 15/15 Gate tests PASS
   npm test

   # Lệnh 2: Demo CLI bắt sống SELF_REVIEW (trùng session -> exit code != 0)
   node scripts/qa-gate.mjs check-separation \
     --producer-session s1 --verifier-session s1 \
     --producer-agent qa-executor --verifier-agent qa-verifier

   # Lệnh 3: Demo CLI chặn READY giả khi có 1 P1 FAIL dù V = N (exit code != 0)
   node scripts/qa-gate.mjs check-coverage \
     --n 8 --d 8 --a 8 --v 8 --va 8 --failed 1 --p1-failed 1 --verdict READY
   ```

---

## 3. 5 Câu Hỏi Khó Team QA Hay Hỏi & Cách Trả Lời Gọn

| Câu hỏi từ Team | Trả lời ngắn gọn, trúng trọng tâm |
| :--- | :--- |
| **1. "Quy trình 5 agent có cồng kềnh quá cho bug fix nhỏ không?"** | Không — mặc định **~70% ticket chạy `fast-track`** (chỉ 3 bước, 3 agents, bỏ Debrief). Chỉ ticket chạm tiền/Auth/DB/AI mới bật `full`. |
| **2. "Lỡ AI bịa kết quả hoặc tự sửa test cho xanh thì sao?"** | Có 2 tầng khóa: `qa-verifier` chạy ở **phiên cô lập đọc thẳng nguồn gốc** (bị cấm sửa code) và `qa-gate.mjs` kiểm tra cơ học `check-separation` + `check-coverage`. |
| **3. "Đưa link tài liệu và `.env` cho AI có lộ mật khẩu lên Git không?"** | Không — Bước 0 **chỉ lưu đường dẫn file `.env` local hoặc tên biến** (`TEST_USER_A_TOKEN`) vào `DATA.md` (nằm ở workspace riêng ngoài repo code), cấm lưu secret thô và có script quét leak tự động. |
| **4. "AI có tự ý bắn bug lên Jira hay merge PR làm loạn không?"** | Tuyệt đối không — mọi thao tác ghi ra ngoài (Jira Bug/Comment, GitHub PR, Slack) đều bị khóa sau **Human Gate**, AI chỉ xuất bản nháp HTML/Markdown và hỏi xác nhận trước. |
| **5. "Team mình người dùng Claude Code, người dùng Codex/Antigravity thì sao?"** | Bộ kit thiết kế **Cross-Tool**: cùng 1 thư mục `agents/`, `skills/`, `RULES.md` và `scripts/qa-gate.mjs`, chỉ cần nạp qua `CLAUDE.md`, `AGENTS.md`, hoặc `GEMINI.md`. |
