import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { defineConfig, devices } from '@playwright/test';

/*
 * Playwright re-evaluates this config in every worker, so the port is picked
 * once in the main process and handed to workers through the env.
 */
process.env.ORA_E2E_PORT ??= process.env.CI
  ? '3000'
  : execFileSync(process.execPath, [path.join(__dirname, 'scripts/free-port.mjs')])
      .toString()
      .trim();
const port = process.env.ORA_E2E_PORT;
const baseURL = `http://localhost:${port}`;

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: 'html',
  use: {
    baseURL,

    trace: 'retain-on-failure',
  },

  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],

  webServer: {
    command: `pnpm gen:registry && pnpm build && pnpm exec next start -p ${port}`,
    url: baseURL,
    env: { NEXT_DIST_DIR: '.next-e2e', NEXT_PUBLIC_ORA_E2E: '1' },
    reuseExistingServer: false,
    timeout: 5 * 60_000,
  },
});
