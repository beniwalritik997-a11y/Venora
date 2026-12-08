import { test, expect } from "@playwright/test";

test.describe("VENORA End-to-End Marketplace Flows", () => {
  test("Public home, search explore, and full booking -> approve -> pay -> complete -> review lifecycle", async ({
    page,
  }) => {
    // 1. Home page & Hero search
    await page.goto("/");
    await expect(page.getByRole("heading", { name: /Flexible commercial space/i })).toBeVisible();
    await page.getByRole("button", { name: /Find Spaces/i }).click();
    await expect(page).toHaveURL(/\/explore/);

    // 2. Search filter & listing detail
    await expect(page.getByText(/Explore Verified NCR Spaces/i)).toBeVisible();
    await page.locator('a[href^="/listings/"]').first().click();
    await expect(page.getByRole("button", { name: /Request Booking/i })).toBeVisible();

    // 3. Sign up new Business user
    const uniqueEmail = `e2e.seeker.${Date.now()}@venora.test`;
    await page.goto("/signup");
    await page.getByPlaceholder("e.g. Ananya Sharma").fill("E2E Business Seeker");
    await page.getByPlaceholder("name@company.in").fill(uniqueEmail);
    await page.getByPlaceholder("Create a strong password").fill("VenoraE2E@123");
    await page.getByRole("button", { name: /Sign up as Business Seeker/i }).click();
    await expect(page).toHaveURL(/\/dashboard\/business/);

    // 4. Open a listing and submit a booking request on a unique future date
    await page.goto("/listings/cyberhub-emerald-suite-gurugram");
    const randDay = String(10 + (Math.floor(Date.now() / 1000) % 18)).padStart(2, "0");
    const randMonth = String(1 + (Math.floor(Date.now() / 100) % 11)).padStart(2, "0");
    const futureDate = `2028-${randMonth}-${randDay}`;
    await page.locator('input[type="date"]').first().fill(futureDate);
    await page.getByPlaceholder(/Product team sprint/i).fill("E2E Automated Booking Flow");
    await page.getByRole("button", { name: /Request Booking/i }).click();
    await expect(page).toHaveURL(/\/dashboard\/business/);
    await expect(page.getByText(/CyberHub Emerald Glass Suite/i).first()).toBeVisible();

    // 5. Log out and sign in as Owner via Demo Login
    await page.getByRole("button", { name: /Sign out/i }).click();
    await page.goto("/login");
    await page.getByRole("button", { name: /1-Click Sign In as OWNER/i }).click();
    await expect(page).toHaveURL(/\/dashboard\/owner/);

    // 6. Owner approves the pending booking request
    await page.getByRole("button", { name: /Booking Requests/i }).click();
    const approveBtn = page.getByRole("button", { name: /^Approve$/i }).first();
    await approveBtn.click();

    // 7. Log out and sign back in as the E2E Business user to pay & confirm
    await page.getByRole("button", { name: /Sign out/i }).click();
    await page.goto("/login");
    await page.getByPlaceholder("you@company.in").fill(uniqueEmail);
    await page.getByPlaceholder("Enter password").fill("VenoraE2E@123");
    await page.getByRole("button", { name: /^Sign In$/i }).click();
    await expect(page).toHaveURL(/\/dashboard\/business/);

    await page.getByRole("button", { name: /My Bookings/i }).click();
    await page.getByRole("button", { name: /Pay /i }).first().click();
    await page.getByRole("button", { name: /Pay & Confirm/i }).click();
    await expect(page.getByText(/CONFIRMED/i).first()).toBeVisible();

    // 8. Owner marks booking Completed, then Business submits a Review
    await page.getByRole("button", { name: /Sign out/i }).click();
    await page.goto("/login");
    await page.getByRole("button", { name: /1-Click Sign In as OWNER/i }).click();
    await page.getByRole("button", { name: /Booking Requests/i }).click();
    await page.getByRole("button", { name: /Mark Completed/i }).first().click();

    await page.getByRole("button", { name: /Sign out/i }).click();
    await page.goto("/login");
    await page.getByPlaceholder("you@company.in").fill(uniqueEmail);
    await page.getByPlaceholder("Enter password").fill("VenoraE2E@123");
    await page.getByRole("button", { name: /^Sign In$/i }).click();
    await page.getByRole("button", { name: /My Bookings/i }).click();
    await page.getByRole("button", { name: /Write Review/i }).first().click();
    await page.getByPlaceholder("Review headline").fill("Excellent E2E verified suite");
    await page.getByPlaceholder(/Share how the space worked/i).fill("Everything ran smoothly from booking to invoice.");
    await page.getByRole("button", { name: /Publish Review/i }).click();
    await expect(page.getByText(/Review published/i)).toBeVisible();
  });
});
