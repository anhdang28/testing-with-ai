---
name: test-case-design
description: Designs risk-based, non-redundant test cases using ISTQB black-box techniques (Equivalence Partitioning, 2-value/3-value BVA, Decision Tables, State Transitions, Error Guessing) with Automation Decisions and a Requirements Traceability Matrix. Use after spec refinement when creating test suites, reviewing coverage gaps, or pruning redundant test cases.
---

# Test Case Design — ISTQB & Risk-Based Suite Architecture

Skill này chuyển hóa các Numbered Testable Statements (`A1, A2, ...`) thành bộ test case sắc gọn, phủ tối đa rủi ro với số lượng test tối thiểu, gắn sẵn quyết định tự động hóa và ma trận truy vết.

> [!TIP]
> Để tra cứu nhanh công thức chọn kỹ thuật EP, 2-value/3-value BVA, Decision Table, State Transition và tiêu chí kiểm thử AI/Probabilistic (CT-AI), đọc thêm [`references/istqb-techniques-quick-ref.md`](./references/istqb-techniques-quick-ref.md).

## Input & Output Contract

| Thành phần | Nội dung bắt buộc |
| :--- | :--- |
| **Input** | `A1..An` từ [`../spec-refinement/SKILL.md`](../spec-refinement/SKILL.md), tài liệu kiến trúc/API/UI, và giới hạn môi trường hiện có. |
| **Output** | (1) Technique Mapping, (2) Risk-Prioritized Test Case Table (`TC-001...`) trong `01-plan-and-cases.md`, (3) Automation Decision cho từng case, (4) Requirements Traceability Matrix (`A<n> <-> TC-ID`), và **(5) Optional `01-test-cases.csv`** (UTF-8 BOM, sẵn sàng mở trên Excel / Google Sheets để PM/Dev/QA review nhanh). |

## Step-by-Step Design Workflow

### Step 1 — Chọn Kỹ Thuật ISTQB Phù Hợp Theo Bản Chất Yêu Cầu

| Đặc điểm yêu cầu | Kỹ thuật ưu tiên |
| :--- | :--- |
| Miền giá trị số, độ dài chuỗi, ngưỡng tiền tệ/thời gian | **Equivalence Partitioning (EP)** + **2-value / 3-value BVA** |
| Tổ hợp nhiều điều kiện nghiệp vụ (quyền + trạng thái + gói dịch vụ) | **Decision Table** (rút gọn cột trùng lặp) |
| Vòng đời đối tượng (`DRAFT -> PAID -> SHIPPED -> REFUNDED`) | **State Transition** (cả valid transitions lẫn invalid transitions) |
| Bảo mật, concurrency, idempotency, lỗi mạng, dữ liệu dị biệt | **Error Guessing** & Risk-Based Checklists |
| Tính năng AI/LLM/ML (ví dụ `MiniShop SupportBot`) | **CT-AI Criteria** (Metamorphic, Grounding, Threshold Calibration) |

### Step 2 — Áp Dụng Quy Tắc Chống Trùng Lặp (Anti-Duplication Rule)

> [!IMPORTANT]
> **Anti-Duplication Rule:** Mọi test case được giữ lại **bắt buộc** phải phủ ít nhất một **partition, boundary, state transition, decision rule, hoặc failure mode khác biệt**. Nếu 2 test case kiểm tra cùng một nhánh logic và cùng một rủi ro, phải gộp hoặc loại bỏ 1 case.

- Không tách riêng 5 test case chỉ để nhập 5 chuỗi hợp lệ nằm trong cùng 1 valid equivalence partition.
- Khi dùng **3-value BVA** (cho miền tài chính/bảo mật cao rủi ro), chỉ giữ `{min-1, min, min+1}` và `{max-1, max, max+1}`; dùng **2-value BVA** `{min-1, min}` và `{max, max+1}` cho trường thông thường.

### Step 3 — Phân Mức Ưu Tiên Theo Rủi Ro (`P1–P3`)

| Priority | Tiêu chí rủi ro (Impact × Likelihood) | Yêu cầu thực thi |
| :--- | :--- | :--- |
| **`P1` (Critical)** | Mất tiền, sai số dư, rò rỉ dữ liệu/authz bypass, gãy luồng cốt lõi (checkout, login, chuyển tiền), hỏng dữ liệu DB. | Bắt buộc Verify 100% trước release. |
| **`P2` (High/Core)** | Nhánh phụ quan trọng, validation chính, xử lý lỗi chuẩn, tương thích giữa các vai trò. | Verify trong sprint; nếu hoãn phải ghi rõ vào Residual Risks. |
| **`P3` (Low/Edge)** | Ngoại lệ hiếm gặp, tinh chỉnh thẩm mỹ nhỏ, biên ít rủi ro. | Chạy khi đủ thời gian hoặc gom vào regression định kỳ. |

### Step 4 — Gán Quyết Định Tự Động Hóa (`Automation Decision`)

