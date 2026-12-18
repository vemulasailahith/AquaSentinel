import React from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { AlertTriangle, CheckCircle2, ClipboardCheck, Droplets, MapPin, RefreshCw, Wrench } from 'lucide-react';
import { api, date, label } from './api';
import { Badge, Empty, Resource, useResource } from './components';
import { allPages, ref } from './services';
import { Queue } from './workspace';

function ProgressRows({ rows, baseLink }) {
  const max = Math.max(1, ...rows.map(r => r.count));
  return (
    <ul className="pipeline-list">
      {rows.map(row => (
        <li key={row.key}>
          <div className="pipeline-row-head">
            <Link to={`${baseLink}?status=${row.status}`}>{row.label}</Link>
            <strong>{row.count}</strong>
          </div>
          <div className="pipeline-bar" aria-hidden="true">
            <span className={`bar-${row.tone}`} style={{ width: `${Math.round((row.count / max) * 100)}%` }}/>
          </div>
        </li>
      ))}
    </ul>
  );
}

export function ReporterDashboard() {
  const { user } = useOutletContext();
  const state = useResource(async signal => {
    const [summaryRes, mine] = await Promise.all([
      api.get('/dashboard', { signal }),
      allPages('/issues/mine', {}, signal),
    ]);
    return { summary: summaryRes.data, mine };
  }, [user.id]);

  return (
    <>
      <section className="welcome-banner banner-reporter">
        <div>
          <span className="eyebrow">REPORTER COMMUNITY DASHBOARD</span>
          <h2>A little action. A lasting impact.</h2>
          <p>Submit water-loss reports, track repair progress, and rate completed fixes.</p>
          <div className="banner-actions">
            <Link className="banner-text-link" to="/reporter/reports">Open my reports →</Link>
            <Link className="banner-text-link" to="/reporter/map"><MapPin size={15}/>Explore report map →</Link>
          </div>
        </div>
        <Droplets className="banner-drop" size={100} strokeWidth={1}/>
      </section>

      <Resource state={state}>
        {({ summary, mine }) => {
          const b = summary.breakdown || {};
          const openCount = b.open ?? mine.filter(i => ['OPEN', 'REOPENED'].includes(i.status)).length;
          const assignedCount = b.assigned ?? mine.filter(i => i.status === 'ASSIGNED').length;
          const inFieldCount = b.inProgress ?? mine.filter(i => ['ACCEPTED', 'INSPECTING', 'IN_PROGRESS'].includes(i.status)).length;
          const resolvedCount = b.resolved ?? summary.resolved;
          const duplicateCount = b.duplicates ?? mine.filter(i => i.status === 'DUPLICATE').length;
          const resolvedReports = mine.filter(i => i.status === 'RESOLVED').slice(0, 3);

          return (
            <>
              <section className="stats-grid" aria-label="Reporter dashboard summary">
                {[
                  ['My reports', summary.total, 'Submitted to your community'],
                  ['Active repairs', summary.active, 'Open or under repair'],
                  ['Resolved', resolvedCount, 'Completed repairs'],
                  ['Linked duplicates', duplicateCount, 'Tracked via canonical issue'],
                ].map(([title, value, hint]) => (
                  <article className="stat-card" key={title}>
                    <span>{title}</span>
                    <strong>{value}</strong>
                    <small>{hint}</small>
                  </article>
                ))}
              </section>

              <div className="dashboard-split">
                <section className="panel dash-card">
                  <div className="dash-card-head">
                    <h3>Your report pipeline</h3>
                    <Link to="/reporter/reports">View all →</Link>
                  </div>
                  <ProgressRows
                    baseLink="/reporter/reports"
                    rows={[
                      { key: 'open', status: 'OPEN', label: 'Open & awaiting triage', count: openCount, tone: 'amber' },
                      { key: 'assigned', status: 'ASSIGNED', label: 'Assigned to technician', count: assignedCount, tone: 'blue' },
                      { key: 'inProgress', status: 'IN_PROGRESS', label: 'Inspection & active repair', count: inFieldCount, tone: 'purple' },
                      { key: 'resolved', status: 'RESOLVED', label: 'Resolved', count: resolvedCount, tone: 'green' },
                      { key: 'duplicate', status: 'DUPLICATE', label: 'Linked duplicate', count: duplicateCount, tone: 'slate' },
                    ]}
                  />
                </section>

                <section className="panel dash-card">
                  <div className="dash-card-head">
                    <h3>Resolved & feedback ready</h3>
                    <Link to="/reporter/alerts">Notifications →</Link>
                  </div>
                  {resolvedReports.length ? (
                    <ul className="dash-list">
                      {resolvedReports.map(item => (
                        <li key={item.id}>
                          <div>
                            <strong>{ref(item.id)} · {label(item.category)}</strong>
                            <small>{item.address || `${item.latitude}, ${item.longitude}`}</small>
                          </div>
                          <Link className="row-open" to={`/reporter/issues/${item.id}`}>Review →</Link>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <Empty title="No resolved reports yet">
                      Once a technician completes one of your reports, you can review repair notes and leave a rating here.
                    </Empty>
                  )}
                </section>
              </div>
            </>
          );
        }}
      </Resource>

      <div className="section-heading">
        <h2>Recent reports</h2>
        <button className="button secondary" aria-label="Refresh dashboard" onClick={state.reload}>
          <RefreshCw size={15}/>Refresh totals
        </button>
      </div>
      <Queue compact/>
    </>
  );
}

export function CoordinatorDashboard() {
  const { caps } = useOutletContext();
  const state = useResource(async signal => {
    const [summaryRes, openRes, reopenedRes, techRes, perfRes] = await Promise.all([
      api.get('/dashboard', { signal }),
      api.get('/issues', { params: { status: 'OPEN', page: 0, size: 5 }, signal }),
      api.get('/issues', { params: { status: 'REOPENED', page: 0, size: 5 }, signal }),
      allPages('/users/technicians', {}, signal),
      api.get(caps.analytics ? '/reports/analytics' : '/reports/service-performance', { signal }).catch(() => ({ data: null })),
    ]);
    const triageQueue = [...reopenedRes.data.content, ...openRes.data.content].slice(0, 5);
    return { summary: summaryRes.data, triageQueue, technicians: techRes, perf: perfRes.data };
  }, [caps.analytics]);

  return (
    <>
      <section className="welcome-banner banner-coordinator">
        <div>
          <span className="eyebrow">COORDINATOR OPERATIONS COMMAND</span>
          <h2>Good coordination. Better water care.</h2>
          <p>Validate incoming reports, consolidate duplicates, and dispatch field technicians on time.</p>
          <div className="banner-actions">
            <Link className="button primary" to="/coordinator/reports"><ClipboardCheck size={16}/>Open triage queue</Link>
            <Link className="banner-text-link" to="/coordinator/analytics">Service insights →</Link>
          </div>
        </div>
        <ClipboardCheck className="banner-drop" size={100} strokeWidth={1}/>
      </section>

      <Resource state={state}>
        {({ summary, triageQueue, technicians, perf }) => {
          const b = summary.breakdown || {};
          const openCount = b.open ?? triageQueue.length;
          const responseHours = caps.analytics ? perf?.medianResponseHours : perf?.averageResponseHours;

          return (
            <>
              <section className="stats-grid" aria-label="Coordinator dashboard summary">
                {[
                  ['Total reports', summary.total, 'All recorded issues', false],
                  ['Needs triage (Open)', openCount, 'Awaiting priority or assignment', openCount > 0],
                  ['Active field work', summary.active, 'Assigned or in repair', false],
                  ['Overdue repairs', summary.overdue, 'Past target completion date', summary.overdue > 0],
                ].map(([title, value, hint, alertTone]) => (
                  <article className={`stat-card ${alertTone ? 'stat-alert' : ''}`} key={title}>
                    <span>{title}</span>
                    <strong>{value}</strong>
                    <small>{hint}</small>
                  </article>
                ))}
              </section>

              <div className="dashboard-split">
                <section className="panel dash-card">
                  <div className="dash-card-head">
                    <h3>Priority triage & assignment</h3>
                    <Link to="/coordinator/reports?status=OPEN">All open →</Link>
                  </div>
                  {triageQueue.length ? (
                    <ul className="dash-list">
                      {triageQueue.map(issue => (
                        <li key={issue.id}>
                          <div>
                            <strong>{ref(issue.id)} · {label(issue.category)}</strong>
                            <small>{issue.address || `${issue.latitude}, ${issue.longitude}`} · Observed {date(issue.observedAt)}</small>
                          </div>
                          <div className="dash-list-actions">
                            <Badge status={issue.status}/>
                            <Link className="row-open" to={`/coordinator/issues/${issue.id}`}>Triage →</Link>
                          </div>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <Empty title="Triage queue is clear">All open reports have been reviewed or assigned.</Empty>
                  )}
                </section>

                <section className="panel dash-card">
                  <div className="dash-card-head">
                    <h3>Field capacity & SLA snapshot</h3>
                    <Link to="/coordinator/analytics">Full insights →</Link>
                  </div>
                  <dl className="mini-metrics">
                    <div>
                      <dt>Available technicians</dt>
                      <dd>{technicians.length}</dd>
                    </div>
                    <div>
                      <dt>Closure rate</dt>
                      <dd>{perf ? `${(perf.resolutionRate ?? 0).toFixed(1)}%` : '—'}</dd>
                    </div>
                    <div>
                      <dt>{caps.analytics ? 'Median response' : 'Mean response'}</dt>
                      <dd>{responseHours == null ? 'No data' : `${Number(responseHours).toFixed(1)} h`}</dd>
                    </div>
                    <div>
                      <dt>Mean closure</dt>
                      <dd>{perf?.averageClosureHours == null ? 'No data' : `${Number(perf.averageClosureHours).toFixed(1)} h`}</dd>
                    </div>
                  </dl>
                  <div className="dash-shortcut-row">
                    <Link className="button secondary" to="/coordinator/map"><MapPin size={15}/>Issue map</Link>
                    <Link className="button secondary" to="/coordinator/alerts">Overdue alerts</Link>
                  </div>
                </section>
              </div>
            </>
          );
        }}
      </Resource>

      <div className="section-heading">
        <h2>Recent reports</h2>
        <button className="button secondary" aria-label="Refresh dashboard" onClick={state.reload}>
          <RefreshCw size={15}/>Refresh totals
        </button>
      </div>
      <Queue compact/>
    </>
  );
}

export function TechnicianDashboard() {
  const { user } = useOutletContext();
  const state = useResource(async signal => {
    const [summaryRes, workOrders] = await Promise.all([
      api.get('/dashboard', { signal }),
      allPages('/work-orders/mine', {}, signal),
    ]);
    const enriched = await Promise.all(
      workOrders.map(async work => ({
        ...work,
        issue: (await api.get(`/issues/${work.issueId}`, { signal })).data,
      }))
    );
    return { summary: summaryRes.data, workOrders: enriched };
  }, [user.id]);

  return (
    <>
      <section className="welcome-banner banner-technician">
        <div>
          <span className="eyebrow">FIELD TECHNICIAN WORKSPACE</span>
          <h2>Your next fix makes a difference.</h2>
          <p>Accept assigned work orders, log inspection updates, and submit repair completion evidence.</p>
          <div className="banner-actions">
            <Link className="button primary" to="/technician/reports"><Wrench size={16}/>Open work queue</Link>
            <Link className="banner-text-link" to="/technician/map"><MapPin size={15}/>Job map →</Link>
          </div>
        </div>
        <Wrench className="banner-drop" size={100} strokeWidth={1}/>
      </section>

      <Resource state={state}>
        {({ summary, workOrders }) => {
          const b = summary.breakdown || {};
          const assignedCount = b.assigned ?? workOrders.filter(w => w.status === 'ASSIGNED').length;
          const acceptedCount = b.accepted ?? workOrders.filter(w => w.status === 'ACCEPTED').length;
          const inspectingCount = b.inspecting ?? workOrders.filter(w => w.status === 'INSPECTING').length;
          const inProgressCount = b.inProgress ?? workOrders.filter(w => w.status === 'IN_PROGRESS').length;
          const inFieldCount = acceptedCount + inspectingCount + inProgressCount;
          const nowMs = Date.now();
          const activeOrders = workOrders
            .filter(w => w.status !== 'RESOLVED')
            .sort((a, z) => (a.dueAt || '9999').localeCompare(z.dueAt || '9999'))
            .slice(0, 5);

          return (
            <>
              <section className="stats-grid" aria-label="Technician dashboard summary">
                {[
                  ['Pending acceptance', assignedCount, 'New jobs awaiting accept', assignedCount > 0],
                  ['In-field active', inFieldCount, 'Accepted, inspecting, or repairing', false],
                  ['Overdue jobs', summary.overdue, 'Past target completion date', summary.overdue > 0],
                  ['Completed repairs', summary.resolved, 'Resolved with evidence', false],
                ].map(([title, value, hint, alertTone]) => (
                  <article className={`stat-card ${alertTone ? 'stat-alert' : ''}`} key={title}>
                    <span>{title}</span>
                    <strong>{value}</strong>
                    <small>{hint}</small>
                  </article>
                ))}
              </section>

              <div className="dashboard-split">
                <section className="panel dash-card">
                  <div className="dash-card-head">
                    <h3>Active field queue</h3>
                    <Link to="/technician/reports">All work orders →</Link>
                  </div>
                  {activeOrders.length ? (
                    <ul className="dash-list">
                      {activeOrders.map(work => {
                        const isOverdue = work.dueAt && new Date(work.dueAt).getTime() < nowMs;
                        return (
                          <li key={work.id}>
                            <div>
                              <strong>{ref(work.id, 'WO')} · {label(work.issue?.category)}</strong>
                              <small>
                                {work.issue?.address || `${work.issue?.latitude}, ${work.issue?.longitude}`} · Due {date(work.dueAt)}
                              </small>
                            </div>
                            <div className="dash-list-actions">
                              {isOverdue && <span className="overdue-pill"><AlertTriangle size={12}/>Overdue</span>}
                              <Badge status={work.status}/>
                              <Link className="row-open" to={`/technician/work-orders/${work.id}`}>Open job →</Link>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  ) : (
                    <Empty title="No active work orders">New assignments from your coordinator will appear here.</Empty>
                  )}
                </section>

                <section className="panel dash-card">
                  <div className="dash-card-head">
                    <h3>Field repair stages</h3>
                    <span className="muted small">{summary.total} total jobs</span>
                  </div>
                  <ProgressRows
                    baseLink="/technician/reports"
                    rows={[
                      { key: 'assigned', status: 'ASSIGNED', label: '1. Assigned (awaiting acceptance)', count: assignedCount, tone: 'blue' },
                      { key: 'accepted', status: 'ACCEPTED', label: '2. Accepted', count: acceptedCount, tone: 'blue' },
                      { key: 'inspecting', status: 'INSPECTING', label: '3. Inspecting site', count: inspectingCount, tone: 'purple' },
                      { key: 'inProgress', status: 'IN_PROGRESS', label: '4. Repair in progress', count: inProgressCount, tone: 'amber' },
                      { key: 'resolved', status: 'RESOLVED', label: '5. Resolved with evidence', count: summary.resolved, tone: 'green' },
                    ]}
                  />
                  <p className="field-checklist"><CheckCircle2 size={15}/> Resolution requires repair notes and completion evidence.</p>
                </section>
              </div>
            </>
          );
        }}
      </Resource>

      <div className="section-heading">
        <h2>Your repair queue</h2>
        <button className="button secondary" aria-label="Refresh dashboard" onClick={state.reload}>
          <RefreshCw size={15}/>Refresh totals
        </button>
      </div>
      <Queue compact/>
    </>
  );
}
