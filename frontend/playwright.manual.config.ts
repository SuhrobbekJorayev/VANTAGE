import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  workers: 1,
  timeout: 60_000,
  expect: {
    timeout: 10_000,
  },
  globalSetup: './e2e/global-setup.ts',
  globalTeardown: './e2e/global-teardown.ts',
  reporter: [['list']],
  use: {
    baseURL: 'http://127.0.0.1:5173',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'off',
    launchOptions: {
      // Use the full Chromium binary; nothing is downloaded or installed.
      executablePath:
        process.env.PLAYWRIGHT_EXECUTABLE_PATH ??
        `${process.env.USERPROFILE ?? ''}\\AppData\\Local\\ms-playwright\\chromium-1255\\chrome-win64\\chrome.exe`,
    },
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  webServer: [],
})
