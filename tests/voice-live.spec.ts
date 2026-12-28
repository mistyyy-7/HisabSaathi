import { test, expect } from "@playwright/test";
// Opt-in real-model check using whisper.cpp's public JFK speech fixture.
const sample = process.env.PW_VOICE_SAMPLE;
test.skip(
  !sample,
  "Set PW_VOICE_SAMPLE to the JFK WAV file and run voice:setup.",
);
test.use({
  launchOptions: {
    args: [
      "--use-fake-device-for-media-stream",
      "--use-fake-ui-for-media-stream",
      "--use-file-for-fake-audio-capture=" + sample,
    ],
  },
});
test("recorded speech reaches review through local Whisper without a key", async ({
  page,
  context,
}) => {
  test.setTimeout(180000);
  await context.grantPermissions(["microphone"]);
  await page.goto("/");
  await page.getByRole("button", { name: "Start speaking" }).click();
  await page.getByRole("button", { name: "Start recording" }).click();
  await expect(
    page.getByRole("button", { name: "Stop recording" }),
  ).toBeVisible();
  // Record the complete 11-second clip from Chromium's virtual microphone.
  await page.waitForTimeout(11300);
  await page.getByRole("button", { name: "Stop recording" }).click();
  await expect(page.getByRole("dialog").locator("blockquote")).toContainText(
    /country/i,
    { timeout: 130000 },
  );
  await expect(page.locator(".stats strong").first()).toHaveText("₹0");
});
