import React, { useCallback, useEffect, useId, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Activity, ArrowDownLeft, ArrowRight, Check, CheckCircle2, ChevronLeft, ChevronRight, ClipboardList, Clock3, Droplets, FileText, LayoutDashboard, LogOut, MapPin, Plus, RefreshCw, ShieldCheck, Wrench, X } from 'lucide-react';
import { api, date, errorMessage, label, localNow, sessionKey } from './api';
import './styles.css';

const roles = { REPORTER: 'Community reporter', COORDINATOR: 'Service coordinator', TECHNICIAN: 'Field technician' };
const roleCopy = {
  REPORTER: ['A little action. A lasting impact.', 'Report a water issue and follow the progress, from first drop to final fix.'],
  COORDINATOR: ['Good coordination. Better water care.', 'Turn incoming reports into timely repairs. Keep your community moving.'],
  TECHNICIAN: ['Your next fix makes a difference.', 'Everything you need to keep repairs moving and water where it belongs.'],
};

function Brand({ light = false }) { return <div className={`brand ${light ? 'light' : ''}`}><span className="brand-icon"><Droplets size={24}/></span><span>Aqua<span className="brand-thin">Sentinel</span><small>EVERY DROP MATTERS</small></span></div>; }
function Badge({ status }) { return <span className={`badge status-${status?.toLowerCase()}`}><i/>{label(status)}</span>; }
function Field({ name, title, children, ...props }) {
  const id = useId();
  return <div className="field"><label htmlFor={id}>{title}</label>{children ? React.cloneElement(children, { id }) : <input id={id} name={name} {...props}/>}</div>;
}
function Alert({ children, success }) { return children && <div className={`alert ${success ? 'success' : ''}`} role={success ? 'status' : 'alert'}>{children}</div>; }
function Submit({ busy, children, ...props }) { return <button className="button primary" type="submit" disabled={busy} {...props}>{busy ? 'Saving…' : children}<ArrowRight size={16}/></button>; }
function Form({ onSave, children, submit = 'Save changes', onSuccess }) {
  const [busy, setBusy] = useState(false), [error, setError] = useState('');
  return <form onSubmit={async event => {
    event.preventDefault(); setBusy(true); setError('');
    try { await onSave(Object.fromEntries(new FormData(event.currentTarget))); onSuccess?.(); }
    catch (err) { setError(errorMessage(err)); } finally { setBusy(false); }
  }}><Alert>{error}</Alert><fieldset disabled={busy}>{children}<Submit busy={busy}>{submit}</Submit></fieldset></form>;
}

