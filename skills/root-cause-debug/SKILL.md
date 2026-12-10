---
name: root-cause-debug
description: Performs systematic root-cause debugging for test, API, database, and CI failures by gathering evidence first, forming competing hypotheses, eliminating them with proof, building a timestamped timeline, classifying failure ownership, and proposing regression prevention. Use when triaging failed tests, CI regressions, API/DB mismatches, or production defects.
---

# Root-Cause Debug — Evidence-First Failure Investigation

Skill này ngăn chặn thói quen "đoán mò và vá thử" khi gặp test đỏ, lỗi API/DB hoặc CI fail. Mọi kết luận nguyên nhân gốc bắt buộc phải đi từ **bằng chứng trực tiếp**, đối chiếu giả thuyết cạnh tranh và khép vòng bằng biện pháp phòng ngừa tái diễn.

## Systematic Debugging Flow

```mermaid
flowchart LR
    E["1. Gather Evidence First"] --> T["2. Build Timestamped Timeline"]
    T --> H["3. Form 2-3 Hypotheses"]
    H --> P["4. Eliminate with Proof"]
    P --> C["5. Classify Root Cause"]
    C --> R["6. Propose Prevention"]
```

## Phase 1 — Gather Evidence FIRST (Zero Guessing)

> [!IMPORTANT]
> **Không đưa ra kết luận hay sửa code trước khi đọc đủ bằng chứng gốc.** Dữ liệu tối thiểu cần gom theo từng tầng:

- **Test / E2E Failure:** Exact error stack trace, Playwright `trace.zip` (Network + Console + DOM snapshot), command đã chạy, trạng thái retry (`1st try` vs `retry`).
- **API Failure:** Request method/URL/headers (redacted), payload, response status/body, **`request_id` / `trace_id`**, và server logs khớp đúng `request_id`.
- **Database Mismatch:** Câu SQL read-only kiểm tra trạng thái thực tế của bản ghi trước/sau thao tác, kiểm tra `updated_at`, audit/ledger rows.
- **CI / Environment Failure:** Diff giữa 2 lần chạy (commit mới nhất, thay đổi dependency/Docker image, env vars, DB migration vừa áp dụng, thời điểm lỗi xảy ra).

## Phase 2 — Build a Timestamped Causal Timeline

Sắp xếp sự kiện theo trục thời gian `UTC` để nhìn thấy mối quan hệ nhân-quả thay vì các mảnh log rời rạc:

| UTC Timestamp | Component | Observed Event | Evidence Ref |
| :--- | :--- | :--- | :--- |
| `09:12:01.102` | `Playwright` | Gửi `POST /api/v1/checkout/apply-voucher` (`code=SALE10`) | `trace.zip#act-14` |
| `09:12:01.185` | `API Gateway` | Trả `409 Conflict` (`VOUCHER_EXHAUSTED`), `req_id=req_7a1c` | `PAR-API-evd.jsonl (caseId: TC-04, req_7a1c)` |
| `09:12:01.160` | `Worker #2` | Song song tiêu thụ cùng mã `SALE10` dùng chung trong seed data | `ci-log-worker2.txt (ts: 09:12:01.160)` |

## Phase 3 — Competing Hypotheses & Systematic Elimination

Luôn hình thành **2–3 giả thuyết cạnh tranh** để tránh thiên kiến xác nhận (confirmation bias), sau đó kiểm chứng từng giả thuyết bằng phép thử tối thiểu:

