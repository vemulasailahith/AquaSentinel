import { test as base, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import path from 'node:path';

export const imageFile = { name: 'leak.png', mimeType: 'image/png', buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a5wAAAABJRU5ErkJggg==', 'base64') };
const now = '2026-12-18T10:00:00';
const people = {
  REPORTER: { id: 1, name: 'Alex Morgan', email: 'reporter@demo.aquasentinel.local', role: 'REPORTER' },
  COORDINATOR: { id: 2, name: 'Jordan Lee', email: 'coordinator@demo.aquasentinel.local', role: 'COORDINATOR' },
  TECHNICIAN: { id: 3, name: 'Sam Taylor', email: 'technician@demo.aquasentinel.local', role: 'TECHNICIAN' },
};
const pageOf = (values, query) => {
  const size = Number(query.get('size')) || 10, page = Number(query.get('page')) || 0;
  return { content: values.slice(page * size, (page + 1) * size), totalElements: values.length, totalPages: Math.ceil(values.length / size), first: page === 0, last: (page + 1) * size >= values.length, size, page };
};
export function createBackend() {
  const state = {
    extended: true, requests: [], mediaFailure: false, markReadFailure: false,
    issues: Array.from({ length: 12 }, (_, index) => ({ id: index + 1, reporterId: 1, category: index % 2 ? 'TAP_LEAK' : 'PIPE_LEAK', description: `Water is leaking at location ${index + 1}.`, address: index ? `Park Avenue ${index + 1}` : 'Central Park', latitude: 17.38 + index * .001, longitude: 78.48, priority: 'MEDIUM', status: index === 1 ? 'ASSIGNED' : 'OPEN', observedAt: now, createdAt: now, updatedAt: now, reopenCount: 0, workOrderId: index === 1 ? 41 : null })),
    work: [{ id: 41, issueId: 2, technicianId: 3, status: 'ASSIGNED', dueAt: '2027-01-01T18:00:00' }],
    feedback: {}, media: {}, history: {},
    alerts: [{ id: 1, title: 'High-priority response overdue', message: 'Report AQ-0001 exceeded its target response time.', issueId: 1, createdAt: now, readAt: null }],
  };
  function openapi() {
    const paths = { '/api/issues': { get: { parameters: ['status', 'area', 'page', 'size', ...(state.extended ? ['category', 'from', 'to'] : [])].map(name => ({ name })) } } };
    if (state.extended) {
      for (const [p, method] of [['/api/issues/{id}/media', 'post'], ['/api/issues/{id}/media', 'get'], ['/api/media/{id}/content', 'get'], ['/api/issues/{id}/reopen', 'post'], ['/api/issues/{id}/review', 'patch'], ['/api/notifications', 'get'], ['/api/notifications/unread-count', 'get'], ['/api/notifications/{id}/read', 'patch'], ['/api/notifications/read-all', 'patch'], ['/api/reports/analytics', 'get'], ['/api/reports/issues/export', 'get']]) {
        paths[p] ||= {}; paths[p][method] = {};
      }
    }
    return { paths, components: { schemas: { CreateIssueRequest: { properties: state.extended ? { estimatedSeverity: { type: 'string' } } : {} } } } };
  }
  const problem = (status, detail) => ({ status, json: { type: 'about:blank', title: 'Request failed', status, detail }, contentType: 'application/problem+json' });
  async function respond(request) {
    const url = new URL(request.url()), p = url.pathname, method = request.method();
    let body; try { body = request.postDataJSON(); } catch { body = request.postData(); }
    state.requests.push({ path: p, method, body, query: Object.fromEntries(url.searchParams), auth: request.headers().authorization });
    const ok = json => ({ status: 200, json });
    if (p === '/v3/api-docs') return ok(openapi());
    if (p === '/api/auth/login') {
      if (body.password !== 'AquaDemo123!' && body.password !== 'ReporterPass123') return problem(401, 'Invalid email or password');
      const user = Object.values(people).find(u => u.email === body.email) || state.registered;
      if (!user || user.email !== body.email) return problem(401, 'Invalid email or password');
      if (body.role && user.role !== body.role) return problem(403, `This account belongs to the ${user.role.toLowerCase()} portal. Please switch to the matching login section.`);
      return ok({ token: `token-${user.role}`, role: user.role });
    }
    if (p === '/api/auth/register') { state.pending = body; return { status: 200, body: 'OTP sent', contentType: 'text/plain' }; }
    if (p === '/api/auth/verify-otp') {
      if (body.otp !== '123456') return problem(400, 'Invalid or expired OTP');
      state.registered = { ...state.pending, id: 1, role: 'REPORTER' }; people.REPORTER.name = state.pending.name;
      return { status: 200, body: 'Verified', contentType: 'text/plain' };
    }
    if (p === '/api/auth/logout') return ok({ message: 'Signed out successfully' });
    const role = request.headers().authorization?.replace('Bearer token-', '');
    const user = people[role];
    if (!user) return problem(401, 'Authentication is required');
    if (p === '/api/users/me') return ok(state.registered && role === 'REPORTER' ? state.registered : user);
    if (p === '/api/dashboard') {
      if (role === 'TECHNICIAN') {
        return ok({
          total: state.work.length,
          active: state.work.filter(w => w.status !== 'RESOLVED').length,
          resolved: state.work.filter(w => w.status === 'RESOLVED').length,
          overdue: 0,
          role: 'TECHNICIAN',
          breakdown: {
            assigned: state.work.filter(w => w.status === 'ASSIGNED').length,
            accepted: state.work.filter(w => w.status === 'ACCEPTED').length,
            inspecting: state.work.filter(w => w.status === 'INSPECTING').length,
            inProgress: state.work.filter(w => w.status === 'IN_PROGRESS').length,
            resolved: state.work.filter(w => w.status === 'RESOLVED').length,
          },
        });
      }
      return ok({
        total: state.issues.length,
        active: state.issues.filter(i => !['RESOLVED', 'DUPLICATE'].includes(i.status)).length,
        resolved: state.issues.filter(i => i.status === 'RESOLVED').length,
        overdue: role === 'COORDINATOR' ? 1 : 0,
        role,
        breakdown: {
          open: state.issues.filter(i => i.status === 'OPEN').length,
          assigned: state.issues.filter(i => i.status === 'ASSIGNED').length,
          inProgress: state.issues.filter(i => ['ACCEPTED', 'INSPECTING', 'IN_PROGRESS'].includes(i.status)).length,
          resolved: state.issues.filter(i => i.status === 'RESOLVED').length,
          duplicates: state.issues.filter(i => i.status === 'DUPLICATE').length,
        },
      });
    }
    if (p === '/api/users/technicians') return ok(pageOf([people.TECHNICIAN], url.searchParams));
    if (p === '/api/issues' && method === 'POST') {
      const issue = { ...body, id: state.issues.length + 1, reporterId: 1, status: 'OPEN', createdAt: now, observedAt: body.observedAt || now };
      state.issues.unshift(issue); return { status: 201, json: issue };
    }
    if (['/api/issues', '/api/issues/mine'].includes(p)) {
      const searchText = (url.searchParams.get('search') || url.searchParams.get('query') || '').toLowerCase();
      const filtered = state.issues.filter(i =>
        (!url.searchParams.get('area') || i.address.toLowerCase().includes(url.searchParams.get('area').toLowerCase()))
        && (!url.searchParams.get('status') || i.status === url.searchParams.get('status'))
        && (!url.searchParams.get('category') || i.category === url.searchParams.get('category'))
        && (!searchText || `${i.address} ${i.description} ${i.category}`.toLowerCase().includes(searchText))
      );
      return ok(pageOf(filtered, url.searchParams));
    }
    if (p === '/api/work-orders/mine') {
      const searchText = (url.searchParams.get('search') || url.searchParams.get('query') || '').toLowerCase();
      const filtered = state.work.filter(w => {
        const issue = state.issues.find(i => i.id === w.issueId);
        return (!url.searchParams.get('status') || w.status === url.searchParams.get('status'))
          && (!url.searchParams.get('category') || issue?.category === url.searchParams.get('category'))
          && (!url.searchParams.get('area') || issue?.address?.toLowerCase().includes(url.searchParams.get('area').toLowerCase()))
          && (!searchText || `${issue?.address || ''} ${issue?.description || ''} ${issue?.category || ''}`.toLowerCase().includes(searchText));
      });
      return ok(pageOf(filtered, url.searchParams));
    }
    if (p.startsWith('/api/issues/')) {
      const parts = p.split('/'), id = Number(parts[3]), issue = state.issues.find(i => i.id === id);
      if (!issue) return problem(404, 'Issue was not found');
      if (parts.length === 4) return ok(issue);
      if (parts[4] === 'history') return ok(pageOf(state.history[id] || [{ id: 1, newStatus: 'OPEN', note: 'Issue reported', createdAt: now }], url.searchParams));
      if (parts[4] === 'triage') {
        Object.assign(issue, body.duplicateIssueId ? { duplicateOfIssueId: body.duplicateIssueId, canonicalStatus: 'OPEN', status: 'DUPLICATE' } : { priority: body.priority });
        return ok(issue);
      }
      if (parts[4] === 'assignments') {
        const work = { id: 42, issueId: id, technicianId: body.technicianId, status: 'ASSIGNED', dueAt: body.dueAt };
        state.work.unshift(work); Object.assign(issue, { workOrderId: 42, status: 'ASSIGNED' }); return { status: 201, json: work };
      }
      if (parts[4] === 'feedback') {
        if (method === 'POST') { state.feedback[id] = body; return { status: 201, json: { id, ...body } }; }
        return state.feedback[id] ? ok(state.feedback[id]) : { status: 204 };
      }
      if (parts[4] === 'media') {
        if (!state.extended) return problem(404, 'Not implemented');
        if (method === 'POST') {
          if (state.mediaFailure) return problem(413, 'Upload exceeds service size limit');
          const media = { id: id + 100, fileUrl: `/api/media/${id + 100}/content`, originalName: 'leak.png' };
          state.media[id] = [media]; return { status: 201, json: media };
        }
        return ok(state.media[id] || []);
      }
      if (parts[4] === 'review' && state.extended) { issue.reviewOutcome = body.outcome; return ok(issue); }
      if (parts[4] === 'reopen' && state.extended) {
        issue.status = 'REOPENED'; issue.reopenCount = (issue.reopenCount || 0) + 1;
        state.history[id] = [{ id: 1, newStatus: 'RESOLVED', note: 'Original repair completed', createdAt: now }, { id: 2, newStatus: 'REOPENED', note: body.reason, createdAt: now }];
        return ok(issue);
      }
    }
    if (p.startsWith('/api/media/') && state.extended) return { status: 200, body: imageFile.buffer, contentType: 'image/png' };
    if (p.startsWith('/api/work-orders/')) {
      const parts = p.split('/'), work = state.work.find(w => w.id === Number(parts[3]));
      if (!work) return problem(404, 'Work order was not found');
      if (parts.length === 4) return ok(work);
      const issue = state.issues.find(i => i.id === work.issueId);
      if (parts[4] === 'status') { work.status = body.status; issue.status = body.status; return ok(work); }
      if (parts[4] === 'resolution') { work.status = 'RESOLVED'; issue.status = 'RESOLVED'; issue.resolution = { id: 1, ...body, resolvedAt: body.resolvedAt || now }; return { status: 201, json: issue.resolution }; }
    }
    if (p === '/api/notifications' && state.extended) return ok(pageOf(state.alerts, url.searchParams));
    if (p === '/api/notifications/unread-count' && state.extended) return ok({ unreadCount: state.alerts.filter(a => !a.readAt).length });
    if (/^\/api\/notifications\/\d+\/read$/.test(p) && state.extended) {
      if (state.markReadFailure) return problem(503, 'Notification could not be marked as read');
      state.alerts[0].readAt = now; return ok(state.alerts[0]);
    }
    if (p === '/api/notifications/read-all' && state.extended) {
      state.alerts.forEach(a => { a.readAt ||= now; });
      return ok({ updated: state.alerts.length });
    }
    if (p === '/api/reports/service-performance') return ok({ totalIssues: 12, resolvedIssues: 3, resolutionRate: 25, averageResponseHours: 4, averageClosureHours: 12 });
    if (p === '/api/reports/analytics' && state.extended) return ok({ totalIssues: 12, resolvedIssues: 3, resolutionRate: 25, medianResponseHours: 2, averageClosureHours: 12, byCategory: [{ category: 'PIPE_LEAK', count: 7 }, { category: 'TAP_LEAK', count: 5 }], trend: [{ date: '2026-12-17', medianResponseHours: 3, averageClosureHours: 11 }, { date: '2026-12-18', medianResponseHours: 2, averageClosureHours: 12 }], locations: [{ address: 'Central Park', latitude: 17.38, longitude: 78.48, count: 3 }], definitions: { response: 'Submission to first assignment; canonical verified issues only.', closure: 'Resolved verified canonical issues divided by verified canonical issues.', eligibility: 'Category and date filters apply to verified canonical issues.' } });
    if (p === '/api/reports/issues/export' && state.extended) return { status: 200, body: 'id,status\n1,OPEN\n', contentType: 'text/csv' };
    return problem(404, `No contract handler for ${method} ${p}`);
  }
  return { state, respond };
}

export const test = base.extend({
  backend: async ({}, use) => { const backend = createBackend(); await use(backend); },
  page: async ({ page, backend }, use) => {
    await page.route('http://aquasentinel.test/**', async route => {
      const url = new URL(route.request().url());
      if (url.pathname.startsWith('/api/') || url.pathname === '/v3/api-docs') {
        await route.fulfill(await backend.respond(route.request()));
      } else {
        const root = path.resolve('dist');
        const pathname = path.extname(url.pathname) ? url.pathname : '/index.html';
        const file = path.resolve(root, `.${pathname}`);
        if (!file.startsWith(root + path.sep)) return route.abort();
        const contentType = file.endsWith('.js') ? 'application/javascript' : file.endsWith('.css') ? 'text/css' : file.endsWith('.png') ? 'image/png' : 'text/html';
        try { await route.fulfill({ body: await readFile(file), contentType }); } catch { await route.fulfill({ status: 404 }); }
      }
    });
    await use(page);
  },
});
export { expect };
export async function login(page, role = 'reporter') {
  await page.goto('/login');
  await page.getByLabel('Email address').fill(`${role}@demo.aquasentinel.local`);
  await page.getByLabel('Password', { exact: true }).fill('AquaDemo123!');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Sign out' })).toBeVisible();
}