function Auth({ onLogin, notice }) {
  const [mode, setMode] = useState('login'), [email, setEmail] = useState(''), [message, setMessage] = useState('');
  const changeMode = next => { setMode(next); setMessage(''); };
  return <main className="auth-page"><section className="auth-story"><Brand light/><div className="auth-story-copy"><span className="eyebrow">SMALL ACTIONS. SHARED RESOURCES.</span><h1>Better water care<br/>starts with <em>us.</em></h1><p>Spot a leak. Start a repair. See the difference.<br/>One connected community, protecting every drop.</p><div className="water-art" aria-hidden="true"><div/><div/><div/><Droplets size={82} strokeWidth={1}/></div></div><div className="auth-foot"><ShieldCheck size={18}/>Built for your community. Designed for impact.</div></section><section className="auth-panel"><div className="auth-mobile-brand"><Brand/></div><div className="auth-card"><span className="eyebrow">WELCOME TO AQUASENTINEL</span><h2>{mode === 'login' ? 'Make every drop count.' : mode === 'register' ? 'Join your water community.' : 'Check your inbox.'}</h2><p className="muted">{mode === 'login' ? 'Sign in to report, coordinate, or get to work.' : mode === 'register' ? 'Create a reporter account to make a difference.' : `Enter the six-digit verification code sent to ${email}.`}</p><Alert>{notice}</Alert><Alert success>{message}</Alert>
    <Form key={mode} submit={mode === 'login' ? 'Sign in' : mode === 'register' ? 'Send verification code' : 'Verify email'} onSave={async values => {
      if (mode === 'login') {
        const { data } = await api.post('/auth/login', values);
        sessionStorage.setItem(sessionKey, data.token);
        try { const me = await api.get('/users/me'); onLogin(me.data); } catch (error) { sessionStorage.removeItem(sessionKey); throw error; }
      } else if (mode === 'register') {
        if (new TextEncoder().encode(values.password).length > 72) throw new Error('Password is too long');
        await api.post('/auth/register', values); setEmail(values.email); setMode('verify'); setMessage('Your code is on its way. It expires in five minutes.');
      } else {
        await api.post('/auth/verify-otp', { email, otp: values.otp }); setMode('login'); setMessage('Email verified. You can now sign in.');
      }
    }}>
      {mode === 'register' && <Field title="Your name" name="name" autoComplete="name" required maxLength={120} placeholder="Alex Morgan"/>}
      {mode !== 'verify' && <Field title="Email address" name="email" type="email" autoComplete="email" required maxLength={255} defaultValue={email} placeholder="you@example.com"/>}
      {mode !== 'verify' && <Field title="Password" name="password" type="password" autoComplete={mode === 'register' ? 'new-password' : 'current-password'} required minLength={mode === 'register' ? 8 : undefined} maxLength={72} placeholder={mode === 'register' ? 'At least 8 characters' : 'Enter your password'}/>}
      {mode === 'verify' && <Field title="Verification code" name="otp" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required placeholder="000000"/>}
    </Form><p className="auth-switch">{mode === 'login' ? 'New to the community?' : 'Already have an account?'} <button className="text-button" onClick={() => changeMode(mode === 'login' ? 'register' : 'login')}>{mode === 'login' ? 'Create an account' : 'Back to sign in'}</button></p>{mode === 'verify' && <button className="text-button" onClick={() => changeMode('register')}>Request a new code</button>}<div className="trust-note"><ShieldCheck size={17}/><span>Your account connects you to the right workspace.<br/>Your information stays protected.</span></div></div><span className="auth-bottom">A healthier water future, together.</span></section></main>;
}

function Modal({ title, onClose, children }) {
  const ref = useRef();
  useEffect(() => {
    const previous = document.activeElement;
    ref.current.showModal();
    return () => { if (previous?.isConnected) previous.focus(); };
  }, []);
  return <dialog ref={ref} className="modal" onCancel={onClose} onClick={e => { if (e.target === e.currentTarget) onClose(); }}><div className="modal-header"><h2>{title}</h2><button className="icon-button" onClick={onClose} aria-label="Close dialog"><X size={21}/></button></div>{children}</dialog>;
}

function ReportForm({ options, saved }) {
  return <Form submit="Submit report" onSave={async values => {
    if (!values.address.trim() && (!values.latitude || !values.longitude)) throw { response: { data: { detail: 'Add an address or a complete coordinate pair.' } } };
    if (Boolean(values.latitude) !== Boolean(values.longitude)) throw { response: { data: { detail: 'Enter both latitude and longitude.' } } };
    await api.post('/issues', { ...values, latitude: values.latitude === '' ? null : Number(values.latitude), longitude: values.longitude === '' ? null : Number(values.longitude), observedAt: values.observedAt || null });
    saved('Your report is in. Thank you for looking out for your community.');
  }}><p className="muted">Tell us what you noticed. Your local team will take it from here.</p><Field title="Issue category"><select name="category" required><option value="">Choose a category</option>{options.categories.map(value => <option key={value} value={value}>{label(value)}</option>)}</select></Field><Field title="What’s happening?"><textarea name="description" required maxLength={10000} rows={3} placeholder="Describe the issue and any helpful landmarks…"/></Field><Field title="Address or landmark" name="address" maxLength={255} placeholder="Street, neighborhood, or a nearby landmark"/><p className="field-hint">An address or both map coordinates are required.</p><div className="form-grid"><Field title="Latitude" name="latitude" type="number" min={-90} max={90} step="any" placeholder="e.g. 17.385"/><Field title="Longitude" name="longitude" type="number" min={-180} max={180} step="any" placeholder="e.g. 78.487"/></div><Field title="When did you notice it? (optional)" name="observedAt" type="datetime-local" max={localNow()}/></Form>;
}

