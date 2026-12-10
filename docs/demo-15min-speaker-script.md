# Kịch Bản Trình Bày 15 Phút — Technical Demo: Testing with AI

> [!TIP]
> - Bản PDF 16:9 (10 trang): [demo-15min-slides.pdf](./demo-15min-slides.pdf)
> - Bản HTML tương tác (phím `F` toàn màn hình, `S` bật ghi chú, `T` đồng hồ đếm ngược 15:00): [demo-15min-slides.html](./demo-15min-slides.html)

---

## 1. Phân Bổ Thời Lượng 15 Phút (10 Slides)

| Phút | Slide | Trọng tâm trình bày |
| :---: | :---: | :--- |
| `00:00–00:45` | **Slide 1** | Giới thiệu phạm vi buổi demo: 4 điểm mù của AI testing, ranh giới phối hợp Dev–QA, kiến trúc 5 Agents · 12 Skills và kết quả kiểm chứng thực tế. |
| `00:45–02:30` | **Slide 2** | Trình bày minh chứng Phantom Assertion từ smoke run (`approvedDiscountPercent ?? 0 <= 10`, `orderCount === orderCount`), Same-Context Bias, Silent Guessing và độ phủ ảo. |
| `02:30–04:00` | **Slide 3** | So sánh trực diện Developer AI Testing và QA Multi-Agent Testing theo 6 tiêu chí: mục tiêu, đầu vào, chiều sâu test cases, cơ chế xác minh, xử lý FAIL và sản phẩm đầu ra. |
| `04:00–05:30` | **Slide 4** | Kiến trúc phân quyền tối thiểu: 5 Core Agents (Heavy / Standard / Light + giới hạn quyền cứng) và 4 cụm 12 Modular Skills. |
| `05:30–07:00` | **Slide 5** | Cấu trúc tệp thực tế: tách biệt QA Agent Kit dùng chung (Claude Code / OpenAI Codex / Google Antigravity) với Project Workspace cô lập (chỉ tham chiếu `.env`, không lưu secret). |
| `07:00–09:00` | **Slide 6** | Sơ đồ luồng tương tác 4 chặng: Bước 0 Onboarding, `Fast-Track` (~70% ticket) vs `Full` (~30%), leo thang `OPEN QUESTION`, Bug Confirmation Gate và phiên cô lập `qa-verifier`. |
| `09:00–10:30` | **Slide 7** | Minh họa trên ticket `MS-204`: bảng `01-test-cases.csv` thể hiện phần mở rộng độ phủ (Idempotency `409`, biên `49,999/50,000`, IDOR `403`, DB Oracle, Prompt Injection) và 3 nhóm ma sát được cắt giảm. |
| `10:30–11:45` | **Slide 8** | Minh họa 2 sản phẩm bàn giao: `BUG-01.html` (kèm RCA anchor, lệnh `curl` tái hiện, Human Jira Gate) và Screen-1 Final Report (`D/N · A/N · V/N · VA/A`, blockers, Release Sign-Off). |
| `11:45–13:45` | **Slide 9** | **Live Demo (2 phút):** Chạy 3 lệnh CLI (`check-separation`, `check-coverage`, `npm test`) và mở trực tiếp `istqb-bug-report-template.html`. |
| `13:45–15:00` | **Slide 10** | Mô hình phối hợp Dev × QA cho sprint kế tiếp và phần Q&A kỹ thuật. |

---

## 2. Lệnh Demo Trực Tiếp Trên Terminal (Slide 9)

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
