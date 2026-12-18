import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Wrench,
} from 'lucide-react';
import LoadingSpinner from '../../components/LoadingSpinner';
import NotificationPanel from '../../components/NotificationPanel';
import PriorityBadge from '../../components/PriorityBadge';
import StatCard from '../../components/StatCard';
import StatusBadge from '../../components/StatusBadge';
import { useAuth } from '../../hooks/useAuth';
import { getMyWorkOrders } from '../../services/workOrderService';
import { formatDateTime } from '../../utils/formatters';

export default function TechnicianDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [workOrders, setWorkOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getMyWorkOrders(user?.id);
      setWorkOrders(Array.isArray(res) ? res : res?.content || []);
    } catch (err) {
      setError(err.message || 'Unable to load your assigned work orders.');
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  if (loading) return <LoadingSpinner message="Loading your field queue..." />;

  const totalCount = workOrders.length;
  const pendingCount = workOrders.filter((w) => w.status === 'ASSIGNED').length;
  const acceptedCount = workOrders.filter((w) => w.status === 'ACCEPTED').length;
  const inProgressCount = workOrders.filter(
    (w) => w.status === 'INSPECTING' || w.status === 'IN_PROGRESS'
  ).length;
  const completedCount = workOrders.filter((w) => w.status === 'RESOLVED').length;

  const upcomingDeadlines = workOrders
    .filter((w) => w.status !== 'RESOLVED')
    .sort((a, b) => new Date(a.dueAt || 0) - new Date(b.dueAt || 0));

  return (
    <div className="d-flex flex-column gap-4">
      <div className="aqua-card p-3 p-md-4 d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-3">
        <div>
          <h4 className="mb-1 fw-bold">Field Operations — {user?.name || 'Technician'}</h4>
          <div className="small aqua-text-muted">
            Accept assigned repairs, update field inspection progress, and submit completion evidence.
          </div>
        </div>
        <button
          type="button"
          className="btn btn-aqua align-self-start align-self-md-auto"
          onClick={() => navigate('/technician/work-orders')}
        >
          View My Work Orders
        </button>
      </div>

      {error && <div className="alert alert-danger py-2 small mb-0">{error}</div>}

      <div className="row g-3">
        <div className="col-6 col-md-4 col-xl">
          <StatCard
            title="Total Assigned"
            value={totalCount}
            icon={Wrench}
            accent="#22d3ee"
          />
        </div>
        <div className="col-6 col-md-4 col-xl">
          <StatCard
            title="Pending Accept"
            value={pendingCount}
            icon={Clock}
            accent="#f97316"
          />
        </div>
        <div className="col-6 col-md-4 col-xl">
          <StatCard
            title="Accepted"
            value={acceptedCount}
            icon={ClipboardCheck}
            accent="#06b6d4"
          />
        </div>
        <div className="col-6 col-md-6 col-xl">
          <StatCard
            title="In Progress"
            value={inProgressCount}
            icon={Wrench}
            accent="#14b8a6"
          />
        </div>
        <div className="col-12 col-md-6 col-xl">
          <StatCard
            title="Completed"
            value={completedCount}
            icon={CheckCircle2}
            accent="#22c55e"
          />
        </div>
      </div>

      <div className="row g-4">
        <div className="col-lg-7">
          <div className="aqua-card p-3 h-100">
            <div className="d-flex align-items-center justify-content-between mb-3">
              <div className="d-flex align-items-center gap-2">
                <CalendarClock size={18} className="text-info" />
                <h6 className="mb-0 fw-semibold">Upcoming Deadlines</h6>
              </div>
              <button
                type="button"
                className="btn btn-sm btn-aqua-outline"
                onClick={() => navigate('/technician/work-orders')}
              >
                All Orders
              </button>
            </div>

            {upcomingDeadlines.length === 0 ? (
              <div className="aqua-surface p-4 text-center small aqua-text-muted">
                No active work order deadlines pending.
              </div>
            ) : (
              <div className="d-flex flex-column gap-2">
                {upcomingDeadlines.map((wo) => (
                  <div
                    key={wo.id}
                    className="aqua-surface p-3 d-flex flex-column flex-sm-row align-items-sm-center justify-content-between gap-2"
                  >
                    <div>
                      <div className="d-flex flex-wrap align-items-center gap-2 mb-1">
                        <span className="fw-bold text-info small">WO #{wo.id}</span>
                        <span className="small aqua-text-muted">
                          (Issue #{wo.issue?.id || wo.issueId})
                        </span>
                        <PriorityBadge priority={wo.issue?.priority || wo.priority} />
                        <StatusBadge status={wo.status} />
                      </div>
                      <div className="fw-semibold text-white small">
                        {wo.issue?.category || wo.issueCategory}
                      </div>
                      <div className="small aqua-text-muted">
                        {wo.issue?.address} — Due: {formatDateTime(wo.dueAt)}
                      </div>
                    </div>

                    <div className="d-flex gap-2 flex-shrink-0">
                      <button
                        type="button"
                        className="btn btn-sm btn-aqua-outline"
                        onClick={() => navigate(`/technician/work-orders/${wo.id}`)}
                      >
                        Details
                      </button>
                      <button
                        type="button"
                        className="btn btn-sm btn-aqua"
                        onClick={() => navigate(`/technician/work-orders/${wo.id}/progress`)}
                      >
                        Update
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="col-lg-5">
          <NotificationPanel maxItems={6} />
        </div>
      </div>
    </div>
  );
}
