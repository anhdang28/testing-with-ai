---
name: bug-reporting
description: Verifies suspected defects through immediate qa-reviewer-debugger triage before generating an ISTQB CTFL v4.0.1 compliant standalone HTML Bug Report artifact with full test data, screenshots, and raw evidence, then prompts the Human whether to create a new Jira Bug, comment on a specific ticket, or keep local draft only. Use whenever qa-executor encounters a FAIL during Stage 02 execution or qa-reporter compiles verified defects in Stage 03.
---

# Bug Reporting — Verified Triage & ISTQB HTML Defect Artifact

Skill này đảm bảo **không bao giờ spam bug giả (false positive)** cho team Dev, đồng thời cung cấp cho QA/Dev/PM một **HTML Defect Report chuẩn ISTQB CTFL v4.0.1 (§5.5 Defect Management)** có đủ dữ liệu test, ảnh chụp, log/trace, và chỉ đẩy lên Jira sau khi con người phê duyệt rõ ràng.

> [!TIP]
> Mở xem ngay mẫu artifact HTML hoàn chỉnh (có thể mở trực tiếp trên trình duyệt để demo cho team QA) tại [`references/istqb-bug-report-template.html`](./references/istqb-bug-report-template.html).

---

## 1. Luồng Xử lý Bug Bắt buộc (4 Bước Khép kín)

```mermaid
flowchart TD
    FAIL["1. qa-executor gặp FAIL ở Stage 02 (Lưu raw evidence, KHÔNG cleanup)"] --> TRIAGE["2. Gọi ngay qa-reviewer-debugger (Mode B: root-cause-debug)"]
    TRIAGE --> CLASS{"Xác nhận chắc chắn là Product Bug?"}
    CLASS -->|"Test Issue / Env Issue / Flaky"| FIX_TEST["Không tạo Bug Report sản phẩm -> Sửa test / Báo BLOCKED Env"]
    CLASS -->|"Spec Gap"| OQ["Đẩy về qa-chief -> Gom OPEN QUESTION hỏi PM/Human"]
    CLASS -->|"CONFIRMED Product Bug"| HTML["3. qa-executor xuất HTML Artifact chuẩn ISTQB (tickets/<ID>/bugs/BUG-XX.html)"]
    HTML --> ASK{"4. Trình HTML cho Human & Hỏi hành động Jira"}
    ASK -->|"Tạo Jira Bug mới"| JIRA_NEW["qa-chief tạo Bug Ticket mới trên Jira (kèm link/evidence)"]
    ASK -->|"Comment vào ticket đích"| JIRA_CMT["qa-chief comment vào Ticket Key mà Human chỉ định"]
    ASK -->|"Chỉ giữ local draft"| LOCAL["Giữ tickets/<ID>/bugs/BUG-XX.html (status: DRAFT)"]
```

### Ranh giới Trách nhiệm (Separation of Duties)
1. **`qa-executor` (Phát hiện & Soạn HTML Artifact)**:
   - Ngay khi một `Case ID` chuyển `Exec Status = FAIL`, lập tức chụp đủ bằng chứng (screenshot, Playwright `trace.zip`, HTTP request/response đã redact secret, SQL read-only snapshot, console/server log) — **cấm cleanup**.
   - **Bắt buộc báo ngay sang `qa-reviewer-debugger` (qua `qa-chief`)** để xác minh lỗi trước khi soạn bug report.
   - Sau khi `qa-reviewer-debugger` xác nhận `CONFIRMED Product Bug`, xuất artifact HTML tại `tickets/<TICKET-ID>/bugs/BUG-XX.html`.
2. **`qa-reviewer-debugger` (Cổng Kiểm định Chống Bug Giả — `strict-read-only`)**:
   - Dùng [`root-cause-debug`](../root-cause-debug/SKILL.md) dựng timeline + 2–3 giả thuyết cạnh tranh để phân định rõ **`Product Bug`** vs `Test Issue` / `Env Issue` / `Spec Gap` / `Flaky`.
   - Chỉ khi `Product Bug` được chứng minh bằng bằng chứng đối chiếu nguồn gốc thì mới cấp dấu **`CONFIRMED Product Bug`** (kèm suspected layer/symbol & blast radius).
3. **`qa-chief` (Cổng Hành động Jira sau khi Human duyệt)**:
   - Trình đường dẫn file `BUG-XX.html` + tóm tắt 5 dòng cho Human và **bắt buộc hỏi lựa chọn Jira**.
   - Chỉ thực thi tạo Jira Bug mới hoặc comment vào Jira Ticket đích **sau khi Human trả lời rõ ràng** (`qa-executor` và `qa-reporter` không tự ý ghi lên Jira).

