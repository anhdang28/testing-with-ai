---
name: db-testing
description: Performs safe database verification including schema constraint checks, transaction rollback atomicity, SQL reconciliation with positive and negative controls, JOIN fan-out trap detection, and forward/backward migration checks under strict read-only allowlist guardrails. Use when verifying backend persistence, financial ledgers, reporting queries, or schema migrations.
---

# Database Testing & Safe SQL Verification

Skill này cung cấp quy trình xác minh tầng dữ liệu an toàn, phát hiện các lỗi mà UI và API thường che khuất (rò rỉ toàn vẹn dữ liệu, lệch sổ cái, trùng lặp do JOIN fan-out, rollback thiếu).

## Hard Safety Guardrails (Read-Only Allowlist)

> [!CAUTION]
> **Strict Read-Only Allowlist:** Khi agent hoặc QA chạy câu lệnh SQL xác minh trên môi trường dùng chung (`staging` / `qa` / `read-replica`), chỉ được phép dùng các lệnh đọc: `SELECT`, `EXPLAIN`, `SHOW`, `\d` (hoặc metadata catalog). **Cấm tuyệt đối** chạy `UPDATE`, `DELETE`, `DROP`, `TRUNCATE`, `ALTER` không có phạm vi hoặc chưa có phê duyệt tường minh trên môi trường isolated.

| Guardrail | Quy định bắt buộc |
| :--- | :--- |
| **Connection Role** | Ưu tiên tài khoản `readonly` hoặc `read-replica`; nếu test migration/rollback, chỉ chạy trên database tách biệt (`ephemeral` / `local` / `isolated test schema`). |
| **Query Scope** | Mọi câu `SELECT` điều tra phải kèm `WHERE` cụ thể (theo `run_id`, `order_id`, hoặc khoảng thời gian) và `LIMIT` (ví dụ `LIMIT 100`). |
| **Timeout** | Thiết lập `SET statement_timeout = '5s'` (PostgreSQL) hoặc tương đương để không gây nghẽn bảng lớn. |
| **No PII Dump** | Không dump nguyên cột nhạy cảm (`password_hash`, `national_id`, `card_number`, `email` thật); dùng hàm đếm/hash hoặc chỉ chọn cột ID/số tiền/trạng thái. |

## 5 Database Verification Pillars

### Pillar 1 — Schema, Constraints & Indexes
Kiểm tra định nghĩa vật lý của bảng thay vì tin lời mô tả trong PR:
- **Primary Key (`PK`) & Foreign Key (`FK`)**: Quan hệ cha-con có ràng buộc `FK` thật hay chỉ là cột `*_id` lỏng lẻo? Chính sách `ON DELETE` có đúng thiết kế không?
- **`UNIQUE`, `NOT NULL`, `CHECK`**: Ví dụ `wallets.balance >= 0`, `vouchers.code` unique (chú ý phân biệt chữ hoa/thường `LOWER(code)`), `idempotency_key` unique.
- **Indexes**: Các cột dùng trong `WHERE`, `JOIN`, `ORDER BY` của truy vấn nóng có index phù hợp không (kiểm tra bằng `EXPLAIN (ANALYZE, BUFFERS)` trên test DB).

### Pillar 2 — Transaction Rollback & Atomicity
Khi một luồng nghiệp vụ ghi nhiều bảng (ví dụ chuyển tiền trên `Wallet ABC`: trừ `wallets` nguồn + cộng `wallets` đích + ghi 2 dòng `ledger_entries` + cập nhật `transfers`):
- Kích hoạt lỗi có chủ đích ở bước giữa hoặc cuối (ví dụ vi phạm constraint hoặc timeout downstream).
- **Xác minh:** Số bản ghi mới trên **tất cả** các bảng liên quan đều bằng `0`, số dư 2 ví hoàn toàn không đổi (zero orphan rows, zero partial commit).

