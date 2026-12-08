# Coverage Metrics Contract & Verdict Criteria

Tài liệu chuẩn hóa công thức tính chỉ số cho skill [`../SKILL.md`](../SKILL.md) (do **`qa-verifier`** khóa số liệu và **`qa-reporter`** trình bày ở Stage `03-verify-and-report`), được kiểm tra tự động bởi [`../../../scripts/qa-gate.mjs`](../../../scripts/qa-gate.mjs).

## 1. Exact Metric Definitions & Mathematical Invariants

Gọi **`N`** là tổng số test case / kịch bản kiểm thử thuộc phạm vi đã chốt (Scoped Test Cases trong RTM tại `01-plan-and-cases.md`).

| Metric | Công thức | Định nghĩa chính xác | Anti-Gaming Guardrail |
| :--- | :--- | :--- | :--- |
| **`D/N`** | `Designed / N` | Tỷ lệ phạm vi đã có thiết kế test case rõ bước, test data và Independent Oracle. | Không tính các gạch đầu dòng mơ hồ chưa có Oracle; nếu `N = 0` -> **`N/A`**. |
| **`A/N`** | `Automated / N` | Tỷ lệ phạm vi đã được hiện thực hóa thành test tự động chạy được trong repo/CI. | Không tính test bị `skip`, `@quarantine`, hoặc Phantom Test không có assertion thật; nếu `N = 0` -> **`N/A`**. |
| **`V/N`** | `Verified / N` | Tỷ lệ phạm vi đã được **thực thi và xác minh độc lập** bởi `qa-verifier` trên **đúng build/commit hiện tại**. | Kết quả trên build cũ trước lần sửa code gần nhất **không** còn hiệu lực là `Verified`; nếu `N = 0` -> **`N/A`**. |
| **`VA/A`** | `Verified-by-Automation / A` | Tỷ lệ test tự động (`A`) thực sự được kích hoạt và xác minh trên build hiện tại (`VA`). | Phát hiện trường hợp "có nhiều test auto trên giấy (`A/N` cao) nhưng CI bỏ qua nên `VA/A` thấp"; nếu `A = 0` -> **`N/A`**. |
| **`1st-Try Pass Rate`** | `Passed_1st_Try / Executed` | Tỷ lệ case đạt ngay ở lần chạy đầu tiên (`retry = 0`). | **Không bao giờ** cộng `Flaky (Retry-Pass)` vào tử số. |
| **`Flaky Rate`** | `Retry_Pass / Executed` | Tỷ lệ case Fail lần 1 nhưng Pass sau retry. | Mọi giá trị `> 0%` ở `P1` phải hiển thị cảnh báo và có issue triage. |

**Các bất biến toán học bắt buộc (được khóa cứng trong `scripts/qa-gate.mjs check-coverage`):**
1. `N >= 0`, `0 <= D <= N`, `0 <= A <= N`, `0 <= V <= N`
2. `0 <= VA <= A` và `VA <= V` (số ca xác minh qua tự động hóa không thể lớn hơn tổng số ca tự động hóa lẫn tổng số ca đã xác minh)
3. Khi mẫu số bằng `0` (`N === 0` hoặc `A === 0`), giá trị phần trăm **bắt buộc là `N/A`** — tuyệt đối không bao giờ là `100%`
4. `Verdict === 'READY'` **bị chặn tự động** nếu `V < N` hoặc `N === 0`

## 2. Worked Numeric Example (`MiniShop` Checkout — Sprint 14)

