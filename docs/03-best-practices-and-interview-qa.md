# 03 · Best Practices Testing with AI (ISTQB CT-GenAI v1.1) & Top 20 Câu Hỏi Phỏng Vấn

![Bản đồ Best Practices Testing with AI và Top 20 Câu Hỏi Phỏng Vấn](../assets/map-05-testing-with-ai-best-practices-and-interview.svg)

> **Mục tiêu tài liệu:** Tổng hợp **10 Best Practices cốt lõi khi đưa AI vào quy trình QA thực tế** (Do vs Don't có dẫn chứng trực tiếp từ `testing-with-ai`) và **Top 20 Câu hỏi Phỏng vấn Testing with AI / AI-Assisted QA Engineering** chia theo 3 cấp độ (**Tư duy & Rủi ro → Kiến trúc Multi-Agent & Skills → Lead/Staff QA Governance & ROI**).

---

## Phần A — 10 Best Practices Testing with AI (Do vs Don't Thực Chiến)

| # | ✗ Don't (Sai lầm hay gặp) | ✓ Do (Chuẩn thực chiến trong `testing-with-ai`) | Rào chắn cưỡng chế |
| :-: | :--- | :--- | :--- |
| **1** | Nhồi 1 prompt dài 500 dòng bắt 1 Agent vừa phân tích, vừa code, vừa tự chấm PASS. | Chia **5 Core Agents** theo vai trò (`qa-chief`, `qa-executor`, `qa-reviewer-debugger`, `qa-verifier`, `qa-reporter`) và phân tầng **Heavy / Standard / Light**. | [agents/](../agents/qa-chief.md) |
| **2** | Cho chính phiên AI vừa chạy test tự kết luận `"100% Passed"`. | Tách cứng **Independent Verifier (`qa-verifier`)** ở **phiên cô lập tuyệt đối**, đọc thẳng raw evidence trên đĩa. | `qa-gate.mjs check-separation` |
| **3** | PRD mơ hồ thì để AI tự suy diễn Expected Result rồi viết test theo phỏng đoán. | Gắn 3 nhãn bắt buộc **`CONFIRMED` / `INFERRED` / `OPEN QUESTION`**; leo thang 2 tầng tới **Human Gate 1** trước khi chạy. | [spec-refinement](../skills/spec-refinement/SKILL.md) |
| **4** | Báo cáo chung chung `"Đã test 95%"` hoặc `"Passed 18/18"` che giấu case chưa chạy. | Báo đủ 4 tỷ lệ bất biến **`D/N · A/N · V/N · VA/A`**; cấm `READY` khi `failed > 0` hoặc `V < N`, cấm `A > D`. | `qa-gate.mjs check-coverage` |
| **5** | Gặp test fail là cho AI tự mở ngay 5 ticket Jira → spam bug giả do test/env lỗi. | Chạy **Bug Confirmation Gate** qua `qa-reviewer-debugger` (strict read-only) xác nhận `CONFIRMED Product Bug` → xuất HTML chuẩn ISTQB → Human duyệt mở Jira. | [bug-reporting](../skills/bug-reporting/SKILL.md) |
| **6** | Xóa sạch dữ liệu test ngay sau khi chạy xong (Early Cleanup) làm mất dấu vết. | Giữ nguyên raw evidence cho `qa-verifier` kiểm toán xong mới chạy Restore & Re-read ở **Human Gate 2**. | [RULES.md](../RULES.md) |
| **7** | Dán toàn bộ 12 tài liệu hướng dẫn vào mọi câu chat làm đầy context window & tăng chi phí token. | Đóng gói thành **12 Modular Skills** theo cơ chế **Progressive Disclosure** (chỉ nạp đúng skill cần dùng cho giai đoạn hiện tại). | [skills/](../skills/run-ticket/SKILL.md) |
| **8** | Ghi nhận kiến thức dự án vào file nhớ mãi mãi không bao giờ rà soát lại → AI bám theo rule cũ đã lỗi thời. | Mọi mục trong `KNOWLEDGE.md` bắt buộc có ngày hết hạn **`Expiry`** và quét tự động định kỳ. | `qa-gate.mjs check-knowledge` |
| **9** | Gửi nguyên `.env`, token thật, dữ liệu khách hàng thật hoặc link nội bộ vào prompt công cụ cloud. | Chỉ lưu **đường dẫn tới `.env`** (0 secret thô), dùng miền mô phỏng `.test` và che `<REDACTED>` trong mọi evidence/report. | `scripts/validate-repo.mjs` |
| **10** | Chỉ hứa bằng chữ trong Prompt (*"AI nhớ đừng tự review nhé!"*) mà không có công cụ kiểm tra cơ học. | Chuyển mọi luật bất biến thành **Executable Quality Gate CLI (`scripts/qa-gate.mjs`)** chạy xanh trên CI (`21/21 tests`). | [qa-gate.test.mjs](../scripts/qa-gate.test.mjs) |

---

## Phần B — Top 20 Câu Hỏi Phỏng Vấn Testing with AI / AI-Assisted QA

### Cấp 1 — Tư duy, Chuẩn ISTQB & Rủi ro GenAI (Q1 – Q7)

#### Q1. "Testing WITH AI" khác gì "Testing AI SYSTEMS"?
- **Trả lời 30 giây:** **Testing WITH AI** (chuẩn **ISTQB CT-GenAI v1.1**, repo này) là việc QA dùng GenAI/Agents làm trợ lý để thiết kế test, viết automation, review PR, RCA và báo cáo nhanh hơn nhưng vẫn giữ kỷ luật độc lập. Còn **Testing AI SYSTEMS** (chuẩn **ISTQB CT-AI v2.0**, repo song hành `AI-testing`) là kiểm thử bản thân mô hình ML/LLM/RAG làm đối tượng bị kiểm thử (SUT) — đối mặt với đầu ra phi tất định, Groundedness, Drift và Prompt Injection.

#### Q2. Rủi ro lớn nhất khi QA dùng LLM sinh Test Case & Automation Code là gì?
- **Trả lời 30 giây:** Có 4 rủi ro lớn nhất: (1) **Spec Hallucination** (AI tự bịa Expected Result khi spec thiếu), (2) **Phantom Tests** (test xanh giả vì assertion rỗng `toBeDefined()` hoặc `try/catch` nuốt lỗi), (3) **Automation Bias** (con người tin mù quáng vào báo cáo dài đẹp của AI), và (4) **Rò rỉ PII / Source Code / Secret** khi dán thẳng dữ liệu nhạy cảm vào prompt.
- **Dẫn chứng trong repo:** [docs/01-testing-with-ai-principles.md](./01-testing-with-ai-principles.md).

#### Q3. "Phantom Test" (Test bóng ma / Xanh giả) do AI sinh ra trông như thế nào? Bạn bắt bằng cách nào?
- **Trả lời 30 giây:** Ví dụ điển hình: AI viết `expect(res).toBeTruthy()`, dùng `waitForTimeout(3000)`, mock luôn chính hàm đang cần kiểm thử, hoặc bọc `try/catch` bỏ qua lỗi. Cách bắt: dùng lượt **Pass 2 Adversarial PR Review** của `qa-reviewer-debugger` ([pr-review-qa](../skills/pr-review-qa/SKILL.md)) săn phản ví dụ, thử cố tình phá 1 dòng logic để chắc chắn test chuyển ĐỎ, và gắn cổng static validator.

#### Q4. Khi Spec/PRD bị thiếu hoặc mâu thuẫn, bạn cấu hình AI xử lý thế nào?
- **Trả lời 30 giây:** Áp dụng nguyên tắc **Zero Guessing**: `qa-executor` gắn nhãn rõ từng yêu cầu là `CONFIRMED` (có nguồn trích dẫn), `INFERRED` (suy luận có căn cứ) hoặc `OPEN QUESTION` (chưa rõ). Mọi `OPEN QUESTION` đi qua `qa-chief` tra cứu lại tài liệu/MCP; nếu vẫn chưa rõ thì gom thành **1 lượt Batched Human Gate 1** để QA/PO chốt trước khi chạy test.

#### Q5. Làm sao đảm bảo bảo mật dữ liệu & tuân thủ (Security/Privacy) khi team QA dùng AI?
- **Trả lời 30 giây:** Không bao giờ đưa mật khẩu, JWT, API key hay PII khách hàng thật vào prompt hoặc file workspace. Trong bộ kit này, `DATA.md` chỉ ghi **tên biến môi trường / đường dẫn `.env`**, toàn bộ dữ liệu mẫu dùng hậu tố `.test`, log che `<REDACTED>`, và `scripts/validate-repo.mjs` tự động quét chặn token/đường dẫn máy cá nhân trước khi commit.

#### Q6. Tại sao AI sinh được 1.000 test case trong 2 phút lại KHÔNG đồng nghĩa với chất lượng cao?
- **Trả lời 30 giây:** Vì 1.000 case đó thường chứa 30–50% case trùng lớp tương đương, thiếu negative/edge case rủi ro cao (như idempotency, race condition, BOLA), và tạo gánh nặng review/bảo trì khổng lồ. Chất lượng nằm ở **độ phủ rủi ro có nguồn gốc (RTM)** và **tỷ lệ đã xác minh thực tế (`V/N`)**, không phải số lượng dòng Excel!

#### Q7. Khi nào KHÔNG nên dùng AI để sinh hoặc chạy test?
- **Trả lời 30 giây:** Không giao cho AI tự quyết các thao tác phá hủy trên Production, không để AI tự gửi ticket Jira / merge PR mà không qua Human Gate, và không tin tưởng kết quả AI trên các bài toán đòi hỏi cảm nhận UX/Accessibility trực tiếp từ mắt/tai người (như VoiceOver/NVDA walkthrough) nếu chưa có con người kiểm chéo.

---

### Cấp 2 — Kiến trúc Multi-Agent, Skills & Context Engineering (Q8 – Q14)

#### Q8. Tại sao phải tách thành 5 Core Agents thay vì dùng 1 Agent duy nhất?
- **Trả lời 30 giây:** Tách vai trò giúp đạt **3 mục tiêu kỹ thuật**: (1) **Separation of Duties** — chặn tự làm tự chấm giữa `qa-executor` và `qa-verifier`, (2) **Least Privilege** — `qa-reviewer-debugger` và `qa-verifier` chỉ có quyền `strict-read-only`, còn `qa-reporter` là `ZERO shell/DB` để không thể sửa code hay làm giả kết quả, (3) **Tối ưu chi phí & tốc độ bằng Model Tiers**.
- **Dẫn chứng trong repo:** [map-01](../assets/map-01-five-agents-and-four-stages-flow.svg) và [agents/](../agents/qa-chief.md).

#### Q9. Chiến lược Model Tiering (`Heavy` / `Standard` / `Light`) giúp tiết kiệm chi phí thế nào mà không giảm chất lượng?
- **Trả lời 30 giây:**
  - **`Heavy` (Model suy luận mạnh nhất):** Chỉ dùng cho chỗ đòn bẩy rủi ro cao — `qa-chief` (điều phối & triage), `qa-reviewer-debugger` (adversarial review & SRE RCA), và nâng cấp `qa-verifier` ở luồng Payment/Auth.
  - **`Standard`:** Dùng cho công việc thực thi cốt lõi — `qa-executor` và `qa-verifier` thường.
  - **`Light`:** Dùng cho `qa-reporter` tổng hợp báo cáo chuẩn định dạng từ dữ liệu đã khóa → giảm đáng kể chi phí token và độ trễ!

#### Q10. "Independent Verification" hoạt động cụ thể ra sao trong bộ QA Agent Kit này?
- **Trả lời 30 giây:** `qa-executor` chạy ở Session A, lưu raw evidence (HTTP response, DB query read-only, Playwright trace) gắn theo `Case ID` và chỉ đổi Layer-1 `Exec Status`. Sau đó `qa-verifier` được khởi chạy ở **Session B cô lập hoàn toàn**, đọc trực tiếp bằng chứng gốc trên đĩa, đối chiếu với Spec, khóa Layer-2 `Verify Status` và `Verdict`. Quy tắc này được kiểm tra tự động bằng `node scripts/qa-gate.mjs check-separation`.
- **Dẫn chứng trong repo:** [map-02](../assets/map-02-separation-of-duties-and-anti-bias.svg).

#### Q11. Làm sao ngăn AI Agent spam Bug giả lên Jira làm đội Dev khó chịu?
- **Trả lời 30 giây:** Mọi test FAIL không bao giờ đi thẳng lên Jira. Nó phải đi qua **Bug Confirmation Gate**: `qa-reviewer-debugger` phân tích độc lập xem đó là `CONFIRMED Product Bug` hay chỉ là lỗi test script / lỗi môi trường Staging. Chỉ khi đã xác nhận là bug thật mới xuất **HTML Defect Report chuẩn ISTQB** ([istqb-bug-report-template.html](../skills/bug-reporting/references/istqb-bug-report-template.html)) kèm ảnh/log sạch và trình QA duyệt tại Human Jira Gate.

#### Q12. "Modular Skills" và "Progressive Disclosure" giải quyết vấn đề gì của Context Window?
- **Trả lời 30 giây:** Nếu nhồi tất cả checklist API, DB, Playwright, AI Eval, Bug Report vào 1 file system prompt khổng lồ, AI sẽ bị **context rot** (quên luật ở giữa) và tốn token vô ích. Với **12 Modular Skills** (`skills/*/SKILL.md`), mỗi file chỉ khai báo `name` + `description` ngắn ở frontmatter; Agent chỉ đọc toàn văn skill đúng lúc làm nhiệm vụ tương ứng (ví dụ ticket DB chỉ nạp `db-testing`).

#### Q13. Tại sao `KNOWLEDGE.md` cần có ngày hết hạn (`Expiry`)?
- **Trả lời 30 giây:** Hệ thống phần mềm đổi liên tục theo từng Sprint. Nếu trí nhớ dài hạn của AI ghi *"Checkout chưa hỗ trợ mã giảm giá"* từ 6 tháng trước mà không có hạn dùng, AI sẽ báo bug giả cho tính năng mới! Gắn trường `Expiry` và chạy `node scripts/qa-gate.mjs check-knowledge` giúp tự động nhắc QA rà soát hoặc loại bỏ kiến thức cũ.

#### Q14. Làm sao dùng chung 1 bộ quy chuẩn QA trên cả Claude Code, OpenAI Codex và Google Antigravity?
- **Trả lời 30 giây:** Áp dụng mẫu **Single Source of Truth**: toàn bộ luật nằm tại `RULES.md`, `agents/` và `skills/`; còn `CLAUDE.md`, `AGENTS.md`, `GEMINI.md` chỉ là các tệp cầu nối mỏng trỏ về nguồn chuẩn. Công cụ `scripts/init-workspace.mjs` khởi tạo trọn gói workspace cho bất kỳ tool nào trong 1 dòng lệnh.
- **Dẫn chứng trong repo:** [docs/02-multi-tool-setup.md](./02-multi-tool-setup.md) và [map-04](../assets/map-04-twelve-modular-skills-and-cross-tool.svg).

---

### Cấp 3 — Lead / Staff QA Governance, Metrics & Adoption (Q15 – Q20)

#### Q15. Hãy giải thích hệ chỉ số `D/N · A/N · V/N · VA/A` — tại sao tốt hơn một con số "% Passed"?
- **Trả lời 30 giây:** Một con số `"90% Passed"` che giấu việc bạn mới chạy 10 trên 100 yêu cầu! Hệ 4 tỷ lệ tách bạch hoàn toàn: **`D/N`** (đã thiết kế bao nhiêu trên tổng scope `N`), **`A/N`** (đã tự động hóa bao nhiêu), **`V/N`** (đã xác minh có bằng chứng độc lập bao nhiêu), và **`VA/A`** (bao nhiêu script tự động thực sự đã chạy & đối chứng — chặn code chết!). Mọi bất biến (`0 ≤ A ≤ D ≤ N`, `V ≤ D`) được `qa-gate.mjs check-coverage` khóa cứng.
- **Dẫn chứng trong repo:** [map-03](../assets/map-03-honest-metrics-and-qa-gate-cli.svg).

#### Q16. Vì sao cần `scripts/qa-gate.mjs` (Executable Quality Gate) thay vì chỉ dặn AI trong Prompt?
- **Trả lời 30 giây:** Prompt là hướng dẫn **xác suất** (AI có thể quên hoặc chiều lòng người dùng khi context dài), còn CLI script là rào chắn **tất định (deterministic)**. `qa-gate.mjs audit-ticket` tự đọc thư mục ticket, kiểm tra file bằng chứng có tồn tại thật trên đĩa không, chặn `SELF_REVIEW`, chặn `READY` khi `failed > 0`, và chống CSV Formula Injection khi xuất Excel!

#### Q17. Sự khác biệt giữa chế độ `Fast-Track` và `Full Mode` trong 4 Stages?
- **Trả lời 30 giây:** Không phải ticket sửa lỗi chính tả nào cũng cần quy trình nặng như thanh toán! **`Fast-Track`** (~70% ticket hằng ngày) gom gọn thủ tục hành chính và bỏ qua Stage 04 Debrief nếu không có rule mới, nhưng **vẫn giữ nguyên Independent Verifier & Raw Evidence**. **`Full Mode`** dùng cho Payment / Auth / Migration / AI / Epic, chạy đủ cả 4 Stage kèm cập nhật `KNOWLEDGE.md` và Golden Eval ở Human Gate 3.

#### Q18. Khi `export-csv` test case cho PO/Manager xem trên Excel, có rủi ro bảo mật gì hay bị bỏ qua?
- **Trả lời 30 giây:** **CSV Formula Injection**! Nếu một trường Test Data chứa chuỗi bắt đầu bằng `=`, `+`, `-`, `@` (ví dụ `=SUM(...)` hoặc payload kiểm thử bảo mật), khi mở bằng Excel nó có thể bị thực thi như công thức. `qa-gate.mjs export-csv` tự động làm sạch inline Markdown và trung hòa tiền tố nguy hiểm trước khi ghi file `.csv`.

#### Q19. Bạn thuyết phục Team Dev và Engineering Manager áp dụng Testing with AI như thế nào mà không bị xem là "hype"?
- **Trả lời 30 giây:** Không nói lý thuyết suông — hãy trình bày theo **khung Demo 15 phút có bằng chứng thật**: (1) Chỉ ra 4 nỗi đau thật (test xanh giả, bug lọt, review PR chậm), (2) Nhấn mạnh AI QA **bổ trợ Dev** (tìm lỗ hổng sớm ở Shift-Left, lọc sạch bug giả trước khi gửi Dev), (3) Chạy trực tiếp 1 live smoke test + `qa-gate.mjs` + HTML Bug Report ngay trước mắt team, và (4) Pilot 2 tuần trên 1 luồng không nhạy cảm trước khi nhân rộng.
- **Dẫn chứng trong repo:** [Slide Demo 15 phút](./demo-15min-slides.html) & [Speaker Script](./demo-15min-speaker-script.md).

#### Q20. Bạn đo lường ROI thực tế của Testing with AI sau 1 quý triển khai bằng những chỉ số nào?
- **Trả lời 30 giây:** Theo dõi 4 chỉ số định lượng (không đếm số lượng test case AI sinh ra!):
  1. **Thời gian Shift-Left Refinement & Design** (giảm từ nhiều giờ xuống vài chục phút nhưng số `OPEN QUESTION` tìm ra sớm trước khi code lại **tăng**).
  2. **Tỷ lệ Defect Escape lên Production** (giảm ở các luồng áp dụng kit).
  3. **False Bug Rejection Rate** (tỷ lệ bug bị Dev đóng "Invalid/Cannot Reproduce" giảm mạnh nhờ Bug Confirmation Gate).
  4. **Verified Coverage (`V/N`) & CI Lead Time** (tăng độ tin cậy thực sự thay vì coverage ảo).

---

## Tóm tắt Thực chiến

- **Điểm ăn tiền nhất khi phỏng vấn vị trí QA / AI-Assisted QA Engineer:** Cho thấy bạn không chỉ biết "gõ prompt hỏi ChatGPT", mà biết **thiết kế hệ thống kiểm soát rủi ro AI** (Separation of Duties, Honest Metrics `D/N·A/N·V/N·VA/A`, Executable CLI Gates `qa-gate.mjs`, Modular Skills và Human-in-the-Loop).

---

[← Chương 02: Cài đặt Đa công cụ](./02-multi-tool-setup.md) · [Xem 7 Nguyên lý cốt lõi →](./01-testing-with-ai-principles.md) · [Quay lại README →](../README.md)
