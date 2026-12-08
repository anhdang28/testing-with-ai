# Flakiness Triage Guide & Deterministic Fix Patterns

Tài liệu tham khảo cho skill [`../SKILL.md`](../SKILL.md). Dùng khi phân loại và diệt tận gốc các Playwright E2E test bị `Flaky (Retry-Pass)`.

## 1. Flaky Root-Cause Taxonomy

| Nguyên nhân gốc | Triệu chứng thường gặp | Artifact cần mở đầu tiên | Mẫu sửa xác định (Deterministic Fix) |
| :--- | :--- | :--- | :--- |
| **1. Async / Network Race** | Assert chạy trước khi API response cập nhật DOM; pass ở local nhanh nhưng fail trên CI chậm. | Playwright `trace.zip` -> tab **Network** & **Action Timeline**. | Chờ response cụ thể kết hợp web-first assertion (`Promise.all([page.waitForResponse(...), button.click()])` + `await expect(el).toHaveText(...)`). |
| **2. Shared State / Data Collision** | Chạy lẻ 1 file thì Pass, chạy song song (`--workers=4`) thì Fail ngẫu nhiên. | CI shard log, API payload trùng `user_id` hoặc `cart_id`. | Tạo fixture seed tài khoản/giỏ hàng riêng theo từng test (`run_id` / `workerIndex`); không dùng chung mutable state. |
| **3. Selector Instability** | `strict mode violation` (match > 1 phần tử) hoặc `element detached from DOM` khi React/Vue re-render. | Trace DOM snapshot tại thời điểm click. | Chuyển sang semantic locator có phạm vi cha rõ ràng (`row.getByRole('button', { name: 'Xóa' })`); không lưu DOM handle cũ qua lần re-render. |
| **4. Animation / Layout Shift** | Click trượt do modal đang trượt vào hoặc banner quảng cáo đẩy nút xuống. | Trace filmstrip / video recording. | Chờ trạng thái ổn định trước khi thao tác; cấu hình `animations: 'disabled'` khi chụp screenshot; tắt tour/popup không liên quan bằng fixture. |
| **5. Clock / Timezone / Locale** | Test Pass ban ngày nhưng Fail lúc nửa đêm UTC hoặc trên runner CI có múi giờ khác máy local. | So sánh `TZ` và `locale` giữa local vs CI runner. | Khóa cứng `timezoneId` và `locale` trong `playwright.config.ts`; dùng `page.clock` cho test phụ thuộc thời gian/hết hạn voucher. |
| **6. Third-Party / Env Variance** | Lỗi `502/504` hoặc chậm bất thường từ cổng thanh toán / dịch vụ ngoài. | HAR / Network timing & server logs. | Mock có kiểm soát (route intercept / sandbox stub) ở tầng E2E UI; kiểm tra tích hợp thật ở tầng Contract/API test chuyên biệt. |

## 2. Bad vs Good Deterministic Patterns

```typescript
// BAD: Arbitrary sleep + non-retrying assertion
await page.getByRole('button', { name: 'Áp dụng' }).click();
await page.waitForTimeout(1500);
const text = await page.locator('.total-price').textContent();
expect(text).toBe('180,000 VND');

// GOOD: Wait for real network event + auto-retrying web-first assertion
const applyDone = page.waitForResponse(
  (res) => res.url().includes('/api/v1/checkout/apply-voucher') && res.status() === 200
);
await page.getByRole('button', { name: 'Áp dụng' }).click();
await applyDone;
await expect(page.getByTestId('checkout-final-total')).toHaveText('180,000 VND');
```

## 3. Quarantine & Deflake Verification Protocol

1. **Không tăng `retries` lên cao để che giấu lỗi** (giữ `retries: 1` hoặc `2` trên CI chỉ để phát hiện tín hiệu flaky, không phải để "cố cho xanh").
2. **Khi test chặn pipeline quá 2 lần do flaky:**
   - Gắn tag `@quarantine` kèm link issue triage (chứa owner + deadline sửa trong 5 ngày làm việc).
   - Loại `@quarantine` khỏi blocking gate nhưng vẫn chạy ở nightly job để theo dõi.
   - Ghi rõ test đang bị quarantine vào mục **Unverified / Quarantined** trong báo cáo QA.
3. **Tiêu chuẩn gỡ Quarantine (Burn-in Verification):**
   Chỉ gỡ `@quarantine` sau khi bản sửa chạy xanh **10/10 lần liên tiếp** không retry trên cấu hình tương đương CI:
   ```bash
   npx playwright test tests/checkout.spec.ts --repeat-each=10 --retries=0 --workers=4
   ```
