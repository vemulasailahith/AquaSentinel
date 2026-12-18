import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CheckCircle2,
  ClipboardList,
  Droplets,
  FilePlus2,
  FolderOpen,
  Wrench,
} from 'lucide-react';
import IssueCard from '../../components/IssueCard';
import IssueTimeline from '../../components/IssueTimeline';
import LoadingSpinner from '../../components/LoadingSpinner';
import NotificationPanel from '../../components/NotificationPanel';
import StatCard from '../../components/StatCard';
import { useAuth } from '../../hooks/useAuth';
import { getIssues } from '../../services/issueService';

const UNDER_REPAIR_STATUSES = ['ASSIGNED', 'ACCEPTED', 'INSPECTING', 'IN_PROGRESS', 'REOPENED'];

export default function ReporterDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [issues, setIssues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadMyIssues = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getIssues({ reporterId: user?.id });
      const list = res?.content || [];
      setIssues(list);
    } catch (err) {
      setError(err.message || 'Unable to load your submitted complaints.');
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  useEffect(() => {
    loadMyIssues();
  }, [loadMyIssues]);

  const totalCount = issues.length;
  const openCount = issues.filter((i) => i.status === 'OPEN').length;
  const underRepairCount = issues.filter((i) => UNDER_REPAIR_STATUSES.includes(i.status)).length;
  const resolvedCount = issues.filter((i) => i.status === 'RESOLVED').length;

  const recentIssues = issues.slice(0, 4);
  const featuredIssue = issues[0] || null;

  return (
    <div className="d-flex flex-column gap-4">
      {/* Hero Banner with Prominent CTA */}
      <div className="aqua-card p-4 d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-3">
        <div>
          <div className="d-flex align-items-center gap-2 text-info small fw-semibold mb-1">
            <Droplets size={16} />
            <span>Citizen Conservation Portal</span>
          </div>
          <h4 className="mb-1 fw-bold">Welcome back, {user?.name || 'Reporter'}</h4>
          <p className="mb-0 small aqua-text-muted">
            Spot a leaking public tap, broken pipe, or overflowing tank? Submit a geo-tagged report for fast repair.
          </p>
        </div>
        <div className="d-flex flex-wrap gap-2 flex-shrink-0">
          <button
            type="button"
            className="btn btn-aqua px-4 py-2 d-inline-flex align-items-center gap-2"
            onClick={() => navigate('/reporter/report')}
          >
            <FilePlus2 size={18} />
            Report Water Loss
          </button>
          <button
            type="button"
            className="btn btn-aqua-outline px-3 py-2"
            onClick={() => navigate('/reporter/issues')}
          >
            View All My Issues
          </button>
        </div>
      </div>

      {error && <div className="alert alert-danger py-2 small mb-0">{error}</div>}

      {/* Summary Stats */}
      <div className="row g-3">
        <div className="col-6 col-xl-3">
          <StatCard
            title="Total Submitted"
            value={totalCount}
            subtitle="Your water-loss reports"
            icon={ClipboardList}
            accent="#22d3ee"
          />
        </div>
        <div className="col-6 col-xl-3">
          <StatCard
            title="Open Reports"
            value={openCount}
            subtitle="Awaiting coordinator triage"
            icon={FolderOpen}
            accent="#ef4444"
          />
        </div>
        <div className="col-6 col-xl-3">
          <StatCard
            title="Under Repair"
            value={underRepairCount}
            subtitle="Assigned or in progress"
            icon={Wrench}
            accent="#14b8a6"
          />
        </div>
        <div className="col-6 col-xl-3">
          <StatCard
            title="Resolved"
            value={resolvedCount}
            subtitle="Repaired & verified"
            icon={CheckCircle2}
            accent="#22c55e"
          />
        </div>
      </div>

      {loading ? (
        <LoadingSpinner message="Loading your reports..." />
      ) : (
        <div className="row g-4">
          <div className="col-lg-8 d-flex flex-column gap-4">
            {/* Recent Complaints */}
            <div>
              <div className="d-flex align-items-center justify-content-between mb-3">
                <h5 className="mb-0 fw-semibold">Recent Complaints</h5>
                <button
                  type="button"
                  className="btn btn-sm btn-aqua-outline"
                  onClick={() => navigate('/reporter/issues')}
                >
                  See All
                </button>
              </div>
              {recentIssues.length === 0 ? (
                <div className="aqua-card p-4 text-center">
                  <p className="aqua-text-muted mb-3">
                    You have not submitted any water-loss reports yet.
                  </p>
                  <button
                    type="button"
                    className="btn btn-aqua"
                    onClick={() => navigate('/reporter/report')}
                  >
                    Report Water Loss
                  </button>
                </div>
              ) : (
                <div className="row g-3">
                  {recentIssues.map((issue) => (
                    <div key={issue.id} className="col-md-6">
                      <IssueCard
                        issue={issue}
                        onView={(item) => navigate(`/reporter/issues/${item.id}`)}
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Complaint Status Timeline Preview */}
            {featuredIssue && (
              <div>
                <div className="d-flex align-items-center justify-content-between mb-2">
                  <h5 className="mb-0 fw-semibold">
                    Latest Complaint Timeline (#{featuredIssue.id})
                  </h5>
                  <button
                    type="button"
                    className="btn btn-sm btn-link text-info text-decoration-none p-0"
                    onClick={() => navigate(`/reporter/issues/${featuredIssue.id}`)}
                  >
                    Open Full Details
                  </button>
                </div>
                <IssueTimeline
                  currentStatus={featuredIssue.status}
                  events={featuredIssue.events || []}
                  reopenCount={featuredIssue.reopenCount || 0}
                />
              </div>
            )}
          </div>

          <div className="col-lg-4">
            <NotificationPanel maxItems={6} />
          </div>
        </div>
      )}
    </div>
  );
}