| ID | Giả thuyết (Hypothesis) | Tín hiệu xác nhận (Confirming Signal) | Phép thử loại trừ (Proof) | Kết quả |
| :--- | :--- | :--- | :--- | :--- |
| **H1** | **Product Bug:** API tính sai `used_count` khi áp voucher. | Chạy đơn lẻ với voucher mới vẫn trả `409`. | Tạo voucher riêng `SALE10_ISO_1`, gọi 1 request duy nhất -> nhận `200 OK`. | **`RULED OUT`** |
| **H2** | **Test Issue (Shared Fixture):** 2 Playwright worker dùng chung 1 mã `SALE10` có `usage_limit=1`. | Log CI cho thấy 2 worker cùng gửi `SALE10` trong cùng giây; chạy `--workers=1` Pass 100%. | Đối chiếu timestamp `worker-1` & `worker-2` khớp chính xác; cô lập mã theo worker -> `--repeat-each=10` Pass 10/10. | **`CONFIRMED`** |
| **H3** | **Env Issue:** Cache Redis trên staging không được clear giữa các run. | `used_count` trong DB là `0` nhưng Redis trả `1`. | Kiểm tra read-only SQL: `used_count = 1` khớp thời điểm `worker-2` chạy. | **`RULED OUT`** |

## Phase 4 — Failure Classification Contract

Gán chính xác **1 nhãn chính** cho nguyên nhân gốc để giao đúng owner xử lý:

| Nhãn phân loại | Định nghĩa | Owner chính | Hành động tiếp theo |
| :--- | :--- | :--- | :--- |
| **`Product Bug`** | Hệ thống thực thi sai so với spec/AC đã chốt hoặc vi phạm toàn vẹn dữ liệu/bảo mật. | Developer | Mở Bug Report kèm repro tối thiểu, timeline, `request_id`, mức độ nghiêm trọng. |
| **`Spec Gap`** | Hành vi quan sát được không sai kỹ thuật nhưng spec mơ hồ, mâu thuẫn hoặc chưa định nghĩa. | PM / Tech Lead | Đưa vào Open Questions với Recommended Default để chốt spec rồi cập nhật code/test. |
| **`Test Issue`** | Lỗi nằm ở script test (sai locator, sai assertion, dùng chung data, sai expected value). | QA / Automation Eng | Sửa test deterministically và xác minh burn-in (`--repeat-each=5`). |
| **`Env Issue`** | Hạ tầng test hỏng (service down, DB seed lỗi, cert hết hạn, thiếu biến môi trường). | DevOps / QA Ops | Khắc phục hạ tầng; đánh dấu run là `BLOCKED/ENV_FAIL`, không báo sai thành bug sản phẩm. |
| **`Flaky`** | Kết quả dao động do race condition/async/network chưa cô lập được 100% ở lần triage đầu. | QA + Dev | Triage theo [`../web-e2e-testing/references/flakiness-triage-guide.md`](../web-e2e-testing/references/flakiness-triage-guide.md); không để lọt vào số liệu `1st-Try Pass`. |

## Phase 5 — Regression Prevention

Một cuộc điều tra chỉ hoàn tất khi trả lời được: **"Làm sao để lỗi cùng lớp này không bao giờ lọt qua lần nữa?"**
- Nếu là `Product Bug`: Đề xuất test case hồi quy tối thiểu (unit/API/DB/E2E) ở tầng thấp nhất phát hiện được lỗi.
- Nếu là `Test Issue`: Bổ sung lint rule, fixture isolation helper, hoặc review checklist.
- Nếu là `Env Issue`: Thêm pre-flight healthcheck trước khi chạy CI suite.
- Ghi nhận bài học có giá trị lâu dài cho bước [`../knowledge-debrief/SKILL.md`](../knowledge-debrief/SKILL.md).

## Guardrails
- [ ] Đã trích dẫn bằng chứng cụ thể neo bền vững (`file :: symbol()` cho source code — cấm số dòng trần trên code; dùng `caseId` + `ts`, `request_id`, hoặc `trace.zip#act-xx` cho artifact log bất biến).
- [ ] Đã kiểm tra và loại trừ ít nhất 2 giả thuyết cạnh tranh (nhãn chuẩn `CONFIRMED` / `RULED OUT`).
- [ ] Khi phân loại `Test Issue`, đã kiểm toán luôn các assertion khác trong cùng harness để chặn lỗi xanh giả ẩn (`?? 0`, `undefined === undefined`).
- [ ] Đã phân biệt rõ giữa triệu chứng (symptom) và nguyên nhân gốc (root cause), kèm hành động phòng ngừa tái diễn cụ thể.
