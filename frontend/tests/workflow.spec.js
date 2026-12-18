import { test as base, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import path from 'node:path';

const test = base.extend({
  page: async ({ page }, use) => {
    await page.route('http://aquasentinel.test/**', async route => {
      const url = new URL(route.request().url());
      if (url.pathname.startsWith('/api/')) {
        const response = await route.fetch({ url: `${process.env.API_TARGET || 'http://127.0.0.1:8085'}${url.pathname}${url.search}` });
        await route.fulfill({ response });
      } else {
        const root = path.resolve('dist');
        const file = path.resolve(root, `.${url.pathname === '/' ? '/index.html' : url.pathname}`);
        if (!file.startsWith(root + path.sep)) return route.abort();
        const contentType = file.endsWith('.js') ? 'application/javascript' : file.endsWith('.css') ? 'text/css' : 'text/html';
        await route.fulfill({ body: await readFile(file), contentType });
      }
    });
    await use(page);
  },
});

test.skip(!process.env.LIVE_API, 'Set LIVE_API=1 to run real-backend workflow checks. Contract tests run separately.');

const password = 'AquaDemo123!';
async function login(page, role) {
  await page.goto('/');
  await page.getByLabel('Email address').fill(`${role}@demo.aquasentinel.local`);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Sign out' })).toBeVisible();
}
async function logout(page) { await page.getByRole('button', { name: 'Sign out' }).click(); }

test('reporter, coordinator and technician complete a persisted repair workflow', async ({ page }) => {
  test.setTimeout(90000);
  const address = `Browser workflow ${Date.now()}`;
  await login(page, 'reporter');
  await expect(page.getByRole('button', { name: 'Service insights', exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'Report an issue', exact: true }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Issue category').selectOption('PIPE_LEAK');
  await dialog.getByLabel('What’s happening?').fill('Water is leaking from the roadside connector.');
  await dialog.getByLabel('Address or landmark').fill(address);
  await dialog.getByRole('button', { name: 'Submit report' }).click();
  await expect(dialog).not.toBeVisible();
  let row = page.getByRole('row').filter({ hasText: address });
  await expect(row).toBeVisible();
  const reportReference = await row.locator('.reference').innerText();
  await page.reload();
  await expect(page.getByRole('row').filter({ hasText: address })).toBeVisible();
  await logout(page);

  await login(page, 'coordinator');
  await page.getByLabel('Search address').fill(address);
  await page.getByRole('button', { name: 'Apply filters' }).click();
  row = page.getByRole('row').filter({ hasText: address });
  await row.getByRole('button', { name: /Open report/ }).click();
  await dialog.getByLabel('Priority', { exact: true }).selectOption('HIGH');
  await dialog.getByRole('button', { name: 'Update priority' }).click();
  await expect(dialog).not.toBeVisible();
  await row.getByRole('button', { name: /Open report/ }).click();
  await expect(dialog.getByLabel('Technician', { exact: true }).locator('option')).toHaveCount(2);
  await dialog.getByLabel('Technician', { exact: true }).selectOption({ label: 'Sam Taylor · technician@demo.aquasentinel.local' });
  await dialog.getByRole('button', { name: 'Assign technician' }).click();
  await expect(dialog).not.toBeVisible();
  await expect(row).toContainText('Assigned');
  await logout(page);

  await login(page, 'technician');
  const workRow = page.getByRole('row').filter({ hasText: `Repair report AQ-${Number(reportReference.split('-')[1])}` });
  await workRow.getByRole('button', { name: /Open work order/ }).click();
  await dialog.getByRole('button', { name: 'Update work status' }).click();
  await expect(dialog).not.toBeVisible();
  await workRow.getByRole('button', { name: /Open work order/ }).click();
  await dialog.getByLabel('Next status').selectOption({ label: 'In progress' });
  await dialog.getByLabel('Progress note (optional)').fill('Inspection complete. Replacing the connector.');
  await dialog.getByRole('button', { name: 'Update work status' }).click();
  await expect(dialog).not.toBeVisible();
  await workRow.getByRole('button', { name: /Open work order/ }).click();
  await dialog.getByLabel('Repair notes', { exact: true }).fill('Replaced the connector and pressure tested the line.');
  await dialog.getByLabel('Completion evidence URL').fill('https://example.com/repair-evidence.jpg');
  await dialog.getByRole('button', { name: 'Resolve repair' }).click();
  await expect(dialog).not.toBeVisible();
  await expect(workRow).toContainText('Resolved');
  await logout(page);

  await login(page, 'reporter');
  row = page.getByRole('row').filter({ hasText: address });
  await row.getByRole('button', { name: /Open report/ }).click();
  await expect(dialog.getByText('Replaced the connector and pressure tested the line.')).toBeVisible();
  await dialog.getByLabel('Comment (optional)').fill('Thank you for a quick repair.');
  await dialog.getByRole('button', { name: 'Send feedback' }).click();
  await expect(dialog).not.toBeVisible();
  await page.reload();
  await row.getByRole('button', { name: /Open report/ }).click();
  await expect(dialog.getByText('Thanks for your feedback · 5/5')).toBeVisible();
  await expect(dialog.getByRole('button', { name: 'Send feedback' })).toHaveCount(0);
  await expect(dialog.getByText('Repair completed', { exact: true }).first()).toBeVisible();
});

test('invalid login and expired sessions show actionable errors', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('Email address').fill('reporter@demo.aquasentinel.local');
  await page.getByLabel('Password', { exact: true }).fill('wrong-password');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('Invalid email or password');
  await login(page, 'reporter');
  await page.evaluate(() => sessionStorage.setItem('aquasentinel-session', 'expired-token'));
  await page.getByRole('button', { name: 'Refresh dashboard' }).click();
  await expect(page.getByRole('button', { name: 'Sign in', exact: true })).toBeVisible();
  await expect(page.getByRole('alert')).toContainText('session has expired');
});

test('mobile workspace keeps reporting accessible', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await login(page, 'reporter');
  await expect(page.getByRole('button', { name: 'Report an issue', exact: true })).toBeVisible();
  const layout = await page.evaluate(() => ({
    width: innerWidth, scroll: document.documentElement.scrollWidth,
    overflow: [...document.querySelectorAll('body *')].filter(element => element.getBoundingClientRect().right > innerWidth + 1)
      .map(element => ({ tag: element.tagName, class: element.className, right: element.getBoundingClientRect().right })).slice(0, 15),
  }));
  expect(layout.scroll, JSON.stringify(layout)).toBeLessThanOrEqual(layout.width);
  await page.screenshot({ path: 'test-results/mobile-workspace.png', fullPage: true });
});

test('registration verifies an emailed code before allowing reporter login', async ({ page }) => {
  const email = `browser.${Date.now()}@example.com`;
  await page.goto('/');
  await page.getByRole('button', { name: 'Create an account', exact: true }).click();
  await page.getByLabel('Your name').fill('Browser Reporter');
  await page.getByLabel('Email address').fill(email);
  await page.getByLabel('Password', { exact: true }).fill('BrowserReporter123!');
  await page.getByRole('button', { name: 'Send verification code' }).click();
  await expect(page.getByLabel('Verification code')).toBeVisible();
  let code;
  // The demo profile logs its local OTP instead of sending SMTP email.
  // Production never exposes verification codes through an API or this UI.
  await expect.poll(async () => {
    const log = await readFile(process.env.DEMO_LOG || '../backend/target/demo-server.log', 'utf8');
    const line = log.split('\n').filter(line => line.includes(`LOCAL DEMO verification for ${email}:`)).at(-1);
    code = line?.match(/: (\d{6}) \(expires/)[1];
    return Boolean(code);
  }).toBe(true);
  await page.getByLabel('Verification code').fill(code);
  await page.getByRole('button', { name: 'Verify email', exact: true }).click();
  await expect(page.getByRole('status')).toContainText('Email verified');
  await page.getByLabel('Email address').fill(email);
  await page.getByLabel('Password', { exact: true }).fill('BrowserReporter123!');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Hello, Browser.' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Report an issue', exact: true })).toBeVisible();
  await page.screenshot({ path: 'test-results/desktop-workspace.png', fullPage: true });
});
