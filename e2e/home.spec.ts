import { expect, test } from "@playwright/test";

test("the home page shows the name as its main heading", async ({ page }) => {
  await page.goto("/");

  await expect(page.getByRole("heading", { level: 1, name: "Jennifer RAFATRO" })).toBeVisible();
});
