# Kịch Bản Trình Bày 15 Phút — Technical Demo: Testing with AI

> [!TIP]
> - Bản PDF 16:9 (11 trang): [demo-15min-slides.pdf](./demo-15min-slides.pdf)
> - Bản HTML tương tác (phím `F` toàn màn hình, `S` bật ghi chú, `T` đồng hồ đếm ngược 15:00): [demo-15min-slides.html](./demo-15min-slides.html)

---

## 1. Phân Bổ Thời Lượng 15 Phút (11 Slides)

| Phút | Slide | Trọng tâm trình bày |
| :---: | :---: | :--- |
| `00:00–00:45` | **Slide 1** | Giới thiệu phạm vi buổi demo: 4 lỗi thường gặp khi AI testing, 5 Agents · 12 Skills và cổng lọc bug giả. |
| `00:45–02:00` | **Slide 2** | Trình bày minh chứng Phantom Assertion từ smoke run (`approvedDiscountPercent ?? 0 <= 10`, `orderCount === orderCount`), Same-Context Bias, Silent Guessing và độ phủ ảo. |
| `02:00–03:30` | **Slide 3** | Từ “Code Chạy Đúng” đến “Sản Phẩm Đúng”: khác biệt giữa Confirmation Bias và Adversarial Mindset qua 3 ví dụ thực tế (`age >= 18`, `API chuyển tiền`, `Regression & Dirty Data`) và 8 lớp rủi ro. |
| `03:30–04:30` | **Slide 4** | Ranh giới phối hợp AI & QA: AI là động cơ tăng tốc thực thi; QA quyết định phạm vi kiểm thử, độ phủ, ưu tiên rủi ro và đánh giá nghiệp vụ. |
| `04:30–05:45` | **Slide 5** | Giới thiệu chi tiết **5 Core Agents** (`qa-chief`, `qa-executor`, `qa-reviewer`, `qa-verifier`, `qa-reporter`): vai trò, nhiệm vụ, quy trình và ranh giới phân vai. |
| `05:45–07:00` | **Slide 6** | Giới thiệu chi tiết **12 Modular Skills** theo 4 cụm chức năng: từng skill kiểm thử và xử lý đúng bài toán nào. |
| `07:00–08:45` | **Slide 7** | **Bản đồ Chặng × Agent × Skill & 3 Vòng Lặp thực tế**: từng agent làm ở chặng nào, gọi skill nào, Loop 1 (sửa script), Loop 2 (Dev Fix & Deploy → Retest + Regression), Loop 3 (Verifier đánh trả Chặng 2). |
| `08:45–09:45` | **Slide 8** | Cấu trúc tệp thực tế: tách biệt QA Agent Kit dùng chung với Project Workspace cô lập (`CONTEXT.md` MCP, `DATA.md` 0 secret, `docs/`). |
| `09:45–10:45` | **Slide 9** | Minh họa trên ticket `MS-204`: bảng `01-test-cases.csv` thể hiện phần mở rộng độ phủ (Idempotency `409`, biên `49,999/50,000`, IDOR `403`, DB Oracle, Prompt Injection) và 3 nhóm ma sát được cắt giảm. |
| `10:45–11:45` | **Slide 10** | Minh họa 2 sản phẩm bàn giao: `BUG-01.html` (kèm RCA anchor, lệnh `curl` tái hiện, Human Jira Gate) và Screen-1 Final Report (`D/N · A/N · V/N · VA/A`, blockers, Release Sign-Off). |
| `11:45–15:00` | **Slide 11** | **Kết quả chạy thử thực tế & Q&A:** 2 cơ chế chặn tự động (`SELF_REVIEW`, `READY_BLOCKED`), 4 phát hiện thật trên MiniShop, mở mẫu `istqb-bug-report-template.html` và Q&A. |

---

## 2. Lệnh Demo Trực Tiếp Trên Terminal (Slide 11)

```bash
# 1. Xác thực toàn bộ bộ kit và 15/15 Gate CLI tests
npm test

# 2. Kiểm tra cơ chế chặn SELF_REVIEW khi trùng phiên Producer/Verifier
node scripts/qa-gate.mjs check-separation \
  --producer-session s1 --verifier-session s1 \
  --producer-agent qa-executor --verifier-agent qa-verifier

# 3. Kiểm tra cơ chế chặn READY khi vẫn tồn tại P1 FAIL (dù V === N)
node scripts/qa-gate.mjs check-coverage \
  --n 8 --d 8 --a 8 --v 8 --va 8 --failed 1 --p1-failed 1 --verdict READY
```

---

## 3. Dự Kiến Câu Hỏi Kỹ Thuật (Q&A)

| Câu hỏi | Hướng trả lời trọng tâm |
| :--- | :--- |
| **1. Vì sao cần tách 5 Agents thay vì dùng 1 phiên duy nhất?** | Phiên đơn dễ dính Same-Context Bias và tự bỏ qua phantom assertions do chính nó sinh ra. Tách `qa-verifier` sang phiên độc lập kết hợp `qa-gate.mjs` là cơ chế kiểm soát khách quan; các ticket nhỏ vẫn chạy gọn ở chế độ `Fast-Track` (3 chặng). |
| **2. Quy trình này có làm chậm chu kỳ merge PR không?** | Không. Khoảng 70% ticket chạy `Fast-Track` kèm thực thi song song theo nhóm `PAR-*`; đồng thời cổng `qa-reviewer-debugger` loại bỏ false-positive bugs giúp giảm thời gian điều tra không cần thiết của Dev. |
| **3. Khi Dev đã dùng AI viết unit/integration test, phạm vi của QA nằm ở đâu?** | Dev tối ưu độ chính xác ở tầng hàm và implementation; QA tập trung đối chiếu Spec–Code, kiểm thử biên nghiệp vụ, phân quyền chéo (IDOR), concurrency, đối soát DB read-only và kiểm toán Pass 2 phát hiện phantom tests. |
| **4. Cơ chế kiểm soát bí mật (`.env`, token) khi dùng với AI?** | Workspace dự án tách hoàn toàn khỏi repo mã nguồn; `DATA.md` chỉ lưu đường dẫn `.env` cục bộ và tên biến môi trường, không lưu giá trị bí mật; bộ validator tự động quét mẫu secret trước khi commit. |
| **5. Đội ngũ Dev có thể tái sử dụng thành phần nào trong repo?** | Có thể tái sử dụng trực tiếp skill `pr-review-qa` (kiểm toán Pass 2) và công cụ CLI `scripts/qa-gate.mjs` trên cả Claude Code, OpenAI Codex và Google Antigravity. |
| **6. Vì sao tách riêng `qa-reviewer` và `qa-verifier` thay vì gộp 1 agent?** | `qa-reviewer` là cố vấn điều tra chạy giữa Chặng 2 (tham gia vòng lặp RCA, lọc lỗi script/env và soát PR); `qa-verifier` là kiểm toán viên độc lập chỉ vào Chặng 3 trên một phiên trắng hoàn toàn để tránh nhiễm bias từ quá trình debug, đồng thời giúp ~70% ticket `Fast-Track` bỏ qua bước `heavy` của Reviewer. |
| **7. Có phải gọi tay từng agent & skill ở mỗi bước không?** | Không. Human chỉ gõ 1 lệnh khởi động; tool AI tự nạp `CLAUDE.md`/`AGENTS.md`/`GEMINI.md` để gọi `qa-chief` điều phối chuỗi subagent & skill theo `agent-routing.json`. Vì prompt vẫn có xác suất nhảy cóc khi context dài, script `qa-gate.mjs` đóng vai trò khóa cơ học ở đầu ra. |