| Decision | Khi nào chọn |
| :--- | :--- |
| **`Reuse`** | Đã có test tự động hiện hữu (unit/API/E2E) phủ đúng rủi ro -> chỉ cần xác minh và tái sử dụng. |
| **`Automate`** | Case `P1/P2` ổn định, lặp lại trong CI/regression, oracle xác định rõ (API, DB, Playwright E2E). |
| **`Manual`** | Khám phá UX/visual tinh tế, luồng một lần (one-off migration), hoặc phụ thuộc phần cứng/bên thứ 3 khó giả lập. |
| **`Deferred`** | Rủi ro thấp (`P3`) hoặc bị chặn bởi hạ tầng chưa sẵn sàng -> bắt buộc ghi lý do + điều kiện mở lại. |

## Standard Test Case Table & Example (`Wallet ABC` Transfer)

| TC-ID | Trace (`A#`) | Priority | Technique & Distinct Coverage | Precondition & Test Data | Expected Result & Independent Oracle | Automation Decision |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `TC-001` | `A1` | `P1` | **BVA (Min valid):** `amount = 10,000 VND` | Ví nguồn có `100,000 VND`, tài khoản đích hợp lệ | API `200 OK`; DB ledger trừ nguồn `10,000`, cộng đích `10,000`, tổng hệ thống bất biến | `Automate` (API + SQL) |
| `TC-002` | `A2` | `P1` | **BVA (Below min):** `amount = 9,999 VND` | Ví nguồn có `100,000 VND` | API `422` (`MIN_AMOUNT_ERROR`); DB không phát sinh bản ghi `transactions` mới | `Automate` (API) |
| `TC-003` | `A3` | `P1` | **Error Guessing (Concurrency):** 2 request `80,000 VND` song song | Ví nguồn có `100,000 VND` | Đúng 1 giao dịch `200 OK`, 1 giao dịch `409/422`; số dư cuối `= 20,000 VND` (không âm) | `Automate` (API race test) |
| `TC-004` | `A4` | `P2` | **State Transition (Invalid):** Hủy giao dịch đã `SETTLED` | Giao dịch ở trạng thái `SETTLED` | API `409 Conflict` (`INVALID_STATE_TRANSITION`); trạng thái DB giữ nguyên `SETTLED` | `Automate` (API) |
| `TC-005` | `A5` | `P3` | **EP (UI Localization):** Hiển thị biên lai ngôn ngữ EN/VI | Giao dịch `SETTLED` trên mobile viewport | Định dạng số tiền và ngày giờ đúng locale, không tràn khung | `Manual` (UI exploratory) |

## Requirements Traceability Matrix (RTM)

Mỗi bộ test case **bắt buộc** kết thúc bằng bảng RTM để kiểm tra không bỏ sót yêu cầu và không có test case "mồ côi":

| Statement ID | Requirement Summary | Covered By (`TC-ID`) | Highest Priority | Coverage Status |
| :--- | :--- | :--- | :--- | :--- |
| `A1` | Chuyển tiền hợp lệ tại biên tối thiểu | `TC-001` | `P1` | `Designed` |
| `A2` | Chặn số tiền dưới ngưỡng tối thiểu | `TC-002` | `P1` | `Designed` |
| `A3` | Chống chi tiêu vượt số dư khi đồng thời | `TC-003` | `P1` | `Designed` |
| `A4` | Chặn hủy giao dịch đã hoàn tất | `TC-004` | `P2` | `Designed` |
| `A5` | Hiển thị biên lai đa ngôn ngữ | `TC-005` | `P3` | `Designed` |

## Export Excel / Google Sheets CSV Cho Review Nhanh (Optional)

Sau khi **`qa-executor`** hoàn tất bảng Test Cases trong `01-plan-and-cases.md` ở Stage `01-analyze-and-design`, có thể xuất thêm file `01-test-cases.csv` (chuẩn **UTF-8 BOM**, RFC-4180 quoting cho tiếng Việt có dấu, và tự động chống CSV formula injection với các ô bắt đầu bằng `=`, `+`, `-`, `@`) để chia sẻ cho PM/Dev/QA review thuận tiện trên Excel hoặc Google Sheets:

```bash
node scripts/qa-gate.mjs export-csv \
  runs/<ticket-id>/01-plan-and-cases.md \
  runs/<ticket-id>/01-test-cases.csv
```

## Verification Checklist
- [ ] Mọi statement `A1..An` đều ánh xạ tới ít nhất 1 `TC-ID` trong RTM (hoặc ghi rõ `Out of Scope / Deferred` kèm lý do).
- [ ] Mỗi test case nêu rõ kỹ thuật ISTQB và phần tử phủ riêng biệt (tuân thủ Anti-Duplication Rule).
- [ ] Mỗi test case đều có **Independent Oracle** rõ ràng, không chỉ ghi chung chung "hiển thị thành công".
- [ ] Các case `Automate` không phụ thuộc lẫn nhau theo thứ tự chạy (test-independent).
- [ ] (Tùy chọn) Đã xuất `01-test-cases.csv` bằng `qa-gate.mjs export-csv` khi stakeholder muốn review test case trên Excel / Google Sheets.
