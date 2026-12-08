---
name: api-testing
description: Plans, executes, and verifies contract and risk-based API tests covering happy paths, auth/authz, input validation, idempotency, concurrency races, and webhook security using Newman or Playwright API suites with independent data oracle verification and JSONL evidence logging. Use when testing REST/GraphQL endpoints, webhooks, or backend service contracts.
---

# API Testing — Contract, Risk & Independent Oracle Verification

Skill này định chuẩn quy trình kiểm thử API theo hướng rủi ro (risk-based), luôn kiểm chứng trạng thái thực bằng **Independent Data Oracle**, ghi bằng chứng có cấu trúc (`evd.jsonl`), và chỉ dọn dữ liệu **sau khi đã xác minh xong**.

> [!TIP]
> Để tra cứu checklist rủi ro chi tiết theo từng loại endpoint (`GET list`, `POST command`, `Webhook`, `File upload`), xem [`references/api-risk-checklist.md`](./references/api-risk-checklist.md).

## 7 Core API Risk Dimensions

| Chiều rủi ro | Trọng tâm kiểm chứng | Dấu hiệu lỗi phổ biến |
| :--- | :--- | :--- |
| **1. Happy Path & Contract** | Status code, JSON schema, kiểu dữ liệu, required fields, `Content-Type`, headers. | Trả `200 OK` nhưng thiếu field, sai kiểu (`"100"` thay vì `100`), hoặc lộ stack trace. |
| **2. AuthN / AuthZ & IDOR** | Thiếu token (`401`), token hết hạn, sai role (`403`), truy cập tài nguyên người khác (`IDOR`). | User A đọc/sửa đơn hàng của User B chỉ bằng cách đổi `order_id`. |
| **3. Input Validation** | BVA số/chuỗi, null/empty, sai type, extra unknown fields (mass assignment), injection. | Gửi `role: "admin"` hoặc `price: -500` trong body mà server vẫn chấp nhận. |
| **4. Idempotency** | Gửi lại cùng `Idempotency-Key` khi mạng chập chờn hoặc retry. | Tạo 2 đơn hàng hoặc trừ tiền 2 lần thay vì trả kết quả cũ. |
| **5. Concurrency Race** | 2–10 request đồng thời vào cùng số dư, tồn kho, hoặc mã voucher có `usage_limit`. | Double-spend, số dư âm, tồn kho âm do thiếu row lock / optimistic lock. |
| **6. Webhook Security** | Xác thực chữ ký `HMAC`, chống replay (`timestamp` cũ / `event_id` trùng), xử lý **out-of-order**. | Chấp nhận webhook giả mạo, cộng tiền 2 lần khi replay, hoặc ghi đè trạng thái `SETTLED` về `PENDING`. |
| **7. Independent Data Oracle** | Đối chiếu kết quả API với nguồn độc lập (GET resource riêng, read-only SQL, event log). | API trả `200 OK` nhưng DB không ghi nhận hoặc ghi sai số tiền/trạng thái. |

## Execution Sequence: Verify-First, Cleanup-After

```mermaid
sequenceDiagram
    participant QA as QA Runner
    participant API as Target API
    participant Oracle as Independent Oracle
    participant Log as Evidence Log

    QA->>API: 1. Execute Test Request (unique run_id prefix)
    API-->>QA: HTTP Response (status, body, request_id)
    QA->>Oracle: 2. Independent State Verification (GET / Read-Only DB)
    Oracle-->>QA: Observed Persistent State
    QA->>Log: 3. Append Structured Evidence Line to evd.jsonl
    QA->>API: 4. Cleanup Test Entity (ONLY after step 3 succeeds)
```

> [!CAUTION]
> Không bao giờ dựa duy nhất vào HTTP `200 OK` để kết luận Pass cho các endpoint thay đổi trạng thái (`POST/PUT/PATCH/DELETE`), và tuyệt đối không chạy cleanup trước khi bước Independent Verification hoàn tất.

## Execution Tooling Patterns

1. **Newman (Postman Collection CI):**
   ```bash
   newman run collections/minishop-checkout.json \
     -e envs/staging.json \
     --reporters cli,junit \
     --reporter-junit-export reports/api-junit.xml \
     --bail
   ```
2. **Playwright `APIRequestContext` (Tích hợp race/concurrency & schema check):**
   ```typescript
   const [resA, resB] = await Promise.all([
     request.post('/api/v1/transfers', { headers: authA, data: payload }),
     request.post('/api/v1/transfers', { headers: authA, data: payload }),
   ]);
   // Verify exactly one succeeds and balance remains non-negative via independent GET/DB oracle
   ```

## Structured Evidence Contract (`evd.jsonl`)

Mỗi test case thực thi ghi 1 dòng JSON (JSON Lines) vào `05-evidence/evd.jsonl` để dễ truy vết và tự động tổng hợp báo cáo:

```json
{"ts":"2026-05-10T09:15:22Z","tc_id":"TC-003","run_id":"run-20260510-01","method":"POST","endpoint":"/api/v1/transfers","status":409,"latency_ms":142,"request_id":"req_9f82a1","oracle_check":"db.wallets.balance==20000 AND tx_count==1","oracle_passed":true,"verdict":"PASS","redacted":true}
```

**Quy tắc bảo mật bằng chứng:**
- Mask hoàn toàn `Authorization`, `Cookie`, `api_key`, mật khẩu, số thẻ, OTP, và PII trước khi ghi vào `evd.jsonl`.
- Luôn lưu `request_id` / `trace_id` từ response header để Dev tra log nhanh khi có lỗi.

## Guardrails & Verification Checklist
- [ ] Mọi dữ liệu test tạo ra đều mang tiền tố định danh duy nhất (ví dụ `qa_run_<timestamp>_`) để cách ly và dọn dẹp an toàn.
- [ ] Đã kiểm tra ít nhất 1 case AuthZ/IDOR cho mọi endpoint có tham số ID tài nguyên.
- [ ] Với endpoint thanh toán/ví/voucher: đã kiểm tra cả **Idempotency** và **Concurrency Race**.
- [ ] Mọi dòng trong `evd.jsonl` đều có `oracle_check` thực tế và đã loại bỏ token/PII.
- [ ] Cleanup chạy **sau** khi evidence được lưu đầy đủ; xác nhận không để lại dữ liệu rác ảnh hưởng lần chạy sau.
