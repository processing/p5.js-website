import { expect, test } from "@playwright/test";

const cases = [
  { pageName: "p5.Graphics", tags: ["canvas"] },
  { pageName: "createDiv", tags: ["div"] },
  { pageName: "createSpan", tags: ["span"] },
  { pageName: "createRadio", tags: ["div", "span", "input"] },
];

for (const { pageName, tags } of cases) {
  test(`${pageName} documents tags as text in Parameters`, async ({ page }) => {
    await page.goto(`/reference/p5/${pageName}/`);
    const params = page
      .getByRole("heading", { name: "Parameters", exact: true })
      .locator("..");
    await expect(params.locator("code > *")).toHaveCount(0);
    for (const tag of tags) {
      await expect(
        params.locator("code").filter({ hasText: `<${tag}` }),
      ).toBeVisible();
    }
  });
}

test("the p5.Graphics remove() summary displays the canvas tag", async ({
  page,
}) => {
  await page.goto("/reference/p5/p5.Graphics/");
  const methods = page
    .getByRole("heading", { name: "Methods", exact: true })
    .locator("..");
  await expect(methods.locator("code canvas")).toHaveCount(0);
  await expect(
    methods.locator("code").filter({ hasText: "<canvas" }),
  ).toBeVisible();
});
