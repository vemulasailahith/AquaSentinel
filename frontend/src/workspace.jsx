import React, { useEffect, useMemo, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate, useOutletContext, useSearchParams } from 'react-router-dom';
import { Activity, Bell, ClipboardList, Droplets, LayoutDashboard, LogOut, MapPin, Plus, RefreshCw, ShieldCheck, Wrench } from 'lucide-react';
import { api, date, label } from './api';
import { useAuth } from './auth';
import { Badge, Brand, Empty, Field, Form, Notice, Pager, Resource, useResource } from './components';
import { allPages, categories, discover, homeFor, missingFeature, ref, statuses } from './services';
import { GeoMap } from './maps';

export function Shell() {
  const { user, logout } = useAuth(), navigate = useNavigate(), location = useLocation();
  const [caps, setCaps] = useState({}), [toast, setToast] = useState('');
  const root = `/${user.role.toLowerCase()}`;
  useEffect(() => { let active = true; discover().then(value => { if (active) setCaps(value); }); return () => { active = false; }; }, []);
  useEffect(() => { document.getElementById('main-content')?.focus(); }, [location.pathname]);
  useEffect(() => { if (toast) { const timeout = setTimeout(() => setToast(''), 7000); return () => clearTimeout(timeout); } }, [toast]);
  const links = [['overview', 'Overview', LayoutDashboard], ['reports', user.role === 'TECHNICIAN' ? 'My work orders' : user.role === 'COORDINATOR' ? 'All reports' : 'My reports', user.role === 'TECHNICIAN' ? Wrench : ClipboardList], ['map', 'Report map', MapPin], ['alerts', 'Notifications', Bell], ...(user.role === 'COORDINATOR' ? [['analytics', 'Service insights', Activity]] : [])];
  return <div className="app-shell"><a className="skip-link" href="#main-content">Skip to content</a><aside className="sidebar"><Brand/><div className="workspace-tag"><i/>COMMUNITY WORKSPACE</div><nav aria-label="Main navigation"><span className="nav-label">WORKSPACE</span>{links.map(([path, title, Icon]) => <NavLink key={path} to={`${root}/${path}`}><Icon size={19}/>{title}</NavLink>)}</nav><div className="sidebar-bottom"><div className="impact-note"><Droplets size={28}/><strong>A community effort.<br/>A shared future.</strong><p>Every report helps your team respond to water loss.</p></div><div className="sidebar-user"><span className="avatar">{user.name?.split(' ').map(p => p[0]).slice(0, 2).join('')}</span><div><strong>{user.name}</strong><small>{label(user.role)}</small></div><button className="icon-button" aria-label="Sign out" onClick={() => { logout(); navigate('/login'); }}><LogOut size={19}/></button></div></div></aside><div className="main-shell"><header className="topbar"><span>Workspace <span aria-hidden="true"> / </span> <strong>{label(location.pathname.split('/')[2])}</strong></span><span>{label(user.role)}</span></header><main id="main-content" tabIndex={-1} className="workspace-main"><div className="page-heading"><div><span className="eyebrow">WATER CARE, CONNECTED</span><h1>{location.pathname.endsWith('overview') ? `Hello, ${user.name.split(' ')[0]}.` : location.pathname.includes('/issues/') ? 'Report details' : location.pathname.includes('/work-orders/') ? 'Your repair workspace' : label(location.pathname.split('/')[2])}</h1><p className="muted">A clear view of your community’s water care.</p></div>{user.role === 'REPORTER' && !location.pathname.endsWith('new') && <Link className="button primary" to={`${root}/reports/new`}><Plus size={17}/>Report an issue</Link>}</div><Notice success>{toast}</Notice><Outlet context={{ user, caps, notify: setToast }}/><footer className="bottom-note"><ShieldCheck size={16}/> Connected care. Lasting change.<span>AquaSentinel · Every drop matters</span></footer></main></div></div>;
}

