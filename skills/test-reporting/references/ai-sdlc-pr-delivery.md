# AI SDLC Artifact & GitHub PR Delivery Protocol

> Tài liệu tham chiếu cho `qa-reporter` (soạn nháp + chạy checklist 6 điểm, `read-only-plus-draft`) và `qa-chief` (tạo branch/PR trên GitHub **chỉ sau Human Gate 2**) khi dự án vận hành theo quy trình **AI SDLC** (Intent → Spec → Plan → Code → Staging → QA Artifact PR → Release).

## 1. Đọc lại Ticket & Spec Revision (Read-Only Alignment)

Trước khi chốt báo cáo AI SDLC, `qa-reporter` (hoặc `qa-chief`) đọc lại nguồn sự thật hiện tại (**tuyệt đối không tự sửa Jira/Tracker**):

| Trạng thái Ticket (ví dụ Jira/Linear) | Ý nghĩa trong AI SDLC | Hành động QA được phép |
| :--- | :--- | :--- |
| `Backlog` / `To Specs` | Intent/Spec đang soạn | Chỉ đọc trước, chưa chốt Test Plan cuối |
| `Ready for Development` | Spec đã được duyệt | Chốt `test-plan.md` gắn đúng **Spec Revision (short commit SHA)** |
| `On Staging` | Build staging đã bàn giao | Thực thi Stage 02 → Verify Stage 03 → Soạn `qa-report.md` |
| `QA Passed` / `Ready for Release` | Đã ghi nhận kết quả QA | Theo dõi review PR tài liệu QA & bổ sung evidence còn thiếu |

- Nếu trạng thái ticket lệch với thực tế (ví dụ đã test trước khi chuyển `On Staging` hoặc chưa xác nhận được `deployed_commit`), ghi rõ vào mục **`Notes`** / **`Open items`** của `qa-report.md` và nhắc con người đồng bộ — **không tự đổi trạng thái ticket**.

---

## 2. Cấu trúc Cặp File Chuẩn AI SDLC (`test-plan.md` + `qa-report.md`)

Hai tệp Markdown (thường viết tiếng Anh chuẩn kỹ thuật, trích nguyên văn chuỗi UI theo ngôn ngữ hiển thị thực tế vì đó là bằng chứng) nộp vào kho tài liệu sản phẩm (`<product-docs-repo>/changes/<TICKET-ID>-<slug>/qa/`):

### 2.1. `test-plan.md` (từ Stage 01)
- Ghi rõ **Spec Revision** (short commit SHA), **Scope** (`Tested`, `Not tested` kèm lý do, và các nhóm **Regression** viết thành ca kiểm cụ thể).
- Mỗi test case là một mục danh sách có `Case ID` cố định ánh xạ tới yêu cầu `R<n>` (hoặc `A<n>`):
  - `- TC-1.1 happy · API · R1 · POST /orders with SAVE10 at exact 50000 boundary -> HTTP 201, totalCents 45000, stock decremented by 1`
- Ghi rõ thiết bị thực tế vs giả lập (`real device` vs `emulated`), tuyệt đối không chứa mật khẩu hay PII khách hàng.

### 2.2. `qa-report.md` (từ Stage 03)
```markdown
# QA Report: MS-204 Tiered Coupon & Checkout (staging, 2026-06-15)

## Result
Pass (with Open Items). 18 of 18 cases pass (14 feature cases, 4 regression checks).
Regression: green.

## Open Items
- `TC-12`: Real-device iOS Safari screenshot pending QA upload (`⏳ pending QA image`).
- Deployed staging commit confirmed via PR #412 + staging URL + run timestamp.

## Requirement Coverage (Locked by `qa-verifier`, N = 6)
- Designed: `6/6 (100%)` · Automated: `5/6 (83.3%)` · Verified: `6/6 (100%)` · Verified-by-Automation: `5/5 (100%)`

## Cases
- TC-1.1  VERIFIED-PASS (2026-06-15, AI + API script) · script data, no image · `evidence/evd.jsonl#TC-1.1`
- TC-2.1  PARTIAL 2026-06-14 -> VERIFIED-PASS 2026-06-15 (QA manual) · `<evidence-page>#TC-2.1`
- TC-6.1  NOT RUN · sandbox maintenance (logged in Open Items)

## Bugs
- (Real defects only — out-of-scope observations stay outside Bugs)