function Pager({ data, page, setPage }) { return data && <div className="pager"><span>{data.totalElements} {data.totalElements === 1 ? 'record' : 'records'} · Page {page + 1} of {Math.max(data.totalPages, 1)}</span><div><button className="icon-button" aria-label="Previous page" disabled={data.first} onClick={() => setPage(page - 1)}><ChevronLeft size={18}/></button><button className="icon-button" aria-label="Next page" disabled={data.last} onClick={() => setPage(page + 1)}><ChevronRight size={18}/></button></div></div>; }

function IssueDetail({ id, user, options, saved }) {
  const [issue, setIssue] = useState(null), [history, setHistory] = useState(null), [historyPage, setHistoryPage] = useState(0), [technicians, setTechnicians] = useState([]), [feedback, setFeedback] = useState(null), [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const requests = [api.get(`/issues/${id}`), api.get(`/issues/${id}/history`, { params: { page: historyPage, size: 10 } })];
        if (user.role === 'COORDINATOR') requests.push((async () => {
          const all = []; let page = 0, result;
          do { result = (await api.get('/users/technicians', { params: { page: page++, size: 100 } })).data; all.push(...result.content); } while (!result.last);
          return all;
        })());
        if (user.role === 'REPORTER') requests.push(api.get(`/issues/${id}/feedback/mine`));
        const results = await Promise.all(requests);
        if (!active) return;
        setIssue(results[0].data); setHistory(results[1].data);
        if (user.role === 'COORDINATOR') setTechnicians(results[2]);
        if (user.role === 'REPORTER') setFeedback(results[2].data || null);
      } catch (e) { if (active) setError(errorMessage(e)); }
    })();
    return () => { active = false; };
  }, [id, user.role, historyPage]);
  if (error) return <Alert>{error}</Alert>;
  if (!issue) return <p role="status" className="muted">Loading report…</p>;
  const active = !['RESOLVED', 'DUPLICATE'].includes(issue.status);
  return <div className="detail"><div className="detail-meta"><span className="reference">AQ-{String(issue.id).padStart(4, '0')}</span><Badge status={issue.status}/><span className="priority">{label(issue.priority)} priority</span></div><h3>{label(issue.category)}</h3><p className="description">{issue.description}</p><div className="location-line"><MapPin size={17}/>{issue.address || `${issue.latitude}, ${issue.longitude}`}</div><p className="muted small">Observed {date(issue.observedAt)}</p>{issue.duplicateOfIssueId && <Alert success>Linked to AQ-{issue.duplicateOfIssueId}. Repair progress: {label(issue.canonicalStatus)}.</Alert>}
    {issue.resolution && <section className="detail-section"><h3><CheckCircle2 size={18}/> Repair completed</h3><p>{issue.resolution.repairNotes}</p><a className="text-button" href={issue.resolution.evidenceUrl} target="_blank" rel="noreferrer">View completion evidence ↗</a><p className="muted small">Completed {date(issue.resolution.resolvedAt)}</p></section>}
    {user.role === 'COORDINATOR' && active && <section className="detail-section"><h3>Triage & assignment</h3><Form submit="Update priority" onSave={async values => { await api.patch(`/issues/${id}/triage`, values); saved('Report priority updated.'); }}><Field title="Priority"><select name="priority" defaultValue={issue.priority || 'MEDIUM'}>{options.priorities.map(value => <option key={value}>{value}</option>)}</select></Field></Form>{issue.status === 'OPEN' && <><Form submit="Assign technician" onSave={async values => { await api.post(`/issues/${id}/assignments`, { technicianId: Number(values.technicianId), dueAt: values.dueAt || null }); saved('Technician assigned. The work is ready to begin.'); }}><Field title="Technician"><select name="technicianId" required defaultValue=""><option value="">Select a technician</option>{technicians.map(tech => <option key={tech.id} value={tech.id}>{tech.name} · {tech.email}</option>)}</select></Field>{!technicians.length && <p className="muted small">No technicians available. Ask your administrator to provision an account.</p>}<Field title="Due date (optional)" name="dueAt" type="datetime-local" min={localNow()}/></Form><details><summary>Link a duplicate report</summary><Form submit="Link duplicate" onSave={async values => { await api.patch(`/issues/${id}/triage`, { duplicateIssueId: Number(values.duplicateIssueId) }); saved('Report linked to its original issue.'); }}><Field title="Original issue ID" name="duplicateIssueId" type="number" min="1" required/></Form></details></>}</section>}
    {user.role === 'REPORTER' && issue.status === 'RESOLVED' && <section className="detail-section"><h3>How did we do?</h3>{feedback ? <div className="feedback-saved"><CheckCircle2 size={20}/><div><strong>Thanks for your feedback · {feedback.rating}/5</strong><p>{feedback.comment}</p></div></div> : <Form submit="Send feedback" onSave={async values => { await api.post(`/issues/${id}/feedback`, { rating: Number(values.rating), comment: values.comment }); saved('Feedback received. Thank you!'); }}><Field title="Your rating"><select name="rating" defaultValue="5">{[5, 4, 3, 2, 1].map(value => <option key={value} value={value}>{value} / 5 {value === 5 ? '— Excellent' : ''}</option>)}</select></Field><Field title="Comment (optional)"><textarea name="comment" maxLength={5000} rows={2} placeholder="Tell us about your experience"/></Field></Form>}</section>}
    <section className="detail-section"><h3><Activity size={18}/> Activity timeline</h3><ol className="timeline">{history?.content.map(event => <li key={event.id}><i/><div><strong>{label(event.newStatus)}</strong><p>{event.note}</p><time>{date(event.createdAt)}</time></div></li>)}</ol><Pager data={history} page={historyPage} setPage={setHistoryPage}/></section>
  </div>;
}