export function Overview() {
  const { user } = useOutletContext(), root = `/${user.role.toLowerCase()}`;
  const state = useResource(async signal => (await api.get('/dashboard', { signal })).data, []);
  return <><section className="welcome-banner"><div><span className="eyebrow">CONNECTED BY A COMMON CAUSE</span><h2>{user.role === 'REPORTER' ? 'A little action. A lasting impact.' : user.role === 'COORDINATOR' ? 'Good coordination. Better water care.' : 'Your next fix makes a difference.'}</h2><p>{user.role === 'REPORTER' ? 'Report a water issue and follow every step toward its repair.' : 'Keep your community’s reports and repairs moving.'}</p><Link to={`${root}/reports`}>Open your {user.role === 'TECHNICIAN' ? 'work queue' : 'reports'} →</Link></div><Droplets className="banner-drop" size={100} strokeWidth={1}/></section><Resource state={state}>{data => <section className="stats-grid" aria-label="Dashboard summary">{[['Total records', data.total], ['Active', data.active], ['Resolved', data.resolved], ['Overdue repairs', data.overdue]].map(([title, value]) => <article className="stat-card" key={title}><span>{title}</span><strong>{value}</strong><small>Recorded platform activity</small></article>)}</section>}</Resource><div className="section-heading"><h2>{user.role === 'TECHNICIAN' ? 'Your repair queue' : 'Recent reports'}</h2><button className="button secondary" aria-label="Refresh dashboard" onClick={state.reload}><RefreshCw size={15}/>Refresh totals</button></div><Queue compact/></>;
}

