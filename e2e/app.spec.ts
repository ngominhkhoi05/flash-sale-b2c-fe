import { test, expect, type Page } from "@playwright/test";

async function loginViaUI(page: Page, email: string, password: string) {
  await page.goto("/login", { waitUntil: "domcontentloaded" });
  await page.locator('input[name="email"]').fill(email);
  await page.locator('input[name="password"]').fill(password);
  await page.getByTestId("login-submit").click();
}

test.describe("1. Storefront & Public Pages E2E", () => {
  test("TC-E2E-01: Trang chủ hiển thị đầy đủ và Footer có thông báo đồ án môn học", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveTitle(/Vibe Mart|Flash Sale/i);
    await expect(
      page.getByText(/Sản phẩm dành cho môn học và báo cáo đồ án môn Project & Kiểm thử phần mềm/i),
    ).toBeVisible();
    await expect(page.getByText(/Đã đăng ký Bộ Công Thương/i)).toHaveCount(0);
  });

  test("TC-E2E-02: Các trang công khai (/flash-sale, /categories, /vouchers, /search) tải thành công", async ({ page }) => {
    for (const route of ["/flash-sale", "/categories", "/vouchers", "/search"]) {
      const response = await page.goto(route);
      expect(response?.status()).toBeLessThan(400);
      await expect(page.locator("body")).toBeVisible();
    }
  });
});

test.describe("2. Authentication & Role-Based Access E2E", () => {
  test("TC-E2E-03: Form đăng nhập kiểm tra mật khẩu tối thiểu 8 ký tự", async ({ page }) => {
    await page.goto("/login", { waitUntil: "domcontentloaded" });
    await page.locator('input[name="email"]').fill("buyer@flashsale.vn");
    await page.locator('input[name="password"]').fill("123456");
    await page.getByTestId("login-submit").click();
    await expect(page.getByText(/Mật khẩu tối thiểu 8 ký tự/i)).toBeVisible();
  });

  test("TC-E2E-04: Đăng nhập tài khoản Buyer thành công", async ({ page }) => {
    await loginViaUI(page, "buyer@flashsale.vn", "12345678");
    await expect(page).not.toHaveURL(/\/login/, { timeout: 10000 });
  });

  test("TC-E2E-05: Đăng nhập tài khoản Seller và truy cập Kênh Người Bán", async ({ page }) => {
    await loginViaUI(page, "seller@flashsale.vn", "12345678");
    await expect(page).not.toHaveURL(/\/login/, { timeout: 10000 });
    await page.goto("/seller");
    await expect(page.getByText("Danh sách cần làm")).toBeVisible({ timeout: 10000 });
  });

  test("TC-E2E-06: Đăng nhập tài khoản Admin và truy cập trang Quản trị", async ({ page }) => {
    await loginViaUI(page, "admin@flashsale.vn", "12345678");
    await expect(page).not.toHaveURL(/\/login/, { timeout: 10000 });
    const res = await page.goto("/admin");
    expect(res?.status()).toBeLessThan(400);
  });
});

test.describe("3. Seller Center (Shopee Layout) E2E", () => {
  test.beforeEach(async ({ page }) => {
    await loginViaUI(page, "seller@flashsale.vn", "12345678");
    await expect(page).not.toHaveURL(/\/login/, { timeout: 10000 });
  });

  test("TC-E2E-07: Dashboard Seller hiển thị đầy đủ các khối Shopee Seller Center", async ({ page }) => {
    await page.goto("/seller");
    await expect(page.getByText("Danh sách cần làm")).toBeVisible();
    await expect(page.getByText("Phân Tích Bán Hàng")).toBeVisible();
    await expect(page.getByText("Kênh Marketing & Chiến dịch")).toBeVisible();
    await expect(page.getByText("Hiệu quả bán hàng")).toBeVisible();
    await expect(page.getByText("Gợi ý Kinh Doanh")).toBeVisible();
  });

  test("TC-E2E-08: Sidebar Kênh Người Bán hiển thị đủ các nhóm nghiệp vụ và điều hướng được", async ({ page }) => {
    await page.goto("/seller");
    for (const label of [
      "Quản Lý Đơn Hàng",
      "Quản Lý Sản Phẩm",
      "Kênh Marketing",
      "Tài Chính",
      "Quản Lý Shop",
    ]) {
      await expect(page.getByRole("button", { name: label })).toBeVisible();
    }

    await page.getByRole("navigation").getByRole("link", { name: "Thêm sản phẩm", exact: true }).click();
    await expect(page).toHaveURL(/\/seller\/products\/new/);

    await page.getByRole("link", { name: "Voucher của Shop" }).click();
    await expect(page).toHaveURL(/\/seller\/vouchers/);

    await page.getByRole("link", { name: "Nhân viên gian hàng" }).click();
    await expect(page).toHaveURL(/\/seller\/staff/);
  });
});