Giả sử phạm vi đã chốt tại Human Gate gồm **`N = 20`** test case (`8 P1`, `8 P2`, `4 P3`):
- Đã thiết kế đủ: **`D = 20`** -> `D/N = 20/20 (100.0%)`.
- Đã tự động hóa (API + Playwright): **`A = 14`** -> `A/N = 14/20 (70.0%)`.
- Trên Release Candidate build `sha:9b31c0`:
  - Chạy tự động thành công và được `qa-verifier` xác minh **`12/14`** case (2 case auto bị skip do sandbox cổng thanh toán bảo trì) -> **`VA/A = 12/14 (85.7%)`**.
  - Trong 12 case auto đó: `10` case **`Passed (1st try)`**, `1` case **`Flaky (Retry-Pass)`**, `1` case **`Failed`** (1 case `P2`).
  - Thực thi thủ công xác minh được **`4/6`** case manual (2 case `P3` bị `Deferred`).
  - Tổng số case đã xác minh thực tế trên build hiện tại: **`V = 12 + 4 = 16`** -> **`V/N = 16/20 (80.0%)`**.

### Bảng tóm tắt trung thực (Honest Summary Table)

| Nhóm | Metric | Giá trị thực tế | Nhận xét rủi ro |
| :--- | :--- | :---: | :--- |
| **Coverage** | `D/N` (Designed / N) | `20/20 (100.0%)` | Đủ thiết kế theo RTM (`A1..A12`). |
| | `A/N` (Automated / N) | `14/20 (70.0%)` | 6 case còn lại là manual exploratory / visual. |
| | `V/N` (Verified / N) | `16/20 (80.0%)` | **4 case chưa verified:** 2 `P1` blocked (sandbox bảo trì), 2 `P3` deferred. |
| | `VA/A` (Verified-by-Automation / A) | `12/14 (85.7%)` | 2 auto test `P1` không thể chạy do môi trường sandbox. |
| **Execution** | `Passed (1st try)` | `14/16 (87.5%)` | 10 auto + 4 manual pass ngay lần đầu. |
| | `Flaky (Retry-Pass)` | `1/16 (6.25%)` | `TC-009` (E2E checkout) fail lần 1 do network race -> `qa-reviewer-debugger` đã mở issue triage. |
| | `Failed` | `1/16 (6.25%)` | `TC-014` (`P2`) sai thông báo lỗi khi mã voucher hết hạn. |

> [!WARNING]
> **Verdict cho ví dụ này:** **`BLOCKED`** (không phải `READY` hay `READY WITH RISKS`), vì có **2 case `P1` chưa được xác minh** (`V/N` toàn cục mới đạt `16/20`, `P1` mới đạt `6/8`). Nếu ai đó cố gán `--verdict READY`, `node scripts/qa-gate.mjs check-coverage --n 20 --d 20 --a 14 --v 16 --va 12 --verdict READY` sẽ **chặn ngay với exit code khác 0**.

## 3. Release Verdict Criteria Matrix

| Verdict | Scope Verified (`V/N`) | `P1` 1st-Try Pass | Bug `Critical/High` mở | Điều kiện bổ sung |
| :--- | :---: | :---: | :---: | :--- |
| **`READY`** | `100%` (`V === N`, `N > 0`) | `100%` (0 Flaky chưa giải thích) | `0` | Residual risks ở mức thấp/chấp nhận được; `qa-gate.mjs check-coverage` = PASS; cleanup sẵn sàng sau verify. |
| **`READY WITH RISKS`** | `100%` ở `P1` (`V < N` chỉ ở `P2/P3` Deferred) | `100%` | `0` | Có bug `Medium/Low`, mục `P2/P3` bị `Deferred`, hoặc giới hạn môi trường nhỏ đã ghi nhận kèm mitigation rõ ràng. |
| **`NOT READY`** | Bất kỳ | `< 100%` (có `P1` Fail) | `>= 1` | Bất kỳ lỗi sai lệch dữ liệu/tiền tệ/bảo mật/AI policy guardrail nào đều tự động gắn `NOT READY`. |
| **`BLOCKED`** | `< 100%` ở `P1` (hoặc `N = 0`) | `N/A` | Bất kỳ | Không thể kết luận chất lượng `P1` do thiếu môi trường, phụ thuộc ngoài sập, hoặc Open Question `P1` chưa chốt. |
