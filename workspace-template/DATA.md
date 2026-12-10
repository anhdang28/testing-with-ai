# Test Data, Accounts & Isolation Contract (`DATA.md`)

> [!CAUTION]
> **Tuyệt đối không lưu mật khẩu thật, API token, private key hay dữ liệu cá nhân (PII) của người dùng thật trong file này.** Mọi thông tin đăng nhập phải tham chiếu qua biến môi trường (environment variables) được quản lý bởi secret manager của team.

File `DATA.md` quản lý tài khoản kiểm thử, tham chiếu file `.env` cục bộ, ánh xạ nhóm chạy song song (`Exec Group`) và cơ chế khóa tài khoản nhằm triệt tiêu lỗi tranh chấp dữ liệu khi chạy song song.

---

## 0. Tham chiếu File `.env` cục bộ & Phân bổ Nhóm Song song (`Step 0 Intake`)

| Environment | Local `.env` Path *(NGOÀI Git)* | Required Env Variable Names *(KHÔNG ghi giá trị thật)* | Owner |
| :--- | :--- | :--- | :--- |
| `local` | `.env.local` | `LOCAL_API_URL`, `LOCAL_BUYER_PAR_API_TOKEN`, `LOCAL_BUYER_SERIAL_TOKEN` | QA Engineer |
| `staging` | `.env.staging` | `STAGING_API`, `MINISHOP_QA_STD01_PASS`, `MINISHOP_QA_STD02_PASS`, `MINISHOP_QA_VIP01_PASS`, `MINISHOP_QA_RO_TOKEN` | QA Lead |

| Exec Group | Mode | Dedicated Account Alias | Evidence Shard Output |
| :--- | :---: | :--- | :--- |
| `PAR-API` | Parallel | `acc_std_01` | `evidence/PAR-API-evd.jsonl` |
| `PAR-DB-RO` | Parallel | `acc_ro_auditor` | `evidence/PAR-DB-RO-evd.jsonl` |
| `PAR-UI-1` / `PAR-UI-2` | Parallel | `acc_std_02` / `acc_vip_01` | `evidence/PAR-UI-1-evd.jsonl` |
| `PAR-AI` | Parallel | `acc_std_01` *(read/eval only)* | `evidence/PAR-AI-evd.jsonl` |
| `SERIAL-SHARED` | Sequential *(after Snapshot)* | `acc_std_01` *(Exclusive Lock)* | `evidence/SERIAL-SHARED-evd.jsonl` |

---

## 1. Danh mục Tài khoản Kiểm thử (Sanitized Account Pool)

| Account Alias | Role / Tier | Identifier Pattern | Secret Env Var | Environment | Mutability / Lock Policy |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `acc_std_01` | Standard Customer | `qa.std.01@minishop.example` | `$MINISHOP_QA_STD01_PASS` | `staging` | **Exclusive Lock** khi test giỏ hàng/voucher |
| `acc_std_02` | Standard Customer | `qa.std.02@minishop.example` | `$MINISHOP_QA_STD02_PASS` | `staging` | Dành riêng cho Playwright CI |
| `acc_vip_01` | VIP Tier (Free Ship) | `qa.vip.01@minishop.example` | `$MINISHOP_QA_VIP01_PASS` | `staging` | **Exclusive Lock** — không đổi hạng thành viên |
| `acc_merchant_01` | Seller / Store Admin | `qa.merchant.01@minishop.example` | `$MINISHOP_QA_MERCH01_PASS` | `staging` | **Golden Seed** — chỉ đọc, không sửa cấu hình shop |
| `acc_ro_auditor` | Read-Only Support | `qa.ro.auditor@minishop.example` | `$MINISHOP_QA_RO_TOKEN` | `staging`, `uat` | Shared Read-Only cho `qa-verifier` & `qa-reviewer-debugger` |

---

## 2. Quy tắc Cô lập Dữ liệu (Data Isolation Rules)

1. **Naming Convention bắt buộc**: Mọi bản ghi mới tạo trong quá trình test (đơn hàng, sản phẩm nháp, mã voucher test, địa chỉ giao hàng) phải tuân theo định dạng:
   ```text
   qa_<ticket_id>_<yyyymmdd>_<short_rand>
   Ví dụ: qa_MS204_20260405_a7f2
   ```
2. **Không dùng chung giỏ hàng giữa các ca test**: Mỗi ca test tự động hoặc thủ công phải khởi tạo giỏ hàng sạch (hoặc tạo tài khoản tạm theo run) để tránh trạng thái tồn dư từ ca test trước làm sai lệch kết quả.
3. **Bảo vệ Golden Seed Data**: Các sản phẩm mẫu và tài khoản đánh dấu `Golden Seed` (ví dụ `SKU-GOLDEN-001`, `acc_merchant_01`) chỉ dùng làm dữ liệu nền; tuyệt đối không xóa, không chỉnh giá, không làm cạn tồn kho.

---

## 3. Cơ chế Khóa Tài khoản & Tránh Race Condition (Locking Protocol)

```mermaid
sequenceDiagram
    participant EXEC as qa-executor
    participant Lock as Active Locks Table
    participant Env as Staging Environment
    participant VER as qa-verifier (Isolated Session)
    participant CHIEF as qa-chief

    EXEC->>Lock: 1. Kiểm tra & đăng ký khóa (Account + Ticket + TTL)
    EXEC->>Env: 2. Thực thi test & lưu raw evidence (Response/DB/Trace)
    VER->>Env: 3. Đọc lại bằng chứng độc lập (Read-Only RO-*)
    VER-->>CHIEF: 4. Khóa Verdict (PASS / PARTIAL / FAIL) & D/N, A/N, V/N, VA/A
    CHIEF->>Env: 5. Sau Human Gate 2: Dọn dữ liệu tạm & Restore + Re-read
    CHIEF->>Lock: 6. Giải phóng khóa (Release Lock)
```

### Bảng Trạng thái Khóa hiện hành (Active Locks)

| Account / Resource | Locked By | Ticket ID | Locked At (UTC) | TTL (Minutes) | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `acc_std_01` | — | — | — | — | `AVAILABLE` |
| `acc_vip_01` | — | — | — | — | `AVAILABLE` |
| `flag:voucher_stacking` | — | — | — | — | `AVAILABLE` |

> [!TIP]
> Nếu một khóa đã vượt quá `TTL` (mặc định 30 phút cho tài khoản, 15 phút cho shared config), `qa-chief` cần kiểm tra với người giữ khóa trước khi thu hồi hoặc khôi phục snapshot.

---

## 4. Quy tắc Dọn dẹp Sau Kiểm chứng (Post-Verification Cleanup)

- **Thứ tự bất biến**: `Execute` → `Capture Evidence` → `Independent Verify` → `Human Gate 2` → `Cleanup & Restore + Re-read`.
- Không bao giờ chạy teardown tự động xóa mất bản ghi DB mà `qa-verifier` cần kiểm tra lại cho các ticket rủi ro cao. Nếu dùng test automation có teardown, phải chụp lại đầy đủ artifact (HTTP trace, DB query snapshot, Playwright trace zip, AI eval JSONL) vào thư mục bằng chứng trước khi teardown chạy.
