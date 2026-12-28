import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "tests",
  testMatch: "**/*.spec.ts",
  workers: 1,
  use: {
    baseURL: "http://127.0.0.1:5174",
    channel: process.env.PW_CHANNEL || undefined,
    launchOptions: { args: ["--use-fake-device-for-media-stream"] },
  },
  webServer: {
    command: "npm start",
    env: { PORT: "5174", OPENAI_API_KEY: "" },
    url: "http://127.0.0.1:5174",
    reuseExistingServer: false,
  },
});
