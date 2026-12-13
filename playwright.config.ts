import { defineConfig } from "@playwright/test"

export default defineConfig({
  testDir: "./tests",
  testMatch: "**/*.spec.ts",
  workers: 2,
  use: {
    viewport: { width: 1200, height: 750 },
    screenshot: "only-on-failure",
    trace: "retain-on-failure",
  },
  projects: [
    { name: "chromium", use: { browserName: "chromium" } },
    { name: "firefox", testIgnore: "**/renderer.spec.ts", use: { browserName: "firefox" } },
    {
      name: "webkit",
      testIgnore: "**/renderer.spec.ts",
      use: { browserName: "webkit", launchOptions: { executablePath: process.env.WEBKIT_PATH } },
    },
  ],
})
