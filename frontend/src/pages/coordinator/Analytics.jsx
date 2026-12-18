import { useCallback, useEffect, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { RefreshCw } from 'lucide-react';
import LoadingSpinner from '../../components/LoadingSpinner';
import StatCard from '../../components/StatCard';
import { getServicePerformance } from '../../services/dashboardService';

const COLORS = ['#22d3ee', '#14b8a6', '#f97316', '#eab308', '#22c55e', '#ef4444'];

export default function Analytics() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getServicePerformance();
      setData(res);
    } catch (err) {
      setError(err.message || 'Unable to load service performance analytics.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  if (loading) return <LoadingSpinner message="Loading service performance analytics..." />;

  const summary = data?.summary || {};
  const byCategory = data?.byCategory || [];
  const byStatus = data?.byStatus || [];
  const weeklyTrends = data?.weeklyTrends || [];
  const responseTimeByPriority = data?.responseTimeByPriority || [];
  const closureRateTrend = data?.closureRateTrend || [];

  return (
    <div className="d-flex flex-column gap-4">
      <div className="aqua-card p-3 d-flex flex-wrap align-items-center justify-content-between gap-2">
        <div>
          <h5 className="mb-1 fw-semibold">Service Performance Analytics</h5>
          <div className="small aqua-text-muted">
            Metrics derived from recorded complaints, canonical work orders, and resolution events.
          </div>
        </div>
        <button
          type="button"
          className="btn btn-sm btn-aqua-outline d-inline-flex align-items-center gap-1"
          onClick={loadAnalytics}
        >
          <RefreshCw size={14} />
          Refresh Metrics
        </button>
      </div>

      {error && <div className="alert alert-danger py-2 small mb-0">{error}</div>}

      <div className="row g-3">
        <div className="col-6 col-lg-3">
          <StatCard
            title="Canonical Issues"
            value={summary.canonicalComplaints ?? 0}
            subtitle={`${summary.duplicateComplaints ?? 0} duplicates excluded`}
          />
        </div>
        <div className="col-6 col-lg-3">
          <StatCard
            title="Resolved Count"
            value={summary.resolvedComplaints ?? 0}
            subtitle="Completed & verified"
            accent="#22c55e"
          />
        </div>
        <div className="col-6 col-lg-3">
          <StatCard
            title="Median Response"
            value={`${summary.medianResponseTimeHours ?? '—'} hrs`}
            subtitle="Report to assignment"
            accent="#eab308"
          />
        </div>
        <div className="col-6 col-lg-3">
          <StatCard
            title="Closure Rate"
            value={`${summary.closureRatePercent ?? 0}%`}
            subtitle="Canonical completion ratio"
            accent="#14b8a6"
          />
        </div>
      </div>

      <div className="row g-4">
        <div className="col-lg-6">
          <div className="aqua-card p-3 h-100">
            <h6 className="fw-semibold mb-3">Issues by Category</h6>
            <div style={{ width: '100%', height: 280 }}>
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

        <div className="col-lg-6">
          <div className="aqua-card p-3 h-100">
            <h6 className="fw-semibold mb-3">Issues by Status</h6>
            <div style={{ width: '100%', height: 280 }}>
              <ResponsiveContainer>
                <PieChart>
                  <Pie
                    data={byStatus}
                    dataKey="count"
                    nameKey="status"
                    cx="50%"
                    cy="50%"
                    outerRadius={95}
                    label
                  >
                    {byStatus.map((entry, idx) => (
                      <Cell key={entry.status} fill={COLORS[idx % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#162238',
                      borderColor: '#334a6e',
                      color: '#f8fafc',
                    }}
                  />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        <div className="col-lg-6">
          <div className="aqua-card p-3 h-100">
            <h6 className="fw-semibold mb-3">Weekly Issue Trends (Reported vs Resolved)</h6>
            <div style={{ width: '100%', height: 280 }}>
              <ResponsiveContainer>
                <BarChart data={weeklyTrends}>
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
                  <Legend />
                  <Bar dataKey="reported" fill="#06b6d4" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="resolved" fill="#22c55e" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        <div className="col-lg-6">
          <div className="aqua-card p-3 h-100">
            <h6 className="fw-semibold mb-3">Response-Time Analysis by Priority (Hours)</h6>
            <div style={{ width: '100%', height: 280 }}>
              <ResponsiveContainer>
                <BarChart data={responseTimeByPriority} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="#24344f" />
                  <XAxis type="number" tick={{ fill: '#94a3b8', fontSize: 11 }} />
                  <YAxis
                    dataKey="priority"
                    type="category"
                    tick={{ fill: '#94a3b8', fontSize: 11 }}
                    width={76}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#162238',
                      borderColor: '#334a6e',
                      color: '#f8fafc',
                    }}
                  />
                  <Bar dataKey="avgHours" name="Avg Response (hrs)" fill="#f97316" radius={[0, 6, 6, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        <div className="col-12">
          <div className="aqua-card p-3">
            <h6 className="fw-semibold mb-3">Closure-Rate Analysis (%)</h6>
            <div style={{ width: '100%', height: 260 }}>
              <ResponsiveContainer>
                <AreaChart data={closureRateTrend}>
                  <defs>
                    <linearGradient id="closureFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#14b8a6" stopOpacity={0.45} />
                      <stop offset="95%" stopColor="#14b8a6" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#24344f" />
                  <XAxis dataKey="period" tick={{ fill: '#94a3b8', fontSize: 11 }} />
                  <YAxis domain={[0, 100]} tick={{ fill: '#94a3b8', fontSize: 11 }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#162238',
                      borderColor: '#334a6e',
                      color: '#f8fafc',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="closureRate"
                    name="Closure Rate (%)"
                    stroke="#14b8a6"
                    fillOpacity={1}
                    fill="url(#closureFill)"
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
