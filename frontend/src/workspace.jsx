import React, { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate, useOutletContext, useSearchParams } from 'react-router-dom';
import { Activity, Bell, ClipboardList, Droplets, LayoutDashboard, LogOut, MapPin, Plus, ShieldCheck, Wrench } from 'lucide-react';
import { api, date, label } from './api';
import { useAuth } from './auth';
import { Badge, Brand, Empty, Field, Notice, Pager, Resource, useResource } from './components';
import { allPages, categories, discover, missingFeature, ref, statuses } from './services';
import { GeoMap } from './maps';

const ROLE_SHELL = {
  REPORTER: {
    tag: 'REPORTER PORTAL',
    noteTitle: <>A community effort.<br/>A shared future.</>,
    noteCopy: 'Every report helps your local team stop water loss faster.',
    subtitle: 'Track your submitted reports and follow repairs to completion.',
  },
  COORDINATOR: {
    tag: 'COORDINATOR COMMAND',
    noteTitle: <>Triage with clarity.<br/>Coordinate repairs.</>,
    noteCopy: 'Prioritize urgent leaks, prevent duplicate work, and guide field teams.',
    subtitle: 'Oversee community reports, technician assignments, and service insights.',
  },
  TECHNICIAN: {
    tag: 'FIELD TECHNICIAN OPS',
    noteTitle: <>On-site precision.<br/>Lasting repairs.</>,
    noteCopy: 'Keep work orders updated from inspection through verified completion.',
    subtitle: 'Manage your assigned work orders and submit completion evidence.',
  },
};

