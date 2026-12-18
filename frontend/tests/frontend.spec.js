import AxeBuilder from '@axe-core/playwright';
import { test, expect, imageFile, login } from './fixtures';

test('role routes, deep links, denied pages, history and sign-out', async ({ page }) => {
  await page.goto('/reporter/issues/1');
  await expect(page).toHaveURL(/login/);
  await page.getByLabel('Email address').fill('reporter@demo.aquasentinel.local');
  await page.getByLabel('Password', { exact: true }).fill('AquaDemo123!');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page).toHaveURL(/reporter\/issues\/1$/);
  await expect(page.getByText('Issue reported', { exact: true })).toBeVisible();
  await page.reload(); await expect(page.getByText('Issue reported', { exact: true })).toBeVisible();
  await page.goto('/coordinator/analytics'); await expect(page.getByRole('heading', { name: 'This page belongs to another workspace.' })).toBeVisible();
  await page.getByRole('link', { name: 'Return to workspace' }).click();
  await page.getByRole('button', { name: 'Sign out' }).click();
  expect(await page.evaluate(() => sessionStorage.getItem('aquasentinel-session'))).toBeNull();
});

test('registration confirms passwords, verifies OTP and creates a reporter workspace', async ({ page, backend }) => {
  await page.goto('/register');
  await page.getByLabel('Your name').fill('New Reporter');
  await page.getByLabel('Email address').fill('new@example.com');
  await page.getByLabel('Password', { exact: true }).fill('ReporterPass123');
  await page.getByLabel('Confirm password').fill('DifferentPass');
  await page.getByRole('button', { name: 'Send verification code' }).click();
  await expect(page.getByRole('alert')).toContainText('Passwords do not match');
  await page.getByLabel('Confirm password').fill('ReporterPass123');
  await page.getByRole('button', { name: 'Send verification code' }).click();
  await expect(page).toHaveURL(/verify/);
  await page.getByLabel('Verification code').fill('000000');
  await page.getByRole('button', { name: 'Verify email', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('Invalid or expired OTP');
  await page.getByLabel('Verification code').fill('123456');
  await page.getByRole('button', { name: 'Verify email', exact: true }).click();
  await expect(page.getByRole('status')).toContainText('Email verified');
  await page.getByLabel('Email address').fill('new@example.com');
  await page.getByLabel('Password', { exact: true }).fill('ReporterPass123');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page).toHaveURL(/reporter\/overview/);
  expect(backend.state.pending.role).toBeUndefined();
});

test('report location, severity, image and authoritative fields use the upload contract', async ({ page, backend }) => {
  await login(page);
  await page.getByRole('link', { name: 'Report an issue', exact: true }).click();
  await page.getByLabel('Issue category').selectOption('PIPE_LEAK');
  await page.getByLabel('What’s happening?').fill('A broken roadside connector is leaking.');
  await page.getByLabel('Address or landmark').fill('New Avenue');
  await page.getByLabel('Estimated severity (optional)').selectOption('HIGH');
  await page.getByLabel('Latitude', { exact: true }).fill('17.385');
  await page.getByLabel('Longitude', { exact: true }).fill('78.4867');
  await page.getByLabel('Issue photo (optional)').setInputFiles(imageFile);
  await expect(page.getByAltText('Selected upload preview')).toBeVisible();
  await page.getByRole('button', { name: 'Submit report', exact: true }).click();
  await expect(page).toHaveURL(/reporter\/issues\/13/);
  const create = backend.state.requests.find(r => r.path === '/api/issues' && r.method === 'POST');
  expect(create.body).toMatchObject({ estimatedSeverity: 'HIGH', latitude: 17.385, longitude: 78.4867 });
  for (const field of ['ownerId', 'reporterId', 'role', 'status', 'createdAt', 'priority']) expect(create.body[field]).toBeUndefined();
  expect(backend.state.requests.some(r => r.path === '/api/issues/13/media' && r.method === 'POST')).toBe(true);
});

test('failed photo upload retries without creating duplicate reports', async ({ page, backend }) => {
  backend.state.mediaFailure = true;
  await login(page); await page.goto('/reporter/reports/new');
  await page.getByLabel('Issue category').selectOption('TAP_LEAK');
  await page.getByLabel('What’s happening?').fill('Leaking tap');
  await page.getByLabel('Address or landmark').fill('Library');
  await page.getByLabel('Issue photo (optional)').setInputFiles(imageFile);
  await page.getByRole('button', { name: 'Submit report', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Retry photo upload' })).toBeVisible();
  await expect(page.getByText('This upload is too large for the service. Choose a smaller image.')).toBeVisible();
  backend.state.mediaFailure = false;
  await page.getByRole('button', { name: 'Retry photo upload' }).click();
  await expect(page).toHaveURL(/issues\/13/);
  expect(backend.state.requests.filter(r => r.path === '/api/issues' && r.method === 'POST')).toHaveLength(1);
});

test('bad image types and size limits are validated before upload', async ({ page }) => {
  await login(page); await page.goto('/reporter/reports/new');
  await page.getByLabel('Issue photo (optional)').setInputFiles({ name: 'unsafe.svg', mimeType: 'image/svg+xml', buffer: Buffer.from('<svg/>') });
  await expect(page.getByRole('alert')).toContainText('Choose a JPEG, PNG, or WebP');
  await page.getByLabel('Issue photo (optional)').setInputFiles({ name: 'large.png', mimeType: 'image/png', buffer: Buffer.alloc(5 * 1024 * 1024 + 1) });
  await expect(page.getByRole('alert')).toContainText('no larger than 5 MB');
});

test('missing backend features are explicit and never fabricate a successful action', async ({ page, backend }) => {
  backend.state.extended = false;
  await login(page); await page.goto('/reporter/reports/new');
  await expect(page.getByLabel('Estimated severity (optional)')).toBeDisabled();
  await expect(page.getByLabel('Issue photo (optional)')).toBeDisabled();
  await page.getByRole('link', { name: 'Notifications', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('not available from the connected service');
  expect(backend.state.requests.filter(r => r.path === '/api/notifications')).toHaveLength(0);
  await page.getByRole('button', { name: 'Sign out' }).click();
  await login(page, 'coordinator'); await page.goto('/coordinator/reports');
  await expect(page.getByRole('button', { name: 'Export filtered report' })).toBeDisabled();
  await page.goto('/coordinator/analytics');
  await expect(page.getByRole('alert')).toContainText('not labelled as medians');
  await expect(page.getByText('Mean response (observation → assignment)')).toBeVisible();
});

test('report filters persist in the URL and pagination survives reload', async ({ page }) => {
  await login(page); await page.goto('/reporter/reports');
  await page.getByRole('button', { name: 'Next page' }).click();
  await expect(page).toHaveURL(/page=1/);
  await expect(page.getByText('Page 2 of 2', { exact: false })).toBeVisible();
  await page.reload(); await expect(page.getByText('Page 2 of 2', { exact: false })).toBeVisible();
  await page.getByLabel('Search address').fill('Central');
  await page.getByRole('button', { name: 'Apply filters' }).click();
  await expect(page).toHaveURL(/area=Central/);
  await expect(page.getByRole('row').filter({ hasText: 'Central Park' })).toBeVisible();
  await expect(page.getByRole('row').filter({ hasText: 'Park Avenue 2' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Clear filters' }).click();
  await expect(page.getByText('12 records', { exact: false })).toBeVisible();
});

test('coordinator review, required target date and priority call the correct APIs', async ({ page, backend }) => {
  await login(page, 'coordinator'); await page.goto('/coordinator/issues/1');
  await page.getByLabel('Review note').fill('Location and leak verified.');
  await page.getByRole('button', { name: 'Save review', exact: true }).click();
  await expect(page.getByText('Review recorded.')).toBeVisible();
  await page.getByLabel('Priority', { exact: true }).selectOption('CRITICAL');
  await page.getByRole('button', { name: 'Update priority' }).click();
  await expect(page.getByText('Priority updated.')).toBeVisible();
  await page.getByLabel('Technician', { exact: true }).selectOption('3');
  await expect(page.getByLabel('Target completion date')).toHaveAttribute('required', '');
  await page.getByLabel('Target completion date').fill('2027-01-01T18:00');
  await page.getByRole('button', { name: 'Assign technician', exact: true }).click();
  await expect(page.getByText('Assigned', { exact: true })).toBeVisible();
  expect(backend.state.requests.find(r => r.path === '/api/issues/1/assignments').body).toMatchObject({ technicianId: 3, dueAt: '2027-01-01T18:00' });
});

test('duplicate linking preserves reporter context and rejects self links in the UI', async ({ page, backend }) => {
  await login(page, 'coordinator'); await page.goto('/coordinator/issues/1');
  await page.getByText('Link a duplicate report', { exact: true }).click();
  await page.getByLabel('Original issue ID').fill('1');
  await page.getByRole('button', { name: 'Link duplicate', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('cannot duplicate itself');
  await page.getByLabel('Original issue ID').fill('2');
  await page.getByRole('button', { name: 'Link duplicate', exact: true }).click();
  await expect(page.getByText('Linked to AQ-0002.', { exact: false })).toBeVisible();
  expect(backend.state.issues[0].reporterId).toBe(1);
});

test('technician follows acceptance, inspection, progress and completion with evidence', async ({ page, backend }) => {
  await login(page, 'technician'); await page.goto('/technician/work-orders/41');
  await expect(page.getByRole('button', { name: 'Resolve repair' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Update work status' }).click();
  await expect(page.getByLabel('Next status')).toHaveValue('INSPECTING');
  await page.getByRole('button', { name: 'Update work status' }).click();
  await expect(page.getByLabel('Next status')).toHaveValue('IN_PROGRESS');
  await page.getByRole('button', { name: 'Update work status' }).click();
  await page.getByLabel('Repair notes', { exact: true }).fill('Replaced connector; pressure tested.');
  await page.getByLabel('Completion evidence URL').fill('https://example.com/after.jpg');
  await page.getByRole('button', { name: 'Resolve repair' }).click();
  await expect(page.getByRole('heading', { name: 'Repair completed', exact: true })).toBeVisible();
  expect(backend.state.work[0].status).toBe('RESOLVED');
});

test('resolution feedback survives reload and coordinator reopening keeps original history', async ({ page, backend }) => {
  backend.state.issues[0].status = 'RESOLVED';
  backend.state.issues[0].resolution = { repairNotes: 'Original repair', evidenceUrl: 'https://example.com/repair.jpg', resolvedAt: now() };
  await login(page); await page.goto('/reporter/issues/1');
  await page.getByLabel('Comment (optional)').fill('Quick response');
  await page.getByRole('button', { name: 'Send feedback' }).click();
  await page.reload(); await expect(page.getByText('Thanks for your feedback · 5/5')).toBeVisible();
  await page.getByRole('button', { name: 'Sign out' }).click();
  await login(page, 'coordinator'); await page.goto('/coordinator/issues/1');
  await page.getByLabel('Reason for reopening').fill('The same joint is leaking again.');
  await page.getByRole('button', { name: 'Reopen report', exact: true }).click();
  await expect(page.getByText('Original repair completed', { exact: true })).toBeVisible();
  await expect(page.getByText('The same joint is leaking again.', { exact: true })).toBeVisible();
  expect(backend.state.issues[0].reopenCount).toBe(1);
});

test('notifications support opening reports and marking them read', async ({ page, backend }) => {
  await login(page, 'coordinator'); await page.goto('/coordinator/alerts');
  await expect(page.getByText('High-priority response overdue', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Mark as read' }).click();
  await expect(page.getByRole('button', { name: 'Mark as read' })).toHaveCount(0);
  expect(backend.state.alerts[0].readAt).toBeTruthy();
  await page.getByRole('link', { name: 'Open report', exact: true }).click();
  await expect(page).toHaveURL(/coordinator\/issues\/1/);
});

test('analytics charts, equivalent tables, filters, map and CSV export', async ({ page, backend }) => {
  await login(page, 'coordinator'); await page.goto('/coordinator/analytics');
  await expect(page.locator('.analytics-grid').getByText('Median response', { exact: true })).toBeVisible();
  await expect(page.getByRole('table', { name: 'Category chart data' })).toContainText('Pipe leak');
  await expect(page.getByRole('table', { name: 'Recorded repeat locations' })).toContainText('Central Park');
  await page.getByLabel('From date').fill('2026-12-01');
  await page.getByLabel('To date').fill('2026-12-18');
  await page.getByRole('button', { name: 'Apply analytics filters' }).click();
  await expect(page).toHaveURL(/from=2026-12-01/);
  await page.goto('/coordinator/reports?status=OPEN&category=PIPE_LEAK&from=2026-12-01&to=2026-12-18');
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export filtered report' }).click();
  expect((await download).suggestedFilename()).toContain('aquasentinel-reports');
  expect(backend.state.requests.find(r => r.path === '/api/reports/issues/export').query).toMatchObject({ status: 'OPEN', category: 'PIPE_LEAK', from: '2026-12-01', to: '2026-12-18' });
});

test('404 and 403 errors do not render unauthorized report details', async ({ page }) => {
  await login(page); await page.goto('/reporter/issues/999');
  await expect(page.getByRole('alert')).toContainText('Issue was not found');
  await expect(page.getByRole('heading', { name: 'Photos & evidence' })).toHaveCount(0);
  await page.goto('/does-not-exist'); await expect(page.getByRole('heading', { name: 'We couldn’t find that page.' })).toBeVisible();
});

test('expired token returns to login and does not retain private screen data', async ({ page }) => {
  await login(page); await page.evaluate(() => sessionStorage.setItem('aquasentinel-session', 'expired'));
  await page.getByRole('button', { name: 'Refresh dashboard' }).click();
  await expect(page).toHaveURL(/login/);
  await expect(page.getByRole('alert')).toContainText('session has expired');
});

test('desktop and mobile pages have no serious accessibility violations or page overflow', async ({ page }) => {
  await page.goto('/login');
  expect((await new AxeBuilder({ page }).analyze()).violations.filter(v => ['serious', 'critical'].includes(v.impact))).toEqual([]);
  await login(page); await page.goto('/reporter/reports/new');
  await expect(page.getByLabel('Issue category')).toBeVisible();
  expect((await new AxeBuilder({ page }).disableRules(['color-contrast']).analyze()).violations.filter(v => ['serious', 'critical'].includes(v.impact))).toEqual([]);
  await page.screenshot({ path: 'test-results/desktop-report.png', fullPage: true });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/reporter/overview');
  await expect(page.getByRole('link', { name: 'Report an issue', exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: 'test-results/mobile-workspace.png', fullPage: true });
});

test('category-specific login portals enforce role boundaries and route to distinct dashboards', async ({ page }) => {
  await page.goto('/login');
  const portalNav = page.getByRole('navigation', { name: 'Login category' });
  await portalNav.getByRole('link', { name: /Coordinator/ }).click();
  await expect(page).toHaveURL(/\/login\/coordinator$/);
  await expect(page.getByRole('heading', { name: 'Coordinator sign in' })).toBeVisible();
  await expect(page.getByText('Coordinator accounts are provisioned by a system administrator.')).toBeVisible();
  expect((await new AxeBuilder({ page }).analyze()).violations.filter(v => ['serious', 'critical'].includes(v.impact))).toEqual([]);

  // Reporter cannot sign in through Coordinator portal
  await page.getByLabel('Email address').fill('reporter@demo.aquasentinel.local');
  await page.getByLabel('Password', { exact: true }).fill('AquaDemo123!');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('reporter portal');

  // Coordinator signs in through Coordinator portal -> Coordinator dashboard
  await page.getByLabel('Email address').fill('coordinator@demo.aquasentinel.local');
  await page.getByLabel('Password', { exact: true }).fill('AquaDemo123!');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page).toHaveURL(/\/coordinator\/overview$/);
  await expect(page.getByText('COORDINATOR OPERATIONS COMMAND')).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Priority triage & assignment' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Field capacity & SLA snapshot' })).toBeVisible();
  await page.getByRole('button', { name: 'Sign out' }).click();

  // Technician portal -> Technician dashboard
  await page.getByRole('navigation', { name: 'Login category' }).getByRole('link', { name: /Technician/ }).click();
  await expect(page).toHaveURL(/\/login\/technician$/);
  await expect(page.getByRole('heading', { name: 'Technician sign in' })).toBeVisible();
  expect((await new AxeBuilder({ page }).analyze()).violations.filter(v => ['serious', 'critical'].includes(v.impact))).toEqual([]);
  await page.getByLabel('Email address').fill('technician@demo.aquasentinel.local');
  await page.getByLabel('Password', { exact: true }).fill('AquaDemo123!');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page).toHaveURL(/\/technician\/overview$/);
  await expect(page.getByText('FIELD TECHNICIAN WORKSPACE')).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Active field queue' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Field repair stages' })).toBeVisible();
  await page.getByRole('button', { name: 'Sign out' }).click();

  // Reporter portal -> Reporter dashboard
  await page.getByRole('navigation', { name: 'Login category' }).getByRole('link', { name: /Reporter/ }).click();
  await expect(page).toHaveURL(/\/login\/reporter$/);
  await expect(page.getByRole('heading', { name: 'Reporter sign in' })).toBeVisible();
  await page.getByLabel('Email address').fill('reporter@demo.aquasentinel.local');
  await page.getByLabel('Password', { exact: true }).fill('AquaDemo123!');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page).toHaveURL(/\/reporter\/overview$/);
  await expect(page.getByText('REPORTER COMMUNITY DASHBOARD')).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Your report pipeline' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Resolved & feedback ready' })).toBeVisible();
});

test('debounced search resets page and notifications support mark all as read', async ({ page, backend }) => {
  await login(page, 'coordinator');
  await page.goto('/coordinator/reports?page=1');
  await page.getByLabel('Search reports').fill('Central');
  await expect(page).toHaveURL(/search=Central/);
  await expect(page).not.toHaveURL(/page=1/);
  await expect(page.getByRole('row').filter({ hasText: 'Central Park' })).toBeVisible();

  await page.goto('/coordinator/alerts');
  await expect(page.getByRole('button', { name: 'Mark all as read' })).toBeVisible();
  await page.getByRole('button', { name: 'Mark all as read' }).click();
  await expect(page.getByRole('button', { name: 'Mark all as read' })).toHaveCount(0);
  expect(backend.state.alerts[0].readAt).toBeTruthy();
});

function now() { return '2026-12-18T10:00:00'; }