function WorkDetail({ work, user, options, saved }) {
  const next = { ASSIGNED: ['ACCEPTED'], ACCEPTED: ['INSPECTING', 'IN_PROGRESS', 'ACCEPTED'], INSPECTING: ['IN_PROGRESS', 'INSPECTING'], IN_PROGRESS: ['IN_PROGRESS'] }[work.status] || [];
  return <><div className="work-banner"><Wrench size={21}/><div><strong>Work order WO-{work.id}</strong><span>Due {date(work.dueAt)}</span></div><Badge status={work.status}/></div>{next.length > 0 && <section className="detail-section"><h3>Keep the team in the loop</h3><Form submit="Update work status" onSave={async values => { await api.patch(`/work-orders/${work.id}/status`, values); saved('Work status updated.'); }}><Field title="Next status"><select name="status">{next.map(value => <option key={value} value={value}>{value === work.status ? `Add progress note (${label(value)})` : label(value)}</option>)}</select></Field><Field title="Progress note (optional)"><textarea name="note" maxLength={5000} rows={2}/></Field></Form></section>}{['ACCEPTED', 'INSPECTING', 'IN_PROGRESS'].includes(work.status) && <section className="detail-section"><h3>Complete this repair</h3><Form submit="Resolve repair" onSave={async values => { await api.post(`/work-orders/${work.id}/resolution`, { ...values, resolvedAt: values.resolvedAt || null }); saved('Repair resolved. Another drop protected.'); }}><Field title="Repair notes"><textarea name="repairNotes" maxLength={10000} required rows={3} placeholder="What was repaired and how was it tested?"/></Field><Field title="Completion evidence URL" name="evidenceUrl" type="url" required maxLength={1024} placeholder="https://…"/><Field title="Completed at (optional)" name="resolvedAt" type="datetime-local" max={localNow()}/><p className="field-hint">Leave completion time empty to use the current time.</p></Form></section>}<IssueDetail id={work.issueId} user={user} options={options} saved={saved}/></>;
}

