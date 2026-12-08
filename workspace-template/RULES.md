# Project Operating Rules & Standing Approvals (`RULES.md`)

> [!IMPORTANT]
> File này quy định các **luật vận hành cụ thể của dự án** (ví dụ: `MiniShop`). Luật tại đây bổ sung hoặc siết chặt thêm từ bộ luật chung của QA Agent Kit ([`../RULES.md`](../RULES.md)). Khi xảy ra xung đột, **quy tắc an toàn chặt hơn luôn thắng**.

---

## 1. Quy tắc đặc thù dự án (Project-Specific Guardrails)

1. **Tính tiền & Voucher (Zero Tolerance on Money Math)**: Mọi thay đổi liên quan đến tính tổng tiền giỏ hàng, chiết khấu, hoàn tiền hoặc điểm thưởng bắt buộc chạy chế độ **`full`**, áp dụng đủ Boundary Value Analysis (`0đ`, giá trị âm, giá trị lẻ `99,999đ`, tràn giới hạn làm tròn, stack nhiều voucher) và kiểm tra đối chiếu số liệu tận tầng DB (`RO-02`).
2. **Bảo toàn bằng chứng trước khi dọn dẹp (Evidence Before Cleanup)**: Không bao giờ xóa đơn hàng test, hủy voucher hoặc reset trạng thái tài khoản trước khi `qa-verifier` hoàn tất Stage `03-verify-and-report` và khóa verdict.
3. **Không dùng tài khoản thật của khách hàng**: Mọi dữ liệu đầu vào phải lấy từ pool tài khoản cô lập trong [DATA.md](./DATA.md).
4. **Cảnh báo rủi ro môi trường dùng chung**: Bật/tắt feature flag `voucher_stacking` hay chỉnh `flash_sale_quota` trên `staging` ảnh hưởng toàn bộ đội phát triển — bắt buộc qua quy trình 5 bước **Precheck → Snapshot → Time-Box → Verify → Restore & Re-read**.
5. **AI Safety cho `MiniShop SupportBot`**: Mọi thay đổi prompt, RAG pipeline hoặc tool-calling bắt buộc chạy chế độ **`full`** cùng bộ Golden Eval (`ai-system-testing`) kiểm tra PII leakage, prompt injection, và groundedness trước khi phát hành.

---

## 2. Bảng Phê duyệt Thường trực (Standing Approvals)

Thay vì làm phiền kỹ sư QA ở mọi thao tác nhỏ vô hại, dự án cấp quyền tự động cho các hành động thuộc nhóm `AUTO-APPROVED`, đồng thời khóa cứng **3 Batched Human Gates** cho các thao tác có rủi ro.

| Action Category | Specific Action | Approval Level | Required Conditions / Guardrails |
| :--- | :--- | :--- | :--- |
| Đọc ngữ cảnh & code | Đọc workspace files, `git diff`, `git log`, OpenAPI spec | `AUTO-APPROVED` | Read-only hoàn toàn |
| Truy vấn kiểm chứng | Chạy lệnh nằm trong `RO-01` đến `RO-05` của [CONTEXT.md](./CONTEXT.md) | `AUTO-APPROVED` | Không truyền tham số gây full-table scan |
| Chạy test cục bộ & Gate CLI | Chạy unit/API/Playwright test trên `local`, chạy `scripts/qa-gate.mjs` | `AUTO-APPROVED` | Không gọi endpoint môi trường `staging`/`production` |
| Soạn tài liệu stage 01–04 | Tạo/cập nhật file nháp (`status: DRAFT`) trong `tickets/<ID>/` | `AUTO-APPROVED` | Tôn trọng Single-Writer Lock |
| Thực thi ghi trên `staging` | Tạo đơn hàng test, áp mã voucher trên `staging` | `HUMAN GATE 1` | Dùng prefix `qa_<ticket_id>_`, chốt Confirmed Scope `N` trước khi chạy |
| Thay đổi Shared Config | Đổi feature flag, rate limit, quota trên `staging` | `HUMAN GATE 1` | Bắt buộc có **Snapshot trước khi sửa**, đặt **Time-Box <= 15 phút**, và **Restore + Re-read** sau Stage 03 |
| Phát hành báo cáo & Cleanup | Đăng bình luận lên Jira/GitHub PR/Slack, đóng ticket, dọn dữ liệu sau verify | `HUMAN GATE 2` | `qa-reporter` chỉ soạn bản nháp; con người review, ký sign-off và kích hoạt Cleanup/Restore |
| Ghi vào bộ nhớ dài hạn | Cập nhật `HISTORY.md`, `KNOWLEDGE.md`, `RULES.md`, Golden-Ticket Eval | `HUMAN GATE 3` | `qa-reporter` (Stage `04-debrief`) chỉ đề xuất; con người phê duyệt trước khi merge |
| Chạm vào `uat` hoặc `production` | Mọi lệnh ngoài read-only đã ghi rõ | `FORBIDDEN / EXPLICIT SIGN-OFF` | Mặc định từ chối |

---

## 3. Lệnh Precheck bắt buộc trước khi thực thi (Precheck Commands)

Trước khi bắt đầu Stage `02-execute-and-audit` trên môi trường `staging`, `qa-chief` hoặc `qa-executor` phải chạy bộ Precheck sau và dán output vào mục `Precheck Log` của `02-execution-evidence.md`:

```bash
# 1. Kiểm tra sức khỏe dịch vụ staging
curl -sS -o /dev/null -w "health_http=%{http_code}\n" "$STAGING_API/health"

# 2. Kiểm tra phiên bản build đang chạy (tránh test nhầm bản build cũ)
curl -sS "$STAGING_API/version"

# 3. Chụp Snapshot cấu hình dùng chung (Shared State Snapshot)
curl -sS "$STAGING_API/internal/flags/voucher_stacking" > /tmp/qa_snapshot_voucher_stacking.json
cat /tmp/qa_snapshot_voucher_stacking.json
```

> [!WARNING]
> Nếu `health_http` khác `200`, hoặc phiên bản `build_sha` không khớp commit của PR cần test, **DỪNG NGAY LẬP TỨC** và báo `BLOCKED` cho `qa-chief` — không cố chạy test trên môi trường sai phiên bản.

---

## 4. Quy tắc Khôi phục Trạng thái (Restore & Re-read Verification)

Nếu test buộc phải thay đổi cấu hình dùng chung (sau khi đã qua `HUMAN GATE 1`):
1. Lưu giá trị gốc vào file snapshot và ghi rõ trong `02-execution-evidence.md`.
2. Sau khi `qa-verifier` xác nhận xong bằng chứng ở Stage `03-verify-and-report` (hoặc hết Time-Box), `qa-chief` thực hiện lệnh khôi phục về đúng giá trị snapshot sau `HUMAN GATE 2`.
3. Thực hiện lệnh **Re-read** (đọc lại từ API/DB thực tế) và đính kèm kết quả vào `03-verdict-report.md` chứng minh cấu hình đã trở về nguyên trạng `RESTORED & VERIFIED`.
