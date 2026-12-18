import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  workers: 1,
  // The fixture serves the built assets inside Playwright; no frontend server is started.
  use: { baseURL: 'http://aquasentinel.test', headless: true, screenshot: 'only-on-failure', trace: 'retain-on-failure' },
});
