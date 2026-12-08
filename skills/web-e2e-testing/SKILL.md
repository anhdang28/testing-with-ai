---
name: web-e2e-testing
description: Converts manual test cases into deterministic Playwright E2E automation with strict case-to-assertion traceability, Page Object Model separation, test-scoped data isolation, semantic locators, honest flakiness classification, and visual/accessibility/Core Web Vitals checks. Use when authoring, reviewing, or stabilizing browser E2E suites.
---

# Web E2E Testing — Deterministic Playwright Craft

Skill này chuyển đổi test case thủ công thành Playwright E2E test ổn định, truy vết chặt chẽ từng assertion về `TC-ID`, không che giấu test flaky bằng retry, và mở rộng kiểm chứng sang Visual, Accessibility và Core Web Vitals.

> [!TIP]
> Khi gặp test chập chờn (flaky), tra cứu bảng phân loại nguyên nhân gốc và mẫu sửa xác định (deterministic) tại [`references/flakiness-triage-guide.md`](./references/flakiness-triage-guide.md).

## 1. Strict Case-to-Assertion Traceability

Mỗi test Playwright phải ánh xạ tường minh với mã test case và yêu cầu gốc để dễ đối chiếu khi review hoặc khi CI đỏ:
- Đặt tag & ID trong tiêu đề test: `test('TC-001 [A1] @P1 áp dụng voucher 10% hợp lệ tại MiniShop checkout', ...)`.
- Mọi kết quả mong đợi (Expected Result) trong test case thiết kế phải có **ít nhất 1 web-first assertion** tương ứng (`await expect(...).toBeVisible()`, `toHaveText()`, `toHaveURL()`).
- **Cấm** viết test chỉ thực hiện chuỗi click mà không có assertion kiểm chứng trạng thái cuối ("smoke click-through").

## 2. Semantic Locator Priority & Zero Arbitrary Sleeps

Ưu tiên locator theo góc nhìn người dùng (user-facing) từ trên xuống dưới:

| Thứ tự | Locator | Ví dụ |
| :---: | :--- | :--- |
| **1** | `getByRole()` | `page.getByRole('button', { name: 'Thanh toán' })` |
| **2** | `getByLabel()` | `page.getByLabel('Mã giảm giá')` |
| **3** | `getByPlaceholder()` | `page.getByPlaceholder('Nhập mã voucher')` |
| **4** | `getByText()` | `page.getByText('Giảm 20,000 VND')` |
| **5** | `getByTestId()` | `page.getByTestId('checkout-final-total')` *(chỉ dùng khi thiếu semantic role/label ổn định)* |

> [!WARNING]
> **Cấm tuyệt đối:** `await page.waitForTimeout(3000)`, CSS selector phụ thuộc layout (`div > div:nth-child(3) > span`), và XPath tuyệt đối. Hãy chờ bằng **web-first assertion** hoặc `page.waitForResponse(...)` gắn với sự kiện thực tế.

## 3. Architecture Rules: POM & Test-Scoped Data Isolation

1. **Page Object Model (POM) kỷ luật:**
   - **Trong Page Object (`pages/CheckoutPage.ts`):** Chỉ chứa locators và user-level actions (`applyVoucher(code)`, `submitOrder()`).
   - **Trong Spec File (`tests/checkout.spec.ts`):** Giữ toàn bộ `expect(...)` assertions để người đọc thấy rõ test đang xác minh điều gì ngay tại file spec.
2. **Test-Scoped Data Isolation:**
   - Mỗi test tự seed dữ liệu riêng qua API fixture (không dùng chung 1 tài khoản/giỏ hàng mutable giữa các worker chạy song song).
   - Tách riêng `storageState` theo role (`buyer.json`, `seller.json`) và dọn dẹp entity test trong `afterEach` **sau** khi assertion/trace đã hoàn tất.

```typescript
// Good: Traceable, semantic, web-first assertion, POM action
test('TC-001 [A1] @P1 apply valid 10% voucher updates final total', async ({ page, seededCart }) => {
  const checkout = new CheckoutPage(page);
  await checkout.goto(seededCart.id);

  await checkout.applyVoucher('MINISHOP10');

  await expect(checkout.discountAmount).toHaveText('-20,000 VND');
  await expect(checkout.finalTotal).toHaveText('180,000 VND');
});
```

## 4. Honest Execution Classification (Never Hide Flaky Tests)

> [!IMPORTANT]
> **Cấm gộp test Pass sau khi retry vào nhóm `Passed (1st try)`.** Một bộ test phải chạy retry mới xanh là tín hiệu rủi ro tiềm ẩn (race condition của sản phẩm hoặc lỗi thiết kế test).

| Trạng thái | Định nghĩa | Cách báo cáo |
| :--- | :--- | :--- |
| **`Passed (1st try)`** | Đạt ngay lần chạy đầu tiên (`retry = 0`). | Tính vào **1st-Try Pass Rate**. |
| **`Flaky (Retry-Pass)`** | Fail ở lần đầu nhưng Pass khi retry (`retry >= 1`). | Báo cáo thành chỉ số **Flaky** riêng biệt; bắt buộc mở ticket triage theo Flakiness Guide. |
| **`Failed`** | Fail ở tất cả các lần thử. | Đính kèm `trace.zip`, screenshot, console/network error và điều tra root cause. |
| **`Skipped / Quarantined`** | Bị bỏ qua có chủ đích hoặc cách ly tạm thời. | Ghi rõ lý do, ngày cách ly và owner xử lý; không tính vào `Verified`. |

## 5. Quality Plus Checks (Visual, Accessibility, Core Web Vitals)

Tích hợp có chọn lọc trên các màn hình trọng yếu (`P1` pages như Home, Checkout, Payment):
- **Visual Regression:** Dùng `expect(page).toHaveScreenshot('checkout.png', { mask: [page.getByTestId('order-timestamp')] })` — luôn mask vùng dữ liệu động (ngày giờ, banner xoay vòng).
- **Accessibility (a11y):** Quét tự động với `@axe-core/playwright` theo chuẩn `wcag2a`, `wcag2aa` và yêu cầu `0` lỗi `critical`/`serious`.
- **Core Web Vitals Budget:** Ghi nhận `LCP`, `CLS`, `INP` thông qua Performance API trên môi trường ổn định (ví dụ ngưỡng cảnh báo `LCP <= 2500ms`, `CLS <= 0.1`).

## Verification Checklist
- [ ] Mỗi `test()` gắn mã `TC-ID` và có assertion tương ứng toàn bộ Expected Results.
- [ ] Không xuất hiện `waitForTimeout`, CSS brittle selector, hay XPath tuyệt đối.
- [ ] Các test chạy song song được (`--workers=4`) mà không tranh chấp dữ liệu.
- [ ] Test mới hoặc vừa sửa flaky đã vượt qua burn-in check (`npx playwright test <spec> --repeat-each=5`).
- [ ] Báo cáo phân tách rõ `Passed (1st try)` vs `Flaky (Retry-Pass)` vs `Failed`.
