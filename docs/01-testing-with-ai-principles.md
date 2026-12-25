# 7 Nguyên Lý Cốt Lõi Của Testing with AI (ISTQB CT-GenAI v1.1 + CTFL v4.0.1)

![Bản đồ Separation of Duties chống Self-Review Bias và Phantom Tests](../assets/map-02-separation-of-duties-and-anti-bias.svg)

![Bản đồ Hệ Chỉ số Honest Coverage và 6 Lệnh qa-gate.mjs CLI](../assets/map-03-honest-metrics-and-qa-gate-cli.svg)

> [!IMPORTANT]
> **Testing with AI** không phải là "nhờ chatbot sinh ra 500 test case càng nhanh càng tốt". Mục tiêu của **QA Engineer** là dùng AI để **tăng chiều sâu phân tích, rút ngắn thời gian thực thi lặp lại**, nhưng vẫn giữ vững kỷ luật kiểm thử độc lập và ngăn chặn tuyệt đối hiện tượng **"xanh giả" (False Greens)**.

---

## 1. Bảy Cái Bẫy Phổ Biến & Rào Chắn Kỹ Thuật Tương Ứng

| # | Cái bẫy khi QA dùng AI (CT-GenAI Risks) | Hậu quả thực tế | Rào chắn bắt buộc trong `testing-with-ai` |
| :---: | :--- | :--- | :--- |
| 1 | **Self-Verification Bias** *(Tự làm tự chấm)* | Cùng 1 phiên AI vừa viết test vừa ký `PASS` dù assertion rỗng. | Tách cứng `qa-executor` và `qa-verifier` ở **2 phiên độc lập**; khóa cơ học bằng `scripts/qa-gate.mjs check-separation`. |
| 2 | **Spec Hallucination** *(Tự bịa Expected Result)* | AI tự đoán nghiệp vụ khi PRD mơ hồ, tạo test sai chuẩn. | Kỷ luật 3 nhãn `CONFIRMED` / `INFERRED` / `OPEN QUESTION` + leo thang 2 tầng `qa-executor → qa-chief (cấm đoán) → Batched Human Gate 1`. |
| 3 | **Blind Execution** *(Lao vào test khi thiếu bối cảnh)* | Chạy sai URL, sai tài khoản, thiếu tài liệu hoặc `.env`. | **Bước 0 Pre-Flight Resource Intake** của `qa-chief`: hỏi đủ links/repo/`.env` path và lưu vào `CONTEXT.md`/`DATA.md` (0 secret thô). |
| 4 | **Phantom Tests** *(Test xanh giả)* | `expect(res).toBeDefined()`, `waitForTimeout(3000)`, mock luôn hàm đang test. | `qa-reviewer-debugger` chạy **Pass 2 Adversarial Audit** săn phantom tests; `qa-verifier` gán `REJECTED-PHANTOM`. |
| 5 | **False-Bug Spam** *(Báo bug giả cho Dev)* | Lỗi script test hoặc staging sập bị đẩy thẳng lên Jira làm mất uy tín QA. | Gặp `FAIL` → gọi ngay `qa-reviewer-debugger` xác nhận `CONFIRMED Product Bug` → xuất **HTML ISTQB** → **Human Jira Gate**. |
| 6 | **Vanity Pass Rate** *(Báo "100% Passed" ảo)* | Che giấu phạm vi chưa verify (`V < N`) hoặc test flaky retry mới xanh. | Bắt buộc tách 4 chỉ số phủ **`D/N · A/N · V/N · VA/A`** khỏi bảng Execution thô; `check-coverage` chặn `READY` khi `V < N`. |
| 7 | **Stale Memory & Data Leakage** *(Tri thức cũ / lộ secret)* | AI tin nhầm rule cũ từ 6 tháng trước hoặc trộn dữ liệu giữa 2 dự án. | Tách Kit dùng chung khỏi Project Workspace (`INDEX.md`); mọi mục `KNOWLEDGE.md` bắt buộc có `Source`, `Re-verify`, `Expiry` (`check-knowledge`). |

---

## 2. Ma Trận Phân Tầng Model (Cost vs Reasoning Depth)

```mermaid
flowchart LR
    H["Heavy Tier (Opus / Codex High / Pro Thinking)"] --> H1["qa-chief: Intake, Routing, OPEN QUESTION Triage"]
    H --> H2["qa-reviewer-debugger: PR Audit, Bug Confirmation, SRE RCA"]
    H --> H3["qa-verifier (Escalated): Payment, Auth, AI Safety, Disputed Claims"]

    S["Standard Tier (Sonnet / Codex Std / Pro)"] --> S1["qa-executor: Shift-Left, ISTQB Design, Parallel Exec"]
    S --> S2["qa-verifier (Default): Independent Audit on Fast-Track"]
    S --> S3["qa-reporter (Stage 04): Debrief Proposals"]

    L["Light Tier (Haiku / Mini / Flash)"] --> L1["qa-reporter (Stage 03): Screen-1 Risk-First Formatting (ZERO Shell/DB)"]
```

---

## 3. Tóm tắt & Bước Tiếp Theo

- **Kỷ luật trên giấy sẽ bị quên — kỷ luật chạy bằng CLI sẽ bền vững:** Luôn chạy `node scripts/qa-gate.mjs` trước các cổng Gate 1, Gate 2 và Gate 3.
- **Đọc tiếp:** [Hướng dẫn cài đặt đa công cụ (Claude Code · OpenAI Codex · Google Antigravity)](./02-multi-tool-setup.md) · [Kịch bản Demo 15 phút](./demo-15min-speaker-script.md).
