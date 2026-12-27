import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: 'e2e',
  workers: 2,
  fullyParallel: true,
  timeout: 60000,
  reporter: 'list',
  use: {
    actionTimeout: 5500,
    channel: process.env['PW_BROWSER'] || 'chrome',
    baseURL: 'http://127.0.0.1:4319',
    screenshot: 'only-on-failure',
  },
  webServer: {
    command: 'node scripts/preview.cjs',
    url: 'http://127.0.0.1:4319',
    reuseExistingServer: false,
  },
});