### Pillar 3 — SQL Reconciliation (Positive & Negative Controls)
Đừng chỉ kiểm tra bản ghi bạn muốn thay đổi (**Positive Control**); luôn kiểm tra cả bản ghi không liên quan để đảm bảo không bị sửa nhầm (**Negative Control**):

```sql
-- Positive Control: Ví nguồn trừ đúng 50,000, ví đích cộng đúng 50,000, tổng bất biến
SELECT wallet_id, balance
FROM wallets
WHERE wallet_id IN ('qa_w_src_01', 'qa_w_dst_01')
ORDER BY wallet_id;

-- Negative Control: Các ví khác thuộc cùng nhóm test không bị ảnh hưởng (expected: 0 rows changed)
SELECT COUNT(*) AS unintended_changes
FROM wallets
WHERE wallet_id LIKE 'qa_w_control_%'
  AND updated_at >= '2026-05-10 09:00:00+00';
```

### Pillar 4 — JOIN Fan-Out Trap Detection
Lỗi cực phổ biến ở các API báo cáo/thống kê: `JOIN` bảng 1-nhiều (ví dụ `orders` JOIN `order_items` JOIN `payments`) rồi chạy `SUM(orders.total_amount)` khiến doanh thu bị nhân bản gấp `N` lần!

**Cách phát hiện nhanh bằng Row-Count Invariant:**
```sql
-- Bước 1: Đếm số dòng và tổng tiền trên bảng gốc (Ground Truth)
SELECT COUNT(*) AS base_orders, SUM(total_amount) AS base_revenue
FROM orders
WHERE created_at >= '2026-05-01' AND status = 'PAID';

-- Bước 2: So sánh với số dòng sau khi JOIN các bảng liên quan
SELECT COUNT(*) AS joined_rows, COUNT(DISTINCT o.id) AS distinct_orders, SUM(o.total_amount) AS naive_sum
FROM orders o
LEFT JOIN payments p ON p.order_id = o.id
WHERE o.created_at >= '2026-05-01' AND o.status = 'PAID';
-- Nếu joined_rows > distinct_orders -> CÓ FAN-OUT! naive_sum sẽ bị thổi phồng!
```

### Pillar 5 — Migration Forward / Backward & Data Preservation
Khi PR chứa DB migration trên môi trường isolated:
1. Seed dữ liệu đại diện trước migration (bao gồm bản ghi `NULL`, bản ghi cũ, edge values).
2. Chạy migration **Forward (`up`)** -> xác minh schema mới, dữ liệu cũ không bị mất hay sai kiểu, không khóa bảng quá lâu (`ACCESS EXCLUSIVE` lock).
3. Chạy migration **Backward (`down`)** (nếu có rollback script) -> xác minh schema quay lại trạng thái an toàn.
4. Chạy lại **Forward (`up`)** lần 2 -> xác minh tính idempotent / sạch sẽ khi re-apply.

## Verification Output Contract
Mỗi lần xác minh DB phải ghi lại:
1. **Query đã chạy** (ẩn thông tin nhạy cảm, ghi rõ môi trường & timestamp UTC).
2. **Expected Invariant** (ví dụ `SUM(debit) == SUM(credit)`, `orphan_rows == 0`).
3. **Observed Output** (kết quả thực tế từ DB).
4. **Verdict** (`PASS` / `FAIL`) kèm ảnh hưởng nếu lệch.

## Pre-Close Checklist
- [ ] Chỉ sử dụng câu lệnh nằm trong Read-Only Allowlist trên môi trường shared.
- [ ] Đã chạy cả **Positive Control** và **Negative Control** cho thao tác ghi dữ liệu.
- [ ] Đã kiểm tra **JOIN Fan-Out** cho mọi truy vấn tổng hợp (`SUM`, `COUNT`, `AVG`).
- [ ] Đã xác minh constraint ở tầng DB (không chỉ tin validation ở tầng FE/API).
- [ ] Không có PII hoặc secret bị lưu thô trong log bằng chứng.
