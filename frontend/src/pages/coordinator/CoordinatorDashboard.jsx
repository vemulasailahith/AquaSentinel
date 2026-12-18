import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertOctagon,
  CheckCircle2,
  ClipboardList,
  Clock,
  FolderOpen,
  Percent,
  Wrench,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import LoadingSpinner from '../../components/LoadingSpinner';
import MapComponent from '../../components/MapComponent';
import NotificationPanel from '../../components/NotificationPanel';
import StatCard from '../../components/StatCard';
import { getServicePerformance } from '../../services/dashboardService';
import { getIssues } from '../../services/issueService';

const CHART_COLORS = ['#22d3ee', '#14b8a6', '#f97316', '#eab308', '#22c55e', '#ef4444'];

export default function CoordinatorDashboard() {
  const navigate = useNavigate();

  const [issues, setIssues] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [issuesRes, perfRes] = await Promise.all([
        getIssues(),
        getServicePerformance(),
      ]);
      setIssues(issuesRes?.content || []);
      setAnalytics(perfRes);
    } catch (err) {
      setError(err.message || 'Unable to load coordinator dashboard data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  if (loading) return <LoadingSpinner message="Loading coordinator operations..." />;

  const summary = analytics?.summary || {};
  const byCategory = analytics?.byCategory || [];
  const byStatus = analytics?.byStatus || [];
  const weeklyTrends = analytics?.weeklyTrends || [];

  return (
    <div className="d-flex flex-column gap-4">
      {error && <div className="alert alert-danger py-2 small mb-0">{error}</div>}

      {/* Top Action Bar */}
      <div className="aqua-card p-3 p-md-4 d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-3">
        <div>
          <h4 className="mb-1 fw-bold">City Water-Loss Command Center</h4>
          <div className="small aqua-text-muted">
            Monitor incoming civic reports, prioritize critical leaks, and track technician turnaround.
          </div>
        </div>
        <div className="d-flex flex-wrap gap-2">
          <button
            type="button"
            className="btn btn-aqua"
            onClick={() => navigate('/coordinator/triage')}
          >
            Open Triage Board
          </button>
          <button
            type="button"
            className="btn btn-aqua-outline"
            onClick={() => navigate('/coordinator/issues')}
          >
            All Issues
          </button>
        </div>
      </div>

      {/* 7 Required KPI Cards */}
      <div className="row g-3">
        <div className="col-6 col-md-4 col-xl-3">
          <StatCard
            title="Total Complaints"
            value={summary.totalComplaints ?? issues.length}
            subtitle={`${summary.duplicateComplaints ?? 0} linked duplicates`}
            icon={ClipboardList}
            accent="#22d3ee"
          />
        </div>
        <div className="col-6 col-md-4 col-xl-3">
          <StatCard
            title="Open Complaints"
            value={summary.openComplaints ?? 0}
            subtitle="Needs validation & triage"
            icon={FolderOpen}
            accent="#ef4444"
          />
        </div>
        <div className="col-6 col-md-4 col-xl-3">
          <StatCard
            title="High-Priority"
            value={summary.highPriorityComplaints ?? 0}
            subtitle="HIGH & CRITICAL severity"
            icon={AlertOctagon}
            accent="#f97316"
          />
        </div>
        <div className="col-6 col-md-4 col-xl-3">
          <StatCard
            title="Assigned Orders"
            value={summary.assignedWorkOrders ?? 0}
            subtitle="Dispatched to field teams"
            icon={Wrench}
            accent="#14b8a6"
          />
        </div>
        <div className="col-6 col-md-4 col-xl-4">
          <StatCard
            title="Resolved Complaints"
            value={summary.resolvedComplaints ?? 0}
            subtitle="Verified repairs completed"
            icon={CheckCircle2}
            accent="#22c55e"
          />
        </div>
        <div className="col-6 col-md-4 col-xl-4">
          <StatCard
            title="Median Response Time"
            value={`${summary.medianResponseTimeHours ?? '—'} hrs`}
            subtitle="Submission to assignment"
            icon={Clock}
            accent="#eab308"
          />
        </div>
        <div className="col-12 col-md-4 col-xl-4">
          <StatCard
            title="Closure Rate"
            value={`${summary.closureRatePercent ?? 0}%`}
            subtitle="Canonical complaints resolved"
            icon={Percent}
            accent="#22d3ee"
          />
        </div>
      </div>

      {/* Interactive Map + Notifications */}
      <div className="row g-4">
        <div className="col-lg-8">
          <div className="aqua-card p-3 h-100">
            <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
              <div>
                <h6 className="mb-0 fw-semibold">Reported Water-Loss Map</h6>
                <small className="aqua-text-muted">
                  Click any marker for details; double-click to inspect full complaint.
                </small>
              </div>
              <button
                type="button"
                className="btn btn-sm btn-aqua-outline"
                onClick={() => navigate('/coordinator/analytics')}
              >
                Full Analytics
              </button>
            </div>
            <MapComponent
              mode="multi"
              issues={issues}
              onSelectIssue={(item) => navigate(`/coordinator/issues/${item.id}`)}
              height="360px"
            />
          </div>
        </div>
        <div className="col-lg-4">
          <NotificationPanel maxItems={6} />
        </div>
      </div>

      {/* Charts Row */}
      <div className="row g-4">
        <div className="col-lg-4">
          <div className="aqua-card p-3 h-100">
            <h6 className="fw-semibold mb-3">Issues by Category</h6>
            <div style={{ width: '100%', height: 250 }}>
              <ResponsiveContainer>
                <BarChart data={byCategory}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#24344f" />
                  <XAxis dataKey="category" tick={{ fill: '#94a3b8', fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fill: '#94a3b8', fontSize: 11 }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#162238',
                      borderColor: '#334a6e',
                      color: '#f8fafc',
                    }}
                  />
                  <Bar dataKey="count" fill="#22d3ee" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        <div className="col-lg-4">
          <div className="aqua-card p-3 h-100">
            <h6 className="fw-semibold mb-3">Issues by Status</h6>
            <div style={{ width: '100%', height: 250 }}>
              <ResponsiveContainer>
                <PieChart>
                  <Pie
                    data={byStatus}
                    dataKey="count"
                    nameKey="status"
                    cx="50%"
                    cy="50%"
                    outerRadius={80}
                    label
                  >
                    {byStatus.map((entry, index) => (
                      <Cell
                        key={entry.status}
                        fill={CHART_COLORS[index % CHART_COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#162238',
                      borderColor: '#334a6e',
                      color: '#f8fafc',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        <div className="col-lg-4">
          <div className="aqua-card p-3 h-100">
            <h6 className="fw-semibold mb-3">Weekly Issue Trends</h6>
            <div style={{ width: '100%', height: 250 }}>
              <ResponsiveContainer>
                <LineChart data={weeklyTrends}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#24344f" />
                  <XAxis dataKey="week" tick={{ fill: '#94a3b8', fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fill: '#94a3b8', fontSize: 11 }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#162238',
                      borderColor: '#334a6e',
                      color: '#f8fafc',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Line type="monotone" dataKey="reported" stroke="#22d3ee" strokeWidth={2} />
                  <Line type="monotone" dataKey="resolved" stroke="#22c55e" strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
