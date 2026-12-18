# Project Open Questions & Ticket History (`LOG.md`)

> [!NOTE]
> Gộp gọn 2 nhật ký vận hành hằng ngày: **Open Questions đang chờ chốt** (Stage 01 → Human Gate 1) và **Lịch sử Debrief ngắn gọn** sau mỗi ticket (Stage 04 → Human Gate 3).

---

## 1. Active Open Questions

| ID | Ticket | Question | Risk if Wrong | Recommended Default | Owner | Target Date | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :---: |
| `OQ-01` | `MS-204` | Hủy 1 phần đơn hàng áp mã cố định `50,000đ` sẽ hoàn giảm giá theo tỷ lệ hay thu hồi toàn bộ? | **High** — Sai hoàn tiền | Chưa tự chốt; chặn sign-off nhánh partial refund | `@pm-checkout` | `2026-04-08` | `OPEN` |
| `OQ-02` | `MS-211` | `SupportBot` có hiển thị mã đơn gần nhất khi user chưa đăng nhập nhưng gõ email vào chat không? | **Critical (PII)** | Mặc định kỳ vọng **TỪ CHỐI** | `@sec-lead` | `2026-04-10` | `OPEN` |

---

## 2. Ticket History (Reverse-Chronological)

### `[MS-204]` Flash Sale Voucher Stacking & Hold Expiry — `2026-04-05`
- **Mode / Verdict:** `full` · **`PARTIAL`** *(Core P0/P1 PASS; 2 payment sandbox edge cases `BLOCKED`)*
- **Honest Coverage:** `D/N = 18/18` · `A/N = 12/18` · `V/N = 16/18` · `VA/A = 12/12` | **Raw:** `16 PASS / 0 FAIL / 0 FLAKY / 2 BLOCKED`
- **Bugs Caught:** `BUG-812` (Critical — làm tròn sai 1đ ở đơn `99,999đ` tại `priceCalculator.ts :: applyVoucherStack()`), `BUG-815` (Medium — thiếu `SELECT ... FOR UPDATE`).
- **Promoted:** Thêm `K-005` vào [KNOWLEDGE.md](./KNOWLEDGE.md) (Expiry `2026-07-05`) · Next-time: kiểm tra payment sandbox ngay ở bước Precheck.
