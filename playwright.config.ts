import { defineConfig, devices } from '@playwright/test';

const isCI = !!process.env.CI;

export default defineConfig({
  testDir: './tests',
  globalSetup: './src/global-setup.ts',

  // ParaBank is a shared public demo: run one test at a time so we don't overload it
  // or get blocked by its firewall.
  fullyParallel: false,
  workers: 1,

  // No retries locally. One retry in CI; a test that passes only on retry is shown as "flaky".
  retries: isCI ? 1 : 0,
  forbidOnly: isCI, // fail CI if someone left a test.only in the code

  timeout: 60_000, // the demo is slow
  expect: { timeout: 10_000 },

  reporter: [['list'], ['html', { open: 'never' }]],

  use: {
    baseURL: process.env.BASE_URL ?? 'https://parabank.parasoft.com/parabank/',
    actionTimeout: 15_000,
    navigationTimeout: 30_000,
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
  },

  projects: [
    { name: 'api', testDir: './tests/api' }, // HTTP only, no browser
    { name: 'chromium-ui', testDir: './tests/ui', use: { ...devices['Desktop Chrome'] } },
  ],
});