function Workspace({ user, logout }) {
  const [view, setView] = useState('overview'), [page, setPage] = useState(0), [data, setData] = useState(null), [summary, setSummary] = useState(null), [options, setOptions] = useState(null), [performance, setPerformance] = useState(null), [filters, setFilters] = useState({ status: '', area: '' }), [query, setQuery] = useState({ status: '', area: '' }), [loading, setLoading] = useState(true), [error, setError] = useState(''), [toast, setToast] = useState(''), [modal, setModal] = useState(null), [version, setVersion] = useState(0);
  const role = user.role, technician = role === 'TECHNICIAN', coordinator = role === 'COORDINATOR';
  useEffect(() => { let current = true; setLoading(true); setError('');
    const queue = technician ? '/work-orders/mine' : coordinator ? '/issues' : '/issues/mine';
    Promise.all([api.get(queue, { params: { page, size: 8, ...(coordinator ? query : {}) } }), api.get('/dashboard'), api.get('/options'), ...(coordinator ? [api.get('/reports/service-performance')] : [])]).then(results => {
      if (!current) return; setData(results[0].data); setSummary(results[1].data); setOptions(results[2].data); if (coordinator) setPerformance(results[3].data);
    }).catch(e => { if (current) setError(errorMessage(e)); }).finally(() => { if (current) setLoading(false); });
    return () => { current = false; };
  }, [page, query, version, technician, coordinator]);
  useEffect(() => { if (!toast) return; const timeout = setTimeout(() => setToast(''), 6500); return () => clearTimeout(timeout); }, [toast]);
  const saved = message => { setModal(null); setToast(message); setVersion(value => value + 1); };
  const navigate = next => { setView(next); setPage(0); };
  const pageTitle = view === 'analytics' ? 'Service insights' : view === 'reports' ? technician ? 'Your work orders' : coordinator ? 'All water reports' : 'Your water reports' : 'Overview';
  return <div className="app-shell"><aside className="sidebar"><Brand/><div className="workspace-tag"><span className="online-dot"/>COMMUNITY WORKSPACE</div><nav aria-label="Main navigation"><span className="nav-label">WORKSPACE</span><button className={view === 'overview' ? 'active' : ''} onClick={() => navigate('overview')}><LayoutDashboard size={19}/>Overview</button><button className={view === 'reports' ? 'active' : ''} onClick={() => navigate('reports')}>{technician ? <Wrench size={19}/> : <ClipboardList size={19}/>} {technician ? 'My work orders' : coordinator ? 'All reports' : 'My reports'}<span className="nav-count">{summary?.total ?? '–'}</span></button>{coordinator && <button className={view === 'analytics' ? 'active' : ''} onClick={() => navigate('analytics')}><Activity size={19}/>Service insights</button>}</nav><div className="sidebar-bottom"><div className="impact-note"><span className="leaf-mark"><Droplets size={24}/></span><strong>A community effort.<br/>A shared future.</strong><p>Every report brings us closer to a water-wise world.</p></div><div className="sidebar-user"><div className="avatar">{user.name?.split(' ').map(s => s[0]).slice(0, 2).join('')}</div><div><strong>{user.name}</strong><span>{label(role)}</span></div><button className="icon-button" onClick={logout} aria-label="Sign out"><LogOut size={18}/></button></div></div></aside><div className="main-shell"><header className="topbar"><div><span className="breadcrumb">Workspace</span><ChevronRight size={14}/><strong>{pageTitle}</strong></div><div className="topbar-right"><span className="live-label"><span className="online-dot"/> {roles[role]}</span><button className="icon-button" aria-label="Refresh dashboard" disabled={loading} onClick={() => setVersion(v => v + 1)}><RefreshCw size={18} className={loading ? 'spin' : ''}/></button></div></header><main className="workspace-main"><div className="page-heading"><div><span className="eyebrow">{new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' }).toUpperCase()}</span><h1>{view === 'overview' ? `Hello, ${user.name?.split(' ')[0]}.` : pageTitle}<span className="heading-dot">{view === 'overview' ? ' ☀' : ''}</span></h1><p className="muted">{view === 'overview' ? 'A clear view of your community’s water care.' : view === 'analytics' ? 'A closer look at response and resolution across your community.' : technician ? 'Your assignments, organized and ready for action.' : 'Every report is a step toward a better water future.'}</p></div>{role === 'REPORTER' && <button className="button primary" onClick={() => setModal({ type: 'report' })} disabled={!options}><Plus size={18}/>Report an issue</button>}</div><Alert>{error}</Alert><Alert success>{toast}</Alert>
    {view === 'overview' && <section className="welcome-banner"><div><span className="banner-kicker"><span className="online-dot"/> CONNECTED BY A COMMON CAUSE</span><h2>{roleCopy[role][0]}</h2><p>{roleCopy[role][1]}</p>{role === 'REPORTER' ? <button className="banner-link" onClick={() => setModal({ type: 'report' })} disabled={!options}>Make a report <ArrowRight size={17}/></button> : <button className="banner-link" onClick={() => navigate('reports')}>Open your {technician ? 'work queue' : 'reports'} <ArrowRight size={17}/></button>}</div><div className="banner-art" aria-hidden="true"><div className="art-ring one"/><div className="art-ring two"/><div className="art-ring three"/><Droplets size={85} strokeWidth={1.1}/><span className="art-spark">✧</span></div></section>}
    <section className="stats-grid" aria-label="Dashboard summary">{[[FileText, 'Total ' + (technician ? 'assignments' : 'reports'), summary?.total, 'Every issue, accounted for'], [Clock3, 'Active ' + (technician ? 'repairs' : 'reports'), summary?.active, technician ? 'Ready for your next step' : 'Moving toward a resolution'], [CheckCircle2, 'Resolved', summary?.resolved, 'A positive difference made'], [coordinator || technician ? Activity : Droplets, coordinator || technician ? 'Overdue repairs' : 'Resolution rate', coordinator || technician ? summary?.overdue : summary ? `${Math.round(summary.total ? summary.resolved / summary.total * 100 : 0)}%` : null, coordinator || technician ? 'Keep these on your radar' : 'Progress you can see']].map(([Icon, title, value, foot], i) => <article className={`stat-card stat-${i}`} key={title}><div><span>{title}</span><Icon size={19}/></div><strong>{value ?? '—'}</strong><p>{i === 2 && <ArrowDownLeft size={13}/>} {foot}</p></article>)}</section>
    {view === 'analytics' ? <section className="panel analytics-panel"><div className="panel-title"><div><h2>Service performance</h2><p>Based on all recorded issues and completion events.</p></div><Activity size={22}/></div><div className="analytics-grid"><div><span>Resolution rate</span><strong>{performance?.resolutionRate?.toFixed(1) ?? '—'}%</strong><progress max="100" value={performance?.resolutionRate || 0}/></div><div><span>Average response</span><strong>{performance?.averageResponseHours == null ? '—' : `${performance.averageResponseHours.toFixed(1)} h`}</strong><p>Observation to first assignment</p></div><div><span>Average closure</span><strong>{performance?.averageClosureHours == null ? '—' : `${performance.averageClosureHours.toFixed(1)} h`}</strong><p>Observation to repair completion</p></div></div><p className="field-hint">Times use the reporter’s observation time. Duplicate reports are included in total report counts.</p></section> : <section className="panel"><div className="panel-title"><div><h2>{view === 'overview' ? technician ? 'Your repair queue' : 'Recent reports' : pageTitle}<span className="count-pill">{data?.totalElements ?? 0}</span></h2><p>{technician ? 'Small fixes. Real impact. Here’s where you’re needed.' : 'Stay in the loop, from first report to final resolution.'}</p></div>{view === 'overview' && <button className="text-button" onClick={() => navigate('reports')}>View all <ArrowRight size={15}/></button>}</div>{coordinator && <form className="filter-bar" onSubmit={event => { event.preventDefault(); setPage(0); setQuery(filters); }}><label><span className="sr-only">Filter status</span><select aria-label="Filter status" value={filters.status} onChange={e => setFilters({ ...filters, status: e.target.value })}><option value="">All statuses</option>{options?.statuses.map(value => <option key={value} value={value}>{label(value)}</option>)}</select></label><input aria-label="Search address" value={filters.area} onChange={e => setFilters({ ...filters, area: e.target.value })} placeholder="Search an address or neighborhood" maxLength={255}/><button className="button secondary" type="submit">Apply filters</button></form>}
    {loading ? <div className="empty-state" role="status"><RefreshCw size={25} className="spin"/><h3>Getting everything ready…</h3></div> : !data?.content.length ? <div className="empty-state"><span className="empty-icon">{technician ? <Wrench size={27}/> : <Droplets size={29}/>}</span><h3>{error ? 'Reports could not be loaded' : coordinator && (query.area || query.status) ? 'No reports match these filters' : technician ? 'A clear queue, for now.' : 'Your first report starts here.'}</h3><p>{technician ? 'New assignments will appear here when your coordinator adds them.' : coordinator ? 'New community reports will appear here, ready for your review.' : 'Spotted a leak or overflowing tank? Let your local team know.'}</p>{role === 'REPORTER' && <button className="button secondary" onClick={() => setModal({ type: 'report' })} disabled={!options}><Plus size={16}/>Make a report</button>}{error && <button className="button secondary" onClick={() => setVersion(v => v + 1)}>Try again</button>}</div> : <div className="table-scroll"><table><thead><tr><th>{technician ? 'Work order' : 'Report'}</th><th>{technician ? 'Linked report' : 'Issue & location'}</th><th>Status</th><th>{technician ? 'Due date' : 'Priority'}</th><th>{technician ? 'Progress' : 'Observed'}</th><th><span className="sr-only">Open</span></th></tr></thead><tbody>{data.content.map(item => <tr key={item.id}><td><span className="reference">{technician ? 'WO' : 'AQ'}-{String(item.id).padStart(4, '0')}</span></td><td>{technician ? <div className="issue-cell"><span className="category-icon"><Wrench size={18}/></span><div><strong>Repair report AQ-{item.issueId}</strong><span>Assigned to you</span></div></div> : <div className="issue-cell"><span className="category-icon"><Droplets size={18}/></span><div><strong>{label(item.category)}</strong><span><MapPin size={11}/>{item.address || `${item.latitude}, ${item.longitude}`}</span></div></div>}</td><td><Badge status={item.status}/></td><td>{technician ? <span className={item.dueAt && new Date(item.dueAt) < new Date() && item.status !== 'RESOLVED' ? 'overdue' : 'muted'}>{date(item.dueAt)}</span> : <span className={`priority priority-${item.priority?.toLowerCase()}`}>{item.priority || 'Awaiting triage'}</span>}</td><td className="muted">{technician ? item.status === 'RESOLVED' ? 'Completed' : 'In your queue' : date(item.observedAt)}</td><td><button className="row-open" aria-label={`Open ${technician ? 'work order' : 'report'} ${item.id}`} onClick={() => setModal({ type: technician ? 'work' : 'issue', item })}><ArrowRight size={18}/></button></td></tr>)}</tbody></table></div>}<Pager data={data} page={page} setPage={setPage}/></section>}
    <div className="bottom-note"><span><ShieldCheck size={15}/> Connected care. Lasting change.</span><span>AquaSentinel · Every drop matters</span></div></main></div>{modal && <Modal title={modal.type === 'report' ? 'Report a water issue' : modal.type === 'work' ? 'Your repair workspace' : 'Report details'} onClose={() => setModal(null)}>{modal.type === 'report' ? <ReportForm options={options} saved={saved}/> : modal.type === 'work' ? <WorkDetail work={modal.item} user={user} options={options} saved={saved}/> : <IssueDetail id={modal.item.id} user={user} options={options} saved={saved}/>}</Modal>}</div>;
}

function App() {
  const [user, setUser] = useState(null), [loading, setLoading] = useState(Boolean(sessionStorage.getItem(sessionKey))), [notice, setNotice] = useState('');
  const logout = useCallback(() => { sessionStorage.removeItem(sessionKey); setUser(null); }, []);
  useEffect(() => {
    const expired = () => { logout(); setNotice('Your session has expired. Please sign in again.'); };
    window.addEventListener('session-expired', expired);
    if (sessionStorage.getItem(sessionKey)) api.get('/users/me').then(response => setUser(response.data)).catch(() => logout()).finally(() => setLoading(false));
    return () => window.removeEventListener('session-expired', expired);
  }, [logout]);
  if (loading) return <div className="app-loading"><Brand/><p>Opening your workspace…</p></div>;
  return user ? <Workspace key={user.id} user={user} logout={logout}/> : <Auth notice={notice} onLogin={value => { setNotice(''); setUser(value); }}/>;
}

createRoot(document.getElementById('root')).render(<App/>);