---

## 2. Chuẩn Nội dung Bug Report theo ISTQB CTFL v4.0.1 (§5.5)

Mọi file `tickets/<TICKET-ID>/bugs/BUG-XX.html` phải chứa đầy đủ **11 khối chuẩn ISTQB** sau (thiếu bất kỳ khối bắt buộc nào → chưa đạt chuẩn gửi Dev):

| # | Trường chuẩn ISTQB | Yêu cầu bắt buộc | Ví dụ chuẩn (`MiniShop ↔ Wallet ABC`) |
| :---: | :--- | :--- | :--- |
| 1 | **Unique Defect ID & Title** | `BUG-XX` + `[Module] Triệu chứng cụ thể — Điều kiện kích hoạt` | `BUG-01: [Checkout] Lệch 1 VND khi ký HMAC với Wallet ABC trên đơn lẻ 99,999 VND` |
| 2 | **Defect Metadata & Traceability** | Ngày giờ (`UTC`), Author (`qa-executor`), Triaged By (`qa-reviewer-debugger`), Ticket gốc, `REQ-ID`, `TC-ID`, Trạng thái (`DRAFT` / `REPORTED`) | `Ticket: MS-204 · REQ-02 · TC-05 · Status: DRAFT` |
| 3 | **Environment & Build Context** | `target_env`, `build_sha`, URL/Endpoint, OS / Browser / Device / Viewport | `staging · commit 9c4e21a · POST /api/v1/checkout/pay · Chromium 134 / Desktop 1440x900` |
| 4 | **Severity, Priority & Reproducibility** | Tách rõ **Severity** (`S1 Blocker` / `S2 Critical` / `S3 Major` / `S4 Minor`) và **Priority** (`P0`..`P3`) + Tỷ lệ tái hiện (`Always 3/3`, `Intermittent 2/5`) | `Severity: S2 Critical · Priority: P0 · Reproducibility: Always (3/3)` |
| 5 | **Preconditions & Structured Test Data** | Bảng dữ liệu test đầy đủ (User alias trong `DATA.md`, input payload, mã voucher, `order_id`, trạng thái DB ban đầu) — **che/redact 100% token & password** | `User: qa_user_a · Order: 99,999 VND · Voucher: SALE10 (10%) · order_id: qa_ms204_par1_20260412_a9f` |
| 6 | **Steps to Reproduce (Minimal & Deterministic)** | Các bước đánh số `1..n` tối giản + lệnh tái hiện 1 dòng (`curl` hoặc `npx playwright test ...`) | `1. Đăng nhập qa_user_a → 2. Tạo giỏ 99,999 VND → 3. Áp mã SALE10 → 4. Chọn thanh toán Wallet ABC` |
| 7 | **Expected vs Actual Result** | So sánh song song **Expected** (neo đúng AC `CONFIRMED`) vs **Actual** (mã HTTP, thông báo lỗi, trạng thái UI/DB thực tế) | `Expected: HTTP 200, discount = 9,999 VND, payable = 90,000 VND` vs `Actual: HTTP 400 SIGNATURE_MISMATCH (client gửi 89,999.1)` |
| 8 | **Verified Root Cause Triage (`qa-reviewer-debugger`)** | Kết luận `CONFIRMED Product Bug`, bảng 2–3 giả thuyết đã loại trừ, component/symbol nghi ngờ (`file :: symbol()`) | `H1 (Rounding mismatch): CONFIRMED · H2 (Wrong staging secret): RULED OUT · Anchor: priceCalculator.ts :: applyVoucherStack()` |
| 9 | **Full Evidence Gallery (Ảnh chụp + Raw Artifacts)** | Nhúng ảnh chụp màn hình (`<img src="../evidence/TC-05-fail.png">` + chú thích), link Playwright `trace.zip`, HTTP trace (`request_id`), SQL read-only snapshot, console/server log | `../evidence/TC-05-fail.png`, `../evidence/TC-05-trace.zip`, `request_id: req_7a1c9f`, `../evidence/RO-02-order.txt` |
| 10 | **Impact & Workaround** | Ảnh hưởng người dùng / tài chính / luồng liên quan (blast radius) + giải pháp tạm (nếu có) | `100% đơn giá lẻ thanh toán qua Wallet ABC bị chặn thanh toán; không có workaround cho user cuối` |
| 11 | **Copy-Ready Jira / GitHub Snippet** | Khối văn bản đã format sẵn Markdown / Jira Wiki nằm ngay trong file HTML để Human kiểm tra nội dung trước khi duyệt push | Khối `<pre>` có nút Copy nội dung chuẩn để dán/push |

