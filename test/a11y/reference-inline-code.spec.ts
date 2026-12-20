import { expect, test } from "@playwright/test";

test("p5.Graphics shows canvas tags as text in Parameters and remove()", async ({ page }) => {
  await page.goto("/reference/p5/p5.Graphics/");
  const params = page.getByRole("heading", { name: "Parameters" }).locator("..");
  const remove = page.getByRole("link", { name: "remove", exact: true }).locator("..");

  await expect(params.locator("code")).toHaveText("<canvas>");
  await expect(remove.locator("code").filter({ hasText: "<canvas" })).toHaveText("<canvas/>");
  await expect(page.locator("code canvas")).toHaveCount(0);
});

test("overloaded parameters show HTML tags as text", async ({ page }) => {
  await page.goto("/reference/p5/createRadio/");
  const params = page.getByRole("heading", { name: "Parameters" }).locator("..");
  await expect(params.locator("code")).toHaveText(["<div></div>", "<span></span>", "<input></input>"]);
});

test("an unclosed code span leaves the next reference link clickable", async ({ page }) => {
  await page.goto("/ko/reference/p5/number/");
  await expect(page.getByRole("link", { name: "Boolean", exact: true })).toHaveAttribute(
    "href", "/ko/reference/p5/Boolean",
  );
});
