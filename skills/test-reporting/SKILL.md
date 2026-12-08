---
name: test-reporting
description: Generates honest, audience-tailored QA reports in Stage 03 (03-verdict-report.md) where qa-verifier locks independent verdicts and coverage metrics (D/N, A/N, V/N, VA/A) and qa-reporter drafts decision-first views for Engineering Managers, Developers, and Product Managers enforced by scripts/qa-gate.mjs. Use at the end of a ticket run, sprint, or release candidate check.
---

# Test Reporting — Honest, Evidence-Backed QA Communication

Skill này vận hành ở giai đoạn **`03-verify-and-report`** (`03-verdict-report.md`) theo nguyên tắc **khóa số liệu trước, biên tập sau**: **`qa-verifier`** xác minh độc lập và khóa cứng `Verdict` cùng bộ chỉ số coverage (`D/N`, `A/N`, `V/N`, `VA/A`), sau đó **`qa-reporter`** (trong chế độ `full`) biên tập báo cáo theo đúng góc nhìn của từng đối tượng người đọc mà **không được sửa đổi số liệu hay Verdict đã khóa**.

> [!TIP]
> - Xem công thức chi tiết, quy tắc xử lý mẫu số `= 0` (`N/A`, không bao giờ là `100%`), ví dụ tính toán thực tế (`N = 20`), và ma trận Verdict tại [`references/coverage-metrics-contract.md`](./references/coverage-metrics-contract.md).
> - Xem quy trình xuất cặp tài liệu chuẩn **AI SDLC (`test-plan.md` + `qa-report.md`)**, bố cục Evidence ngoài Git, checklist 6 điểm và mở Pull Request lên GitHub qua `git worktree` tại [`references/ai-sdlc-pr-delivery.md`](./references/ai-sdlc-pr-delivery.md).

## 4 Non-Negotiable Honesty Rules

1. **Screen 1 = Reality First:** Màn hình đầu tiên của `03-verdict-report.md` **phải** hiển thị ngay: `Verdict`, `Failures / Blockers`, `Residual Risks`, và `Unverified / Deferred Gaps` — tuyệt đối không giấu rủi ro ở cuối trang.
2. **Separate Coverage from Pass Rate:** Luôn trình bày bộ 4 chỉ số phủ **`D/N` (Designed / N)**, **`A/N` (Automated / N)**, **`V/N` (Verified / N)**, **`VA/A` (Verified-by-Automation / A)** tách biệt hoàn toàn với `1st-Try Pass Rate` và `Flaky Rate`.
3. **Zero Unmeasured Claims:** Tuyệt đối không viết các tuyên bố không có số đo gốc như *"tiết kiệm 70% thời gian"*, *"tăng 5x năng suất"*, hay *"đảm bảo 0 bug"*. Nếu nêu thời lượng, chỉ ghi số liệu đo thực tế (ví dụ: `CI wall-clock duration: 4m 18s`).
4. **Machine-Verified Gate + Human Sign-Off:** Trước khi trình báo cáo, bắt buộc chạy `scripts/qa-gate.mjs check-coverage` để xác nhận tính nhất quán toán học và chặn `READY` giả; quyền quyết định Go/No-Go cuối cùng **luôn thuộc về con người**.

## Honest Coverage Formula & Execution Quality Contract

| Nhóm chỉ số | Chỉ số | Công thức chính xác | Ý nghĩa cốt lõi |
| :--- | :--- | :---: | :--- |
| **Coverage (Độ phủ phạm vi)** | **`D/N`** | `Designed / N` | Tỷ lệ test case trong phạm vi (`N`) đã được **Designed** có Oracle rõ ràng. |
| | **`A/N`** | `Automated / N` | Tỷ lệ trong `N` đã được **Automated** chạy được trong repo/CI (không tính skip/phantom). |
| | **`V/N`** | `Verified / N` | Tỷ lệ trong `N` đã được **Verified độc lập** bởi `qa-verifier` trên đúng build hiện tại. |
| | **`VA/A`** | `Verified-by-Automation / A` | Tỷ lệ test tự động (`A`) thực sự đã chạy & được xác minh trên build hiện tại (`VA <= A` và `VA <= V`). |
| **Execution Quality** | `Passed (1st try)` | `Passed_1st_Try / Executed` | Số case Pass ngay lần chạy đầu tiên (`retry = 0`). |
| | `Flaky (Retry-Pass)` | `Retry_Pass / Executed` | Số case Fail lần 1 nhưng Pass khi retry — **tách riêng**, không cộng vào `1st-Try Pass`. |
| | `Failed` / `Blocked` | Đếm trực tiếp | Số case thất bại thật hoặc bị chặn không thể xác minh. |

> [!CAUTION]
> **Anti-Vanity Metric & Zero-Denominator Rule:**
> - Nếu `V/N = 12/20 (60%)` và 12 case đó đều Pass, tuyệt đối không viết tiêu đề *"Pass Rate 100% — Sẵn sàng Release!"*. Phải ghi rõ: `Verified Coverage: 12/20 (60%) — 8 cases UNVERIFIED`.
> - Nếu mẫu số bằng `0` (`N = 0` hoặc `A = 0`), tỷ lệ phần trăm bắt buộc hiển thị **`N/A`** — **tuyệt đối không hiển thị `100%`**!

## Automated Gate Verification (`scripts/qa-gate.mjs`)

Trước khi `qa-reporter` phát hành bản thảo `03-verdict-report.md`, chạy lệnh kiểm chứng bắt buộc từ dữ liệu `qa-verifier` đã khóa:

