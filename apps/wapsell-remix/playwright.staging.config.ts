import { defineConfig, devices } from '@playwright/test';

const baseURL = process.env.STAGING_BASE_URL;

if (!baseURL) {
  throw new Error(
    'STAGING_BASE_URL is required, for example http://127.0.0.1:18601',
  );
}

export default defineConfig({
  testDir: './tests/staging',
  fullyParallel: false,
  forbidOnly: true,
  retries: process.env.CI ? 1 : 0,
  workers: 1,
  reporter: [['list'], ['html', { open: 'never' }], ['junit', { outputFile: 'test-results/staging-junit.xml' }]],
  use: {
    ...devices['Desktop Chrome'],
    baseURL,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },
  // Deliberately no webServer: staging tests must hit the already-running
  // environment, never a local dev server or the mock API.
});
