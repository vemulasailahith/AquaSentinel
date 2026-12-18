import { api } from './api';

export const categories = ['PIPE_LEAK', 'TAP_LEAK', 'TANK_OVERFLOW', 'OTHER'];
export const priorities = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'];
export const statuses = ['OPEN', 'ASSIGNED', 'ACCEPTED', 'INSPECTING', 'IN_PROGRESS', 'RESOLVED', 'DUPLICATE', 'REOPENED'];
export const homeFor = role => `/${role.toLowerCase()}/overview`;
export const ref = (id, prefix = 'AQ') => `${prefix}-${String(id).padStart(4, '0')}`;
export const missingFeature = name => `${name} is not available from the connected service yet. Your changes have not been submitted.`;

// Extended contracts are documented in FRONTEND_CONTRACT.md. Discover support
// from OpenAPI, not from a fabricated success or a silently ignored request field.
export async function discover() {
  try {
    const { data } = await api.get('/v3/api-docs', { baseURL: '' });
    const paths = data.paths || {};
    const has = (path, verb = 'get') => Boolean(paths[path]?.[verb]);
    const fields = name => data.components?.schemas?.[name]?.properties || {};
    const search = paths['/api/issues']?.get?.parameters?.map(p => p.name) || [];
    return {
      media: has('/api/issues/{id}/media', 'post') && has('/api/issues/{id}/media') && has('/api/media/{id}/content'),
      reopen: has('/api/issues/{id}/reopen', 'post'),
      review: has('/api/issues/{id}/review', 'patch'),
      alerts: has('/api/notifications'),
      unreadCount: has('/api/notifications/unread-count'),
      markRead: has('/api/notifications/{id}/read', 'patch'),
      markAllRead: has('/api/notifications/read-all', 'patch'),
      analytics: has('/api/reports/analytics'),
      export: has('/api/reports/issues/export'),
      severity: Boolean(fields('CreateIssueRequest').estimatedSeverity),
      reportFilters: ['category', 'from', 'to'].every(name => search.includes(name)),
      // Street tiles must be public local adapter URLs; bearer tokens must
      // never be placed in Leaflet image URLs or query strings.
      mapTiles: has('/api/maps/tiles/{z}/{x}/{y}') && !paths['/api/maps/tiles/{z}/{x}/{y}'].get.security?.length,
    };
  } catch { return {}; }
}

export async function allPages(path, params = {}, signal) {
  const records = [];
  for (let page = 0; ; page++) {
    const { data } = await api.get(path, { params: { ...params, page, size: 100 }, signal });
    if (!Array.isArray(data.content)) throw new Error('The service returned an invalid list.');
    records.push(...data.content);
    if (data.last || page + 1 >= data.totalPages) return records;
    if (page > 1000) throw new Error('The list is too large to load. Narrow your filters.');
  }
}

export function validateImage(file) {
  if (!file) return;
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) throw new Error('Choose a JPEG, PNG, or WebP image.');
  if (file.size === 0 || file.size > 5 * 1024 * 1024) throw new Error('Images must be nonempty and no larger than 5 MB.');
}
export async function uploadMedia(id, file, purpose = 'REPORT') {
  validateImage(file);
  const body = new FormData(); body.append('file', file); body.append('purpose', purpose);
  return (await api.post(`/issues/${id}/media`, body)).data;
}
export function safeUrl(value) {
  try {
    const url = new URL(value, window.location.origin);
    return ['http:', 'https:'].includes(url.protocol) && !url.username && !url.password ? url.href : null;
  } catch { return null; }
}
export function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob), link = document.createElement('a');
  link.href = url; link.download = filename; link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export const validCoordinates = (lat, lng) => lat !== '' && lng !== '' && lat != null && lng != null && Number.isFinite(Number(lat)) && Number.isFinite(Number(lng)) && Number(lat) >= -90 && Number(lat) <= 90 && Number(lng) >= -180 && Number(lng) <= 180;