```bash
# 1. Xác nhận phân tách vai trò giữa producer và verifier
node scripts/qa-gate.mjs check-separation \
  --producer-session "<producer_session>" \
  --verifier-session "<verifier_session>" \
  --producer-agent qa-executor \
  --verifier-agent qa-verifier

# 2. Xác nhận bất biến toán học coverage & chặn READY khi V < N hoặc N = 0
node scripts/qa-gate.mjs check-coverage \
  --n 20 --d 20 --a 14 --v 16 --va 12 --verdict BLOCKED
```

## Audience-Tailored Report Templates (`qa-reporter`)

Trong **`fast-track`** mode, `qa-verifier` xuất gọn Block 1 + danh sách lỗi chính. Trong **`full`** mode, `qa-reporter` xuất đầy đủ 3 góc nhìn:

### 1. Executive / Engineering Manager View (Decision-First)
- **Header:** Ticket / Release ID, Mode (`fast-track` | `full`), Target Env & Build Commit SHA, **Locked QA Verdict** (`READY` | `READY WITH RISKS` | `NOT READY` | `BLOCKED`), và trạng thái `qa-gate.mjs`.
- **Top Risks & Blockers (Screen 1):** Tối đa 5 mục quan trọng nhất (Failure `P1/P2`, Unverified gaps, Residual Risks + Mitigation).
- **Coverage vs Execution Table:** Bảng `D/N`, `A/N`, `V/N`, `VA/A` tách riêng với `Passed (1st try)` / `Flaky` / `Failed` (phân tầng theo `P1`, `P2`, `P3`).
- **Human Release Sign-Off Block:**
  ```markdown
  ### Release Sign-Off (Human Decision Required)
  - **QA Recommendation (Locked by `qa-verifier`):** READY WITH RISKS
  - **qa-gate.mjs check-coverage:** PASS
  - **Decision:** [ ] Approved for Release  [ ] Hold / Fix Required
  - **Approver & Timestamp:** ______________________
  ```

### 2. Developer View (Actionable & Debug-Ready)
- Danh sách `Failed` & `Flaky` test cases kèm: `TC-ID`, endpoint/spec file, lệnh chạy tái hiện tối thiểu (`repro command`), **`request_id`**, link `trace.zip` / `evd.jsonl` / SQL output, và phân loại root cause từ `qa-reviewer-debugger` (`Product Bug` / `Spec Gap` / `Test Issue` / `Env Issue`).

### 3. Product Manager View (Requirement & User Impact)
- Bảng đối chiếu trực tiếp từng Acceptance Criterion (`A1..An`) -> trạng thái (`Verified Pass` / `Fail` / `Deferred` / `Blocked`).
- Tác động thực tế tới người dùng cuối (User-facing impact) của từng lỗi hoặc hạng mục bị `Deferred`.
- Danh sách `Open Spec Gaps` cần PM chốt trước khi mở rộng phạm vi.

### 4. AI SDLC Artifact & GitHub PR Delivery Mode *(Tùy chọn cho quy trình nộp PR tài liệu QA)*
Khi dự án áp dụng quy trình **AI SDLC** (nộp `test-plan.md` và `qa-report.md` vào kho tài liệu `<product-docs-repo>`):
1. Đọc lại trạng thái ticket & **Spec Revision (short commit SHA)** (chỉ đọc; ghi chênh lệch vào `Notes`, không tự sửa Jira).
2. Xuất cặp nháp `test-plan.md` + `qa-report.md` kèm **Open Items**, lịch sử đổi trạng thái (`PARTIAL → VERIFIED-PASS (QA manual)`), phân tách ca AI chạy vs thiết bị thật/emulated, và liên kết Evidence ngoài Git (`<evidence-page>#TC-ID`).
3. Chạy trọn vẹn **Checklist 6 điểm trước submit** trong [`references/ai-sdlc-pr-delivery.md`](./references/ai-sdlc-pr-delivery.md) và trình **Human Gate 2**.
4. Sau khi con người duyệt rõ ràng, bàn giao cho **`qa-chief`** mở `git worktree` → nhánh `qa/<TICKET-ID>-<slug>` → kiểm quyền push → tạo PR lên GitHub (`qa-reporter` không tự chạy lệnh `git`/`gh`).

## Pre-Send Honesty Audit Checklist
- [ ] `Verdict` và bộ số liệu `D/N`, `A/N`, `V/N`, `VA/A` do **`qa-verifier`** khóa ở phiên độc lập (`qa-gate.mjs check-separation` = PASS); **`qa-reporter`** không tự chỉnh sửa số liệu.
- [ ] `qa-gate.mjs check-coverage` trả `PASS` (không vi phạm `0 <= d,a,v <= n`, `0 <= va <= a`, `va <= v`, mẫu số `0` là `N/A`, không gắn `READY` khi `v < n` hoặc `n === 0`).
- [ ] `Verdict`, Failures, Residual Risks và Unverified Gaps xuất hiện ngay trên **Màn hình 1**.
- [ ] Không có số liệu ước đoán hoặc tuyên bố tiết kiệm thời gian không có nguồn đo.
- [ ] Mọi kết luận `Pass` của `P1` đều gắn liên kết bằng chứng (`02-execution-evidence.md`, `evd.jsonl`, SQL log, Playwright trace).
- [ ] Có khối **Human Release Sign-Off** rõ ràng ở cuối báo cáo.