## Notes
- Spec revision: `<commit-sha>` · Deployed build: `<build-sha or not confirmed>`
- Environment & Limits: Node 24 / Chromium 136 (emulated viewport ≠ real iOS Safari device)
- Evidence location: `<wiki-or-storage-url>/MS-204-evidence`
```

---

## 3. Quy ước Lưu trữ Evidence Ngoài Git (2 Lớp)

Không nhồi hàng chục ảnh chụp màn hình nặng vào Git repo tài liệu:

1. **Trang/File Report gọn (không nhồi ảnh):** Chứa bảng tổng quan trạng thái + bảng từng `Case ID` có cột `Exec Status → Verify Status` và liên kết ngắn (`#TC-1.1`) trỏ sang phụ lục bằng chứng.
2. **Trang Phụ lục / Thư mục `evidence/` theo `Case ID`:**
   - Đặt tên tệp theo quy ước `<TC-ID>-<variant>.<ext>` (ví dụ: `TC-05-320px.png`, `TC-08-trace.zip`, `evd.jsonl`, `RO-01-stock-snapshot.txt`).
   - Ghi rõ ca nào kiểm bằng **script data** (`script data, no image`), ca nào chạy trên **emulated**, ca nào chạy trên **real device**, và ca nào đang chờ ảnh QA (`pending QA image`).
   - Khi cập nhật trang wiki/Confluence đã tồn tại, **luôn đọc phiên bản hiện tại trước khi ghi đè** để không làm mất chỉnh sửa tay của người dùng.

---

## 4. Checklist 6 Điểm Bắt Buộc Trước Khi Mở PR (`qa-reporter`)

- [ ] **1. Khớp chuỗi Spec:** Tiêu đề, thông báo lỗi, URL và quy tắc số học trong `test-plan.md` khớp chính xác với `spec.md` ở commit đã chốt.
- [ ] **2. Khớp 1-1 Case ID & Số đếm:** Không trùng ID; danh sách `TC-ID` trong `test-plan.md` khớp 100% với `qa-report.md`; tổng đếm ở phần `Result` khớp từng dòng.
- [ ] **3. Đồng bộ Status & Ngày:** Trạng thái (`Exec Status` / `Verify Status`) và ngày chạy nhất quán giữa báo cáo Git, file `.csv` và phụ lục Evidence.
- [ ] **4. Sạch Secret & PII:** Đã quét chắc chắn không lọt token, email thật, mật khẩu hay dữ liệu khách hàng trong Markdown lẫn ảnh đính kèm.
- [ ] **5. Liên kết sống:** Mọi link tới Spec, PR code và Evidence mở được (hoặc ghi rõ vị trí nếu reviewer cần quyền truy cập không gian QA).
- [ ] **6. Định dạng sạch:** Các dòng `TC-*` là list item chuẩn Markdown (`- TC-...`) để không bị gộp thành 1 đoạn văn; tôn trọng formatter của repo đích (nếu có).

---

## 5. Đưa lên GitHub bằng Worktree & Pull Request (`qa-chief` — CHỈ SAU HUMAN GATE 2)

> [!CAUTION]
> **`qa-reporter` tuyệt đối KHÔNG chạy lệnh `git` hay `gh`.** Chỉ sau khi con người phê duyệt rõ ràng nội dung `test-plan.md`, `qa-report.md` và cho phép tạo PR tại **Human Gate 2**, **`qa-chief`** mới thực hiện:

1. **Kiểm tra quyền push trước:**
   ```bash
   gh api repos/<org>/<product-docs-repo> -q .permissions.push
   ```
   *(Nếu trả về `false`, dừng lại báo người dùng xin quyền Write hoặc quy trình fork.)*
2. **Tạo `git worktree` riêng từ `main` mới nhất** để không làm bẩn nhánh đang làm dở:
   ```bash
   git worktree add ../wt-qa-MS-204 -b qa/MS-204-tiered-coupon origin/main
   ```
3. **Đặt đúng 2 file** vào thư mục QA của ticket (`changes/MS-204-tiered-coupon/qa/test-plan.md` & `qa-report.md`), đọc lại toàn văn lần cuối trước khi commit.
4. **Commit & Mở Pull Request** với tiêu đề `[MS-204] docs(qa): add test plan and QA report` (thân PR tóm tắt Result, Honest Coverage `D/N · A/N · V/N · VA/A`, link Evidence, và Open Items).
5. **KHÔNG BAO GIỜ tự làm:** tự merge PR, tự duyệt gate thay người khác, tự comment/chuyển trạng thái Jira hoặc tự bắn tin nhắn Slack khi chưa có lệnh xác nhận riêng cho từng hành động đó.
