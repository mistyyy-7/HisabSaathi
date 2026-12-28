import { test, expect } from "@playwright/test";
test("3D ledger rotates, resets, and keeps mobile entry actions accessible", async ({
  page,
}) => {
  await page.goto("/");
  const scene = page.getByRole("group", { name: /Interactive 3D ledger/ });
  const book = page.locator(".sculpture-book");
  await expect(scene).toBeVisible();
  await scene.focus();
  await page.keyboard.press("ArrowRight");
  await expect(book).toHaveAttribute("style", /--tilt-y: 3deg/);
  await page.keyboard.press("Home");
  await expect(book).toHaveAttribute("style", /--tilt-y: 0deg/);
  const box = (await scene.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(
    box.x + box.width / 2 + 64,
    box.y + box.height / 2 + 24,
    { steps: 5 },
  );
  await page.mouse.up();
  await expect(book).toHaveAttribute("style", /--tilt-y: 8deg/);
  for (const width of [320, 390, 768, 1024, 1586]) {
    await page.setViewportSize({ width, height: 844 });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole("button", { name: "Manual entry", exact: true }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.getByRole("button", { name: "Close", exact: true }).click();
  await page
    .getByRole("button", { name: "Start speaking", exact: true })
    .click();
  await expect(page.getByRole("dialog")).toBeVisible();
});
