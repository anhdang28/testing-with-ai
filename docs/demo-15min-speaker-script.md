# Kịch Bản Chia Sẻ 15 Phút — Testing with AI (QA Chia Sẻ Với Team Dev)

> [!TIP]
> **Tone buổi chia sẻ:** Kỹ sư nói chuyện với kỹ sư — **không lý thuyết hàn lâm**, không dạy Dev xài AI (vì Dev đã rất giỏi AI rồi!). Tập trung thẳng vào: **(1) Những lỗi "test xanh giả" cực tinh vi mà AI hay tạo ra**, **(2) Cách QA test với AI bổ sung gì so với cách Dev đang test**, **(3) Giảm gì · Tăng test case gì · Báo cáo cuối rõ ra sao**, và **(4) Demo thật 2 phút**.
> - Mở bản PDF 16:9 (10 trang): [demo-15min-slides.pdf](./demo-15min-slides.pdf)
> - Hoặc mở bản HTML tương tác (phím `F` toàn màn hình, `S` ghi chú, `T` đồng hồ 15p): [demo-15min-slides.html](./demo-15min-slides.html)

---

## 1. Phân Bổ Nhịp Nói 15 Phút (10 Slides Gọn)

| Phút | Slide | Nói gì cho Dev nghe cuốn? |
| :---: | :---: | :--- |
| `00:00–00:45` | **Slide 1** | Mở đầu thẳng thắn: *"Anh em Dev xài AI code rất nhanh rồi — hôm nay mình chia sẻ góc nhìn QA: tại sao AI test xanh vẫn lọt bug và cách mình dựng bộ Agent Kit để tránh bẫy."* |
| `00:45–02:30` | **Slide 2** | **Show 2 dòng code thật vừa bắt sống:** `(res.approvedDiscountPercent ?? 0) <= 10` và `before.orderCount === after.orderCount` (sai tên field nên `0 <= 10` & `undefined === undefined` tự PASS!). Thêm 3 bẫy: Same-Context Bias, tự bịa Spec, và "100% Passed" ảo. |
| `02:30–04:00` | **Slide 3** | **Bảng so sánh Dev AI Testing vs QA AI Testing:** Nhấn mạnh bổ sung cho nhau — Dev tối ưu tốc độ verify implementation, QA đứng góc nhìn đối kháng để săn biên khó, kiểm chứng phiên độc lập, và lọc bug giả. |
| `04:00–05:30` | **Slide 4** | **5 Agents như RBAC + 12 Skills gọn:** Chỉ rõ ai được ghi, ai read-only, ai zero-shell, và vì sao chỉ dùng model `Heavy` ở chỗ cần suy luận sâu (`qa-chief`, `qa-reviewer-debugger`, `qa-verifier` khi tranh chấp). |
| `05:30–07:00` | **Slide 5** | **Cây thư mục thực tế:** Tách đôi Kit dùng chung (Claude Code / Codex / Antigravity) với Workspace dự án (chỉ lưu path `.env`, không rác repo code, không lộ secret). |
| `07:00–09:00` | **Slide 6** | **Sơ đồ SVG các Agent gọi nhau qua 4 chặng:** Nhấn mạnh `Fast-Track` (~70% ticket nhỏ chỉ 3 bước, không cồng kềnh), `FAIL → reviewer-debugger` lọc bug giả trước khi báo Dev, và `qa-verifier` phiên cô lập. |
| `09:00–10:30` | **Slide 7** | **Giảm gì & Tăng gì:** Giảm spam bug giả, giảm ping lắt nhắt, chạy song song `PAR-*` tiết kiệm thời gian; tăng phủ các ca dễ lọt (biên tiền lẻ, idempotency `200`/`409`, race condition, AuthZ `403`, DB oracle, AI injection). |
| `10:30–11:45` | **Slide 8** | **Đầu ra cho Dev & PM:** `BUG-XX.html` (chỉ có khi chắc chắn bug thật, kèm `curl` repro 1 dòng, ảnh chụp, file/hàm nghi ngờ, hỏi Human trước khi tạo Jira) + Final Report 10 giây hiểu ngay (`D/N · A/N · V/N · VA/A` + GitHub PR). |
| `11:45–13:45` | **Slide 9** | **LIVE DEMO 2 phút:** Kể kết quả chạy smoke thật hôm qua (bắt 1 bug giả `TC-05`, 2 phantom assertions, 1 assert lỏng `TC-02`, 1 bug thật `TC-07`), chạy 3 lệnh Terminal CLI + mở tab `istqb-bug-report-template.html`. |
| `13:45–15:00` | **Slide 10** | **Phối hợp Dev × QA từ sprint tới & Q&A:** Xin góp ý trực tiếp từ anh em Dev! |

---

## 2. 3 Lệnh Live Demo Terminal (Slide 9)

```bash
# 1. Toàn bộ validator + 15/15 Gate Tests PASS
npm test

# 2. Thử tự làm tự chấm (trùng session) -> CLI chặn ngay (SELF_REVIEW)
node scripts/qa-gate.mjs check-separation \
  --producer-session s1 --verifier-session s1 \
  --producer-agent qa-executor --verifier-agent qa-verifier

# 3. Thử V=8/8 nhưng có 1 P1 FAIL mà đòi READY -> CLI chặn ngay (READY_BLOCKED)
node scripts/qa-gate.mjs check-coverage \
  --n 8 --d 8 --a 8 --v 8 --va 8 --failed 1 --p1-failed 1 --verdict READY
```

---

## 3. 5 Câu Hỏi Dev Hay Hỏi Nhất & Cách Đáp Gọn

| Dev hỏi | Đáp ngắn, thẳng vào kỹ thuật |
| :--- | :--- |
| **1. "Sao không để 1 agent chạy hết cho nhanh, bày 5 agent làm gì?"** | Vì chính lỗi **Same-Context Bias** ở Slide 2: khi 1 session vừa viết vừa verify, nó bỏ qua chính phantom assertion nó vừa sinh. Tách phiên `qa-verifier` là cách duy nhất bắt sống mấy lỗi kiểu `undefined === undefined`. Còn bug fix nhỏ thì chạy `Fast-Track` rất gọn (chỉ 3 bước). |
| **2. "Cơ chế này có làm chậm tốc độ merge PR của Dev không?"** | Không — `Fast-Track` chạy song song `PAR-*` cực nhanh; chỉ ticket chạm tiền, Auth, Migration hoặc AI mới bật `Full`. Ngược lại còn giúp Dev đỡ tốn thời gian debug bug giả. |
| **3. "Dev tự viết unit/integration test bằng AI rồi thì QA còn cần làm gì?"** | Dev test sâu ở tầng implementation/unit; QA tập trung **Spec vs Code, biên nghiệp vụ, AuthZ cross-user, race condition, DB reconciliation**, và review ngược Pass 2 xem bộ test có xanh giả không. |
| **4. "Lưu link tài liệu và `.env` cho AI có lộ secret không?"** | Workspace tách riêng ngoài repo code; `DATA.md` chỉ ghi **đường dẫn `.env` local + tên biến**, tuyệt đối không lưu giá trị secret, và có script quét leak tự động. |
| **5. "Dev dùng bộ này hỗ trợ tự review PR của mình được không?"** | Quá được! Có thể mượn riêng skill `pr-review-qa` (Pass 2 săn phantom test) hoặc `qa-gate.mjs` dùng trực tiếp trên Claude Code / Codex / Antigravity. |