---

## 3. Quy chuẩn Đóng gói Artifact HTML (`tickets/<ID>/bugs/BUG-XX.html`)

- **Self-contained & Review-Friendly:** File HTML dùng CSS nội tuyến gọn đẹp (mở trực tiếp bằng trình duyệt không cần server hay internet), có badge màu phân biệt `Severity`, `Priority`, `CONFIRMED Product Bug`, bảng Test Data, khối so sánh `Expected` vs `Actual`, và khung hiển thị **ảnh chụp màn hình (`<img>`)** + danh sách link tới `../evidence/*`.
- **Ảnh chụp màn hình & Evidence đường dẫn tương đối:** Luôn đặt ảnh và trace trong `tickets/<ID>/evidence/` và trỏ đường dẫn tương đối (`../evidence/TC-XX-fail.png`) để giữ nguyên hiển thị khi nén thư mục gửi team hoặc mở cục bộ. Nếu là bug API/DB không có UI, ghi rõ `"API/DB Defect — No UI Screenshot (see HTTP/SQL evidence below)"` thay vì để ảnh vỡ.
- **Zero Secret Leakage:** Trước khi ghi HTML, bắt buộc redact mọi `Authorization: Bearer ...`, `Cookie`, `API Key`, `HMAC Secret`, password thật (thay bằng `<REDACTED>`).

---

## 4. Cổng Hỏi Human trước khi Push / Comment Jira (Bắt buộc)

Ngay sau khi tạo xong `tickets/<ID>/bugs/BUG-XX.html`, agent **bắt buộc dừng lại**, đưa đường dẫn file HTML cho Human xem trước và hỏi đúng mẫu sau:

```markdown
### Bug Report Ready for Review (`BUG-01`)
- **HTML Artifact:** `tickets/<TICKET-ID>/bugs/BUG-01.html`
- **Triage Verdict:** `CONFIRMED Product Bug` (verified by `qa-reviewer-debugger`)
- **Title:** `[Checkout] Lệch 1 VND khi ký HMAC với Wallet ABC trên đơn lẻ 99,999 VND`
- **Severity / Priority:** `S2 Critical` / `P0` | **Linked Case:** `TC-05` (`REQ-02`)
- **Evidence attached:** Screenshot (`TC-05-fail.png`), Playwright trace (`TC-05-trace.zip`), HTTP `req_7a1c9f`, SQL snapshot (`RO-02`)

**Bạn muốn mình xử lý tiếp bug này thế nào?**
1. **Tạo Bug Ticket mới trên Jira** (cho mình biết Project Key / Assignee / Parent Ticket nếu cần).
2. **Comment trực tiếp vào một Jira ticket có sẵn** (cho mình biết **Ticket Key** cần comment, ví dụ `MS-204`).
3. **Chỉ giữ bản nháp HTML cục bộ** (chưa push hay comment lên Jira).
```

> [!CAUTION]
> **Hard Prohibition:** Tuyệt đối **KHÔNG** tự động gọi Jira API/MCP để tạo Bug mới hoặc comment vào bất kỳ ticket nào khi Human chưa trả lời chọn phương án `1` hoặc `2`. Nếu chọn `1` hoặc `2`, chỉ `qa-chief` thực thi thao tác ghi Jira đã được phê duyệt và ghi lại Jira Bug URL vào `02-execution-evidence.md`.

---

## 5. Pre-Report Checklist

- [ ] `qa-reviewer-debugger` đã xác minh đây chắc chắn là **`CONFIRMED Product Bug`** (đã loại trừ `Test Issue` / `Env Issue` / `Spec Gap`).
- [ ] Artifact HTML tại `tickets/<ID>/bugs/BUG-XX.html` có đủ **11 trường chuẩn ISTQB CTFL v4.0.1**.
- [ ] Có đủ **Test Data** (đã redact secret), **Minimal Steps to Reproduce**, **Expected vs Actual**, và **ảnh chụp màn hình / raw evidence** không bị gãy link.
- [ ] Đã gửi link HTML cho Human review và **hỏi rõ lựa chọn**: tạo Jira Bug mới / comment vào ticket nào / giữ local draft.
- [ ] Không có hành động push/comment Jira nào chạy trước khi Human đồng ý.
