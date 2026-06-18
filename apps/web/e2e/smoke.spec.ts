import { test, expect, type Page } from "@playwright/test";

const PASSENGER = { id: "+233200000010", password: "Password123!" };

async function loginAsPassenger(page: Page) {
  await page.goto("/login");
  await page.fill("#identifier", PASSENGER.id);
  await page.fill("#password", PASSENGER.password);
  await page.getByRole("button", { name: "Log in" }).click();
  await page.waitForURL("**/home");
}

test.describe("Ridon smoke", () => {
  test("landing page renders with auth entry points", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveTitle(/Ridon/);
    await expect(page.getByRole("link", { name: /log ?in/i }).first()).toBeVisible();
  });

  test("passenger can log in and reach the booking home", async ({ page }) => {
    await loginAsPassenger(page);
    await expect(page.getByText("Where to?")).toBeVisible();
  });

  test("passenger can request a ride and land on the trip page", async ({ page }) => {
    await loginAsPassenger(page);
    await page.selectOption("#pickup", "ksi-knust");
    await page.selectOption("#dropoff", "ksi-kejetia");
    // Live fare quote should resolve.
    await expect(page.getByText(/GHS/).first()).toBeVisible({ timeout: 15_000 });
    await page.getByRole("button", { name: /request ride/i }).click();
    await page.waitForURL(/\/ride\/.+/, { timeout: 15_000 });
    // A freshly requested ride shows the bidding panel ("Cancel request"); if no
    // drivers matched it shows the terminal message. Either confirms the trip page.
    await expect(
      page.getByText(/cancel request|no drivers were available/i),
    ).toBeVisible({ timeout: 15_000 });
  });

  test("discovery hub pages render", async ({ page }) => {
    await loginAsPassenger(page);

    await page.getByRole("link", { name: /send a package/i }).click();
    await expect(page.getByRole("heading", { name: /new delivery/i })).toBeVisible();

    await page.goto("/journey");
    await expect(page.getByRole("button", { name: /compare options/i })).toBeVisible();

    await page.goto("/rentals");
    await expect(page.getByRole("heading", { name: /scan to unlock/i })).toBeVisible();
  });
});
