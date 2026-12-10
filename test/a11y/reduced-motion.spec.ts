import { expect, test } from "@playwright/test";

test("homepage logo respects site and system reduced motion preferences", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");

  const logo = page.locator(".homepage-header-top svg");
  const accessibilityMenu = page.getByRole("button", { name: "Accessibility" });
  const reducedMotion = page.getByRole("button", { name: "Reduced Motion" });

  await expect(logo).toHaveCSS("animation-name", "spin");
  await accessibilityMenu.click();
  await reducedMotion.click();
  await expect(logo).toHaveCSS("animation-name", "none");

  await page.reload();
  await expect(logo).toHaveCSS("animation-name", "none");
  await accessibilityMenu.click();
  await expect(
    page.getByRole("option", { name: "Reduced Motion", selected: true }),
  ).toBeVisible();
  await reducedMotion.click();
  await expect(logo).toHaveCSS("animation-name", "spin");

  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(logo).toHaveCSS("animation-name", "none");
});