export function Shell() {
  const { user, logout } = useAuth(), navigate = useNavigate(), location = useLocation();
  const [caps, setCaps] = useState({}), [toast, setToast] = useState(''), [apiAlert, setApiAlert] = useState(''), [unreadCount, setUnreadCount] = useState(0);
  const root = `/${user.role.toLowerCase()}`;
  const shellMeta = ROLE_SHELL[user.role] || ROLE_SHELL.REPORTER;

  useEffect(() => { let active = true; discover().then(value => { if (active) setCaps(value); }); return () => { active = false; }; }, []);
  useEffect(() => { document.getElementById('main-content')?.focus(); }, [location.pathname]);
  useEffect(() => { if (toast) { const timeout = setTimeout(() => setToast(''), 7000); return () => clearTimeout(timeout); } }, [toast]);
  useEffect(() => {
    const onApiError = event => { if (event.detail) setApiAlert(event.detail); };
    window.addEventListener('api-error', onApiError);
    return () => window.removeEventListener('api-error', onApiError);
  }, []);
  useEffect(() => {
    if (!caps.unreadCount) return;
    let active = true;
    const loadUnread = () => {
      api.get('/notifications/unread-count')
        .then(({ data }) => { if (active) setUnreadCount(data?.unreadCount || 0); })
        .catch(() => {});
    };
    loadUnread();
    window.addEventListener('notifications-updated', loadUnread);
    return () => { active = false; window.removeEventListener('notifications-updated', loadUnread); };
  }, [caps.unreadCount, location.pathname]);

  const links = [
    ['overview', 'Overview', LayoutDashboard],
    ['reports', user.role === 'TECHNICIAN' ? 'My work orders' : user.role === 'COORDINATOR' ? 'All reports' : 'My reports', user.role === 'TECHNICIAN' ? Wrench : ClipboardList],
    ['map', 'Report map', MapPin],
    ['alerts', 'Notifications', Bell],
    ...(user.role === 'COORDINATOR' ? [['analytics', 'Service insights', Activity]] : []),
  ];

  return (
    <div className={`app-shell role-${user.role.toLowerCase()}`}>
      <a className="skip-link" href="#main-content">Skip to content</a>
      <aside className="sidebar">
        <Brand/>
        <div className="workspace-tag"><i/>{shellMeta.tag}</div>
        <nav aria-label="Main navigation">
          <span className="nav-label">WORKSPACE</span>
          {links.map(([path, title, Icon]) => (
            <NavLink key={path} to={`${root}/${path}`}>
              <Icon size={19}/>
              {title}
              {path === 'alerts' && unreadCount > 0 && <span className="nav-badge" aria-hidden="true">{unreadCount}</span>}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="impact-note">
            <Droplets size={28}/>
            <strong>{shellMeta.noteTitle}</strong>
            <p>{shellMeta.noteCopy}</p>
          </div>
          <div className="sidebar-user">
            <span className="avatar">{user.name?.split(' ').map(p => p[0]).slice(0, 2).join('')}</span>
            <div><strong>{user.name}</strong><small>{label(user.role)}</small></div>
            <button className="icon-button" aria-label="Sign out" onClick={() => { logout(); navigate('/login'); }}><LogOut size={19}/></button>
          </div>
        </div>
      </aside>
      <div className="main-shell">
        <header className="topbar">
          <span>Workspace <span aria-hidden="true"> / </span> <strong>{label(location.pathname.split('/')[2])}</strong></span>
          <span>{label(user.role)}</span>
        </header>
        <main id="main-content" tabIndex={-1} className="workspace-main">
          <div className="page-heading">
            <div>
              <span className="eyebrow">WATER CARE, CONNECTED</span>
              <h1>{location.pathname.endsWith('overview') ? `Hello, ${user.name.split(' ')[0]}.` : location.pathname.includes('/issues/') ? 'Report details' : location.pathname.includes('/work-orders/') ? 'Your repair workspace' : label(location.pathname.split('/')[2])}</h1>
              <p className="muted">{shellMeta.subtitle}</p>
            </div>
            {user.role === 'REPORTER' && !location.pathname.endsWith('new') && <Link className="button primary" to={`${root}/reports/new`}><Plus size={17}/>Report an issue</Link>}
          </div>
          <Notice success>{toast}</Notice>
          <Notice>{apiAlert}</Notice>
          <Outlet context={{ user, caps, notify: setToast, clearAlert: () => setApiAlert('') }}/>
          <footer className="bottom-note"><ShieldCheck size={16}/> Connected care. Lasting change.<span>AquaSentinel · Every drop matters</span></footer>
        </main>
      </div>
    </div>
  );
}

export function Queue({ compact = false, mapOnly = false }) {
  const { user, caps } = useOutletContext(), navigate = useNavigate(), [params, setParams] = useSearchParams();
  const page = Math.max(0, Number(params.get('page')) || 0), technician = user.role === 'TECHNICIAN', coordinator = user.role === 'COORDINATOR';
  const filters = Object.fromEntries(['status', 'area', 'category', 'from', 'to', 'search'].map(key => [key, params.get(key) || (key === 'search' ? params.get('query') || '' : '')]));
  const [searchInput, setSearchInput] = useState(filters.search);
  const [downloadError, setDownloadError] = useState('');

  useEffect(() => { setSearchInput(filters.search); }, [filters.search]);

  useEffect(() => {
    if (compact) return;
    if (searchInput === filters.search) return;
    const timer = setTimeout(() => {
      const next = new URLSearchParams(params);
      if (searchInput.trim()) next.set('search', searchInput.trim());
      else next.delete('search');
      next.delete('query');
      next.delete('page');
      setParams(next);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput, compact]);

  const state = useResource(async signal => {
    const path = technician ? '/work-orders/mine' : coordinator ? '/issues' : '/issues/mine';
    const size = compact ? 5 : 10;

    if (!mapOnly && (coordinator || caps.reportFilters)) {
      const search = { page, size };
      if (filters.status) search.status = filters.status;
      if (filters.area) search.area = filters.area;
      if (caps.reportFilters) {
        if (filters.category) search.category = filters.category;
        if (filters.from) search.from = filters.from;
        if (filters.to) search.to = filters.to;
        if (filters.search) search.search = filters.search;
      }
      const { data } = await api.get(path, { params: search, signal });
      if (technician && Array.isArray(data.content)) {
        const enriched = await Promise.all(
          data.content.map(async work => ({
            ...work,
            issue: (await api.get(`/issues/${work.issueId}`, { signal })).data,
          }))
        );
        return { ...data, content: enriched };
      }
      return data;
    }

    const all = await allPages(path, {}, signal);
    const records = technician ? await Promise.all(all.map(async work => ({ ...work, issue: (await api.get(`/issues/${work.issueId}`, { signal })).data }))) : all;
    const filtered = records.filter(item => {
      const issue = item.issue || item, when = issue.createdAt || issue.observedAt;
      return (!filters.status || item.status === filters.status)
        && (!filters.category || issue.category === filters.category)
        && (!filters.area || issue.address?.toLowerCase().includes(filters.area.toLowerCase()))
        && (!filters.search || `${ref(item.id)} ${issue.description} ${issue.address} ${issue.category}`.toLowerCase().includes(filters.search.toLowerCase()))
        && (!filters.from || when?.slice(0, 10) >= filters.from)
        && (!filters.to || when?.slice(0, 10) <= filters.to);
    });
    return { content: mapOnly ? filtered : filtered.slice(page * size, (page + 1) * size), totalElements: filtered.length, totalPages: Math.ceil(filtered.length / size), last: (page + 1) * size >= filtered.length };
  }, [page, params.toString(), compact, mapOnly, caps.reportFilters]);

  const open = item => navigate(technician ? `/technician/work-orders/${item.id}` : `/${user.role.toLowerCase()}/issues/${item.id}`);

  return (
    <section className="panel">
      <div className="queue-header">
        <h2>{mapOnly ? 'Report locations' : 'Reports & work'}</h2>
        {coordinator && !mapOnly && (
          <button className="button secondary" disabled={!caps.export} onClick={async () => {
            setDownloadError('');
            try {
              const { downloadBlob } = await import('./services');
              const exportParams = Object.fromEntries(Object.entries(filters).filter(([, v]) => v));
              const response = await api.get('/reports/issues/export', { params: exportParams, responseType: 'blob' });
              downloadBlob(response.data, `aquasentinel-reports-${new Date().toISOString().slice(0, 10)}.csv`);
            } catch {
              setDownloadError('The report export could not be downloaded. Please retry.');
            }
          }}>Export filtered report</button>
        )}
      </div>
      <Notice>{downloadError}</Notice>
      {coordinator && !caps.export && !mapOnly && <p className="support-note">Filtered report export is unavailable from the connected service.</p>}
      {!compact && (
        <form key={params.toString()} className="filter-grid" onSubmit={e => {
          e.preventDefault();
          const values = Object.fromEntries(new FormData(e.currentTarget));
          if (values.from && values.to && values.from > values.to) {
            setDownloadError('Start date must be before the end date.');
            return;
          }
          setDownloadError('');
          setParams(Object.fromEntries(Object.entries(values).filter(([, value]) => value)));
        }}>
          <Field title="Search reports" name="search" value={searchInput} onChange={e => setSearchInput(e.target.value)} placeholder="Keyword, address, or ID"/>
          <Field title="Search address" name="area" defaultValue={filters.area}/>
          <Field title="Filter status">
            <select className="form-select" name="status" defaultValue={filters.status}>
              <option value="">All statuses</option>
              {statuses.map(s => <option key={s}>{s}</option>)}
            </select>
          </Field>
          <Field title="Category" hint={coordinator && !caps.reportFilters ? 'Category filtering awaits service support.' : undefined}>
            <select className="form-select" name="category" defaultValue={filters.category} disabled={coordinator && !caps.reportFilters}>
              <option value="">All categories</option>
              {categories.map(c => <option key={c}>{c}</option>)}
            </select>
          </Field>
          <Field title="From date" name="from" type="date" defaultValue={filters.from} disabled={coordinator && !caps.reportFilters}/>
          <Field title="To date" name="to" type="date" defaultValue={filters.to} disabled={coordinator && !caps.reportFilters}/>
          <div className="filter-buttons">
            <button className="button primary" type="submit">Apply filters</button>
            <button type="button" className="button secondary" onClick={() => { setSearchInput(''); setParams({}); }}>Clear filters</button>
          </div>
        </form>
      )}
      <Resource state={state}>
        {data => (
          <>
            {mapOnly && (
              <>
                <GeoMap points={data.content.map(item => ({ ...(item.issue || item), workId: technician ? item.id : null }))} tiles={caps.mapTiles} onOpen={issueId => {
                  const item = data.content.find(item => (item.issue || item).id === issueId);
                  if (item) open(item);
                }}/>
                <p className="support-note">{data.content.filter(item => (item.issue || item).latitude == null || (item.issue || item).longitude == null).length} address-only report(s) have no map pin. All records remain available below.</p>
              </>
            )}
            {data.content.length ? (
              <div className="table-scroll">
                <table className="table">
                  <caption className="visually-hidden">{technician ? 'Your assigned work orders' : 'Water issue reports'}</caption>
                  <thead>
                    <tr>
                      <th scope="col">Reference</th>
                      <th scope="col">Issue & location</th>
                      <th scope="col">Status</th>
                      <th scope="col">{technician ? 'Target date' : 'Priority'}</th>
                      <th scope="col">Observed</th>
                      <th scope="col">Reported</th>
                      <th scope="col">Details</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.content.map(item => {
                      const issue = item.issue || item;
                      return (
                        <tr key={item.id}>
                          <td>{ref(item.id, technician ? 'WO' : 'AQ')}</td>
                          <td><strong>{label(issue.category)}</strong><span className="table-location">{issue.address || `${issue.latitude}, ${issue.longitude}`}</span></td>
                          <td><Badge status={item.status}/></td>
                          <td>{technician ? date(item.dueAt) : label(issue.priority)}</td>
                          <td>{date(issue.observedAt)}</td>
                          <td>{date(item.createdAt || issue.createdAt)}</td>
                          <td><button className="row-open" aria-label={`Open ${technician ? 'work order' : 'report'} ${item.id}`} onClick={() => open(item)}>Open →</button></td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <Empty title="No matching reports">Try another filter, or create a report if you have spotted water loss.</Empty>
            )}
            {!mapOnly && (
              <Pager data={data} page={page} setPage={value => { const next = new URLSearchParams(params); next.set('page', value); setParams(next); }}/>
            )}
          </>
        )}
      </Resource>
    </section>
  );
}

export function Alerts() {
  const { caps, user } = useOutletContext();
  const state = useResource(async signal => caps.alerts ? (await api.get('/notifications', { params: { page: 0, size: 100 }, signal })).data : null, [caps.alerts]);

  return (
    <section className="panel page-form">
      <div className="alerts-header">
        <div>
          <h2>Your notifications</h2>
          <p className="muted">Status changes and high-priority response alerts delivered to your account.</p>
        </div>
        {caps.alerts && caps.markAllRead && state.data && (state.data.content || state.data).some(n => !n.readAt) && (
          <button className="button secondary" onClick={async () => {
            try {
              await api.patch('/notifications/read-all');
              window.dispatchEvent(new Event('notifications-updated'));
              state.reload();
            } catch {
              state.reload();
            }
          }}>Mark all as read</button>
        )}
      </div>
      {!caps.alerts ? (
        <Notice warning>{missingFeature('Status notifications')} Your report timeline remains available from Reports.</Notice>
      ) : (
        <Resource state={state}>
          {data => {
            const notifications = data?.content || data || [];
            return notifications.length ? (
              <ul className="notification-list">
                {notifications.map(item => (
                  <li key={item.id} className={item.readAt ? '' : 'unread'}>
                    <div>
                      <strong>{item.title}</strong>
                      <p>{item.message}</p>
                      <small>{date(item.createdAt)}</small>
                      {item.issueId && <Link to={`/${user.role.toLowerCase()}/issues/${item.issueId}`}>Open report</Link>}
                    </div>
                    {!item.readAt && caps.markRead && (
                      <button className="button secondary" onClick={async () => {
                        try {
                          await api.patch(`/notifications/${item.id}/read`);
                          window.dispatchEvent(new Event('notifications-updated'));
                          state.reload();
                        } catch {
                          state.reload();
                        }
                      }}>Mark as read</button>
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <Empty title="You’re all caught up">New notifications will appear here.</Empty>
            );
          }}
        </Resource>
      )}
    </section>
  );
}
