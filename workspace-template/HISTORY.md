# Ticket Debrief History (`HISTORY.md`)

> [!NOTE]
> File này lưu nhật ký bài học sau mỗi ticket theo thứ tự **mới nhất lên đầu (Reverse-Chronological)**. Chỉ `qa-reporter` (`standard` tier) soạn bản nháp ở Stage `04-debrief` (tùy chọn) và chỉ được thêm vào đây sau khi kỹ sư QA phê duyệt tại **Human Gate 3**.

Mục tiêu của `HISTORY.md` là tạo **trí nhớ tổ chức ngắn gọn, tìm kiếm nhanh** để khi team gặp ticket tương tự sau 3 tháng, agent biết ngay từng có bẫy nào, vùng nào hay hồi quy (regression hotspot) và bộ chỉ số coverage trung thực đạt bao nhiêu.

---

## Mẫu chuẩn một mục lịch sử (Entry Template)

```markdown
## [<TICKET-ID>] <Tiêu đề ngắn gọn> — <YYYY-MM-DD>
- **Mode / Module / Risk Level**: `fast-track | full` | `<module>` | `High / Medium / Low`
- **Final Verdict**: `PASS` / `PARTIAL` / `FAIL` (Locked by `qa-verifier`)
- **Honest Coverage Metrics (`RULES.md §11`)**: `D/N = x/y` | `A/N = x/y` | `V/N = x/y` | `VA/A = x/y`
- **Raw Execution Counts**: `PASS = p` | `FAIL = f` | `FLAKY = k` | `BLOCKED = b` | `NOT RUN = r`
- **Key Findings & Bugs Caught**:
  - `BUG-xxx` (Severity): Mô tả ngắn gốc rễ và tác động.
- **Unverified / Residual Risks**: Ghi rõ phần nào chưa xác minh được và lý do (môi trường, dependency, out-of-scope).
- **Knowledge / Rules / Eval Promoted**:
  - Added to `KNOWLEDGE.md`: `K-xxx` (Expiry: `YYYY-MM-DD`)
  - Proposed to `RULES.md`: `<rule summary or None>`
  - Golden-Ticket Eval: `<eval case ID or None>`
- **Next-Time Prevention**: 1–2 hành động cụ thể để lần sau không lặp lại sự cố/mất thời gian.
```

---

## Nhật ký mẫu (Example Entry — `MiniShop`)

## [MS-204] Flash Sale Voucher Stacking & Hold Expiry — `2026-04-05`
- **Mode / Module / Risk Level**: `full` | `Checkout / Promotions` | `High`
- **Final Verdict**: `PARTIAL` (2 edge cases deferred due to payment sandbox maintenance; core P0/P1 release gate `PASS`, locked by `qa-verifier` on `heavy` tier)
- **Honest Coverage Metrics (`RULES.md §11`)**: `D/N = 18/18` | `A/N = 12/18` | `V/N = 16/18` | `VA/A = 12/12`
- **Raw Execution Counts**: `PASS = 16` | `FAIL = 0` | `FLAKY = 0` | `BLOCKED = 2` | `NOT RUN = 0`
- **Key Findings & Bugs Caught**:
  - `BUG-812` (`Critical`): Khi áp mã phần trăm + mã freeship trong khung giờ flash sale, tổng chiết khấu làm tròn xuống sai 1đ khiến chữ ký HMAC gửi sang payment gateway bị từ chối (`HTTP 400`). Phát hiện bởi `qa-executor` ở biên giá trị lẻ (`99,999đ`) và truy ra nguyên nhân gốc bởi `qa-reviewer-debugger` (Mode B RCA) tại `priceCalculator.ts :: applyVoucherStack()`.
  - `BUG-815` (`Medium`): Hai request checkout đồng thời từ cùng tài khoản vượt qua bước kiểm tra giới hạn 1 lượt/user của voucher do thiếu `SELECT ... FOR UPDATE` (race condition phát hiện bởi `qa-reviewer-debugger` ở Mode A Two-Pass PR Review trước khi merge).
- **Unverified / Residual Risks**:
  - `TC-17`, `TC-18` (luồng hoàn tiền một phần qua cổng thanh toán bên thứ 3 khi hủy đơn flash sale) chưa chạy được vì sandbox bảo trì (`BLOCKED`) — đã lập ticket theo dõi `MS-219` và đặt ngay trên Màn hình 1 của `03-verdict-report.md`.
- **Knowledge / Rules / Eval Promoted**:
  - Added to `KNOWLEDGE.md`: `K-005` (Inventory hold TTL 10 phút, Expiry: `2026-07-05`).
  - Proposed to `RULES.md`: Bổ sung trường hợp giá trị lẻ (`99,999đ`) vào checklist bắt buộc của mọi ticket chạm tiền tệ.
  - Golden-Ticket Eval: `EVAL-CHK-099` (voucher stack rounding regression).
- **Next-Time Prevention**: Luôn kiểm tra trạng thái payment sandbox ngay trong bước Precheck của Stage `02-execute-and-audit` thay vì đợi chạy tới ca test thứ 17 mới phát hiện môi trường bảo trì.