export function Queue({ compact = false, mapOnly = false }) {
  const { user, caps } = useOutletContext(), navigate = useNavigate(), [params, setParams] = useSearchParams();
  const page = Math.max(0, Number(params.get('page')) || 0), technician = user.role === 'TECHNICIAN', coordinator = user.role === 'COORDINATOR';
  const filters = Object.fromEntries(['status', 'area', 'category', 'from', 'to', 'query'].map(key => [key, params.get(key) || '']));
  const [downloadError, setDownloadError] = useState('');
  const state = useResource(async signal => {
    const path = technician ? '/work-orders/mine' : coordinator ? '/issues' : '/issues/mine';
    if (coordinator && !mapOnly) {
      const search = { page, size: compact ? 5 : 10, status: filters.status, area: filters.area };
      if (caps.reportFilters) Object.assign(search, { category: filters.category, from: filters.from, to: filters.to });
      const { data } = await api.get(path, { params: search, signal });
      return data;
    }
    const all = await allPages(path, {}, signal);
    const records = technician ? await Promise.all(all.map(async work => ({ ...work, issue: (await api.get(`/issues/${work.issueId}`, { signal })).data }))) : all;
    const filtered = records.filter(item => {
      const issue = item.issue || item, when = issue.createdAt || issue.observedAt;
      return (!filters.status || item.status === filters.status) && (!filters.category || issue.category === filters.category) && (!filters.area || issue.address?.toLowerCase().includes(filters.area.toLowerCase())) && (!filters.query || `${ref(item.id)} ${issue.description} ${issue.address}`.toLowerCase().includes(filters.query.toLowerCase())) && (!filters.from || when?.slice(0, 10) >= filters.from) && (!filters.to || when?.slice(0, 10) <= filters.to);
    });
    const size = compact ? 5 : 10;
    return { content: mapOnly ? filtered : filtered.slice(page * size, (page + 1) * size), totalElements: filtered.length, totalPages: Math.ceil(filtered.length / size), last: (page + 1) * size >= filtered.length };
  }, [page, params.toString(), compact, mapOnly, caps.reportFilters]);
  const open = item => navigate(technician ? `/technician/work-orders/${item.id}` : `/${user.role.toLowerCase()}/issues/${item.id}`);
  return <section className="panel"><div className="queue-header"><h2>{mapOnly ? 'Report locations' : 'Reports & work'}</h2>{coordinator && !mapOnly && <button className="button secondary" disabled={!caps.export} onClick={async () => {
    setDownloadError('');
    try { const { downloadBlob } = await import('./services'); const response = await api.get('/reports/issues/export', { params: filters, responseType: 'blob' }); downloadBlob(response.data, `aquasentinel-reports-${new Date().toISOString().slice(0, 10)}.csv`); }
    catch { setDownloadError('The report export could not be downloaded. Please retry.'); }
  }}>Export filtered report</button>}</div><Notice>{downloadError}</Notice>{coordinator && !caps.export && !mapOnly && <p className="support-note">Filtered report export is unavailable from the connected service.</p>}
    {!compact && <form key={params.toString()} className="filter-grid" onSubmit={e => {
      e.preventDefault(); const values = Object.fromEntries(new FormData(e.currentTarget));
      if (values.from && values.to && values.from > values.to) { setDownloadError('Start date must be before the end date.'); return; }
      setDownloadError(''); setParams(Object.fromEntries(Object.entries(values).filter(([, value]) => value)));
    }}><Field title="Search address" name="area" defaultValue={filters.area}/><Field title="Filter status"><select className="form-select" name="status" defaultValue={filters.status}><option value="">All statuses</option>{statuses.map(s => <option key={s}>{s}</option>)}</select></Field><Field title="Category" hint={coordinator && !caps.reportFilters ? 'Category filtering awaits service support.' : undefined}><select className="form-select" name="category" defaultValue={filters.category} disabled={coordinator && !caps.reportFilters}><option value="">All categories</option>{categories.map(c => <option key={c}>{c}</option>)}</select></Field><Field title="From date" name="from" type="date" defaultValue={filters.from} disabled={coordinator && !caps.reportFilters}/><Field title="To date" name="to" type="date" defaultValue={filters.to} disabled={coordinator && !caps.reportFilters}/><div className="filter-buttons"><button className="button primary" type="submit">Apply filters</button><button type="button" className="button secondary" onClick={() => setParams({})}>Clear filters</button></div></form>}
    <Resource state={state}>{data => <>{mapOnly && <><GeoMap points={data.content.map(item => ({ ...(item.issue || item), workId: technician ? item.id : null }))} tiles={caps.mapTiles} onOpen={issueId => {
      const item = data.content.find(item => (item.issue || item).id === issueId); if (item) open(item);
    }}/><p className="support-note">{data.content.filter(item => (item.issue || item).latitude == null || (item.issue || item).longitude == null).length} address-only report(s) have no map pin. All records remain available below.</p></>}{data.content.length ? <div className="table-scroll"><table className="table"><caption className="visually-hidden">{technician ? 'Your assigned work orders' : 'Water issue reports'}</caption><thead><tr><th scope="col">Reference</th><th scope="col">Issue & location</th><th scope="col">Status</th><th scope="col">{technician ? 'Target date' : 'Priority'}</th><th scope="col">Observed</th><th scope="col">Details</th></tr></thead><tbody>{data.content.map(item => { const issue = item.issue || item; return <tr key={item.id}><td>{ref(item.id, technician ? 'WO' : 'AQ')}</td><td><strong>{label(issue.category)}</strong><span className="table-location">{issue.address || `${issue.latitude}, ${issue.longitude}`}</span></td><td><Badge status={item.status}/></td><td>{technician ? date(item.dueAt) : label(issue.priority)}</td><td>{date(issue.observedAt)}</td><td><button className="row-open" aria-label={`Open ${technician ? 'work order' : 'report'} ${item.id}`} onClick={() => open(item)}>Open →</button></td></tr>; })}</tbody></table></div> : <Empty title="No matching reports">Try another filter, or create a report if you have spotted water loss.</Empty>}{!mapOnly && <Pager data={data} page={page} setPage={value => { const next = new URLSearchParams(params); next.set('page', value); setParams(next); }}/>}</>}</Resource></section>;
}

export function Alerts() {
  const { caps, user } = useOutletContext();
  const state = useResource(async signal => caps.alerts ? (await api.get('/notifications', { params: { page: 0, size: 100 }, signal })).data : null, [caps.alerts]);
  return <section className="panel page-form"><h2>Your notifications</h2><p className="muted">Status changes and high-priority response alerts delivered to your account.</p>{!caps.alerts ? <Notice warning>{missingFeature('Status notifications')} Your report timeline remains available from Reports.</Notice> : <Resource state={state}>{data => { const notifications = data?.content || data || []; return notifications.length ? <ul className="notification-list">{notifications.map(item => <li key={item.id} className={item.readAt ? '' : 'unread'}><div><strong>{item.title}</strong><p>{item.message}</p><small>{date(item.createdAt)}</small>{item.issueId && <Link to={`/${user.role.toLowerCase()}/issues/${item.issueId}`}>Open report</Link>}</div>{!item.readAt && caps.markRead && <button className="button secondary" onClick={async () => { try { await api.patch(`/notifications/${item.id}/read`); state.reload(); } catch { state.reload(); } }}>Mark as read</button>}</li>)}</ul> : <Empty title="You’re all caught up">New notifications will appear here.</Empty>; }}</Resource>}</section>;
}
