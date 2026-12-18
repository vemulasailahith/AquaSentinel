import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye, MapPin, Wrench } from 'lucide-react';
import LoadingSpinner from '../../components/LoadingSpinner';
import PriorityBadge from '../../components/PriorityBadge';
import StatusBadge from '../../components/StatusBadge';
import { useAuth } from '../../hooks/useAuth';
import { getMyWorkOrders } from '../../services/workOrderService';
import { TECHNICIAN_PROGRESS_STATUSES } from '../../utils/constants';
import { formatDateTime, formatStatusLabel } from '../../utils/formatters';

export default function MyWorkOrders() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [workOrders, setWorkOrders] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getMyWorkOrders(user?.id);
      setWorkOrders(Array.isArray(res) ? res : res?.content || []);
    } catch (err) {
      setError(err.message || 'Unable to load assigned work orders.');
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const filtered = workOrders.filter((wo) =>
    statusFilter ? wo.status === statusFilter : true
  );

  if (loading) return <LoadingSpinner message="Loading assigned work orders..." />;

  return (
    <div className="d-flex flex-column gap-3">
      <div className="aqua-card p-3 d-flex flex-column flex-sm-row align-items-sm-center justify-content-between gap-2">
        <div>
          <h5 className="mb-1 fw-semibold">My Assigned Work Orders</h5>
          <div className="small aqua-text-muted">
            Showing {filtered.length} assigned repair task(s)
          </div>
        </div>
        <select
          className="form-select w-auto"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="">All Statuses</option>
          <option value="ASSIGNED">ASSIGNED</option>
          {TECHNICIAN_PROGRESS_STATUSES.map((st) => (
            <option key={st} value={st}>
              {formatStatusLabel(st)}
            </option>
          ))}
        </select>
      </div>

      {error && <div className="alert alert-danger py-2 small mb-0">{error}</div>}

      {filtered.length === 0 ? (
        <div className="aqua-card p-4 text-center aqua-text-muted">
          No work orders match the selected filter.
        </div>
      ) : (
        <>
          {/* Mobile-friendly card stack on small viewports */}
          <div className="d-md-none d-flex flex-column gap-3">
            {filtered.map((wo) => (
              <div key={wo.id} className="aqua-card p-3">
                <div className="d-flex align-items-center justify-content-between gap-2 mb-2">
                  <span className="fw-bold text-info">
                    WO #{wo.id} <span className="aqua-text-muted fw-normal">/ Issue #{wo.issue?.id || wo.issueId}</span>
                  </span>
                  <StatusBadge status={wo.status} />
                </div>
                <div className="d-flex align-items-center justify-content-between mb-1">
                  <h6 className="mb-0 text-white">{wo.issue?.category || wo.issueCategory}</h6>
                  <PriorityBadge priority={wo.issue?.priority || wo.priority} />
                </div>
                <div className="small aqua-text-muted d-flex align-items-center gap-1 mb-1">
                  <MapPin size={13} className="text-info flex-shrink-0" />
                  <span>{wo.issue?.address || 'See details'}</span>
                </div>
                <div className="small aqua-text-muted mb-3">
                  Due: {formatDateTime(wo.dueAt)}
                </div>
                <div className="d-flex gap-2">
                  <button
                    type="button"
                    className="btn btn-sm btn-aqua-outline flex-fill"
                    onClick={() => navigate(`/technician/work-orders/${wo.id}`)}
                  >
                    Details
                  </button>
                  {wo.status !== 'RESOLVED' && (
                    <button
                      type="button"
                      className="btn btn-sm btn-aqua flex-fill"
                      onClick={() => navigate(`/technician/work-orders/${wo.id}/progress`)}
                    >
                      Update Progress
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Desktop/Tablet Table */}
          <div className="aqua-card overflow-hidden d-none d-md-block">
            <div className="table-responsive">
              <table className="table table-aqua table-hover align-middle">
                <thead>
                  <tr>
                    <th>Work Order ID</th>
                    <th>Complaint ID</th>
                    <th>Issue Category</th>
                    <th>Location</th>
                    <th>Priority</th>
                    <th>Due Date</th>
                    <th>Status</th>
                    <th className="text-end">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((wo) => (
                    <tr key={wo.id}>
                      <td className="fw-bold text-info">#{wo.id}</td>
                      <td>#{wo.issue?.id || wo.issueId}</td>
                      <td className="fw-medium text-white">
                        {wo.issue?.category || wo.issueCategory}
                      </td>
                      <td style={{ maxWidth: 220 }}>
                        <div className="text-truncate">{wo.issue?.address || '—'}</div>
                      </td>
                      <td>
                        <PriorityBadge priority={wo.issue?.priority || wo.priority} />
                      </td>
                      <td className="small aqua-text-muted">{formatDateTime(wo.dueAt)}</td>
                      <td>
                        <StatusBadge status={wo.status} />
                      </td>
                      <td className="text-end">
                        <div className="d-inline-flex gap-2">
                          <button
                            type="button"
                            className="btn btn-sm btn-aqua-outline d-inline-flex align-items-center gap-1"
                            onClick={() => navigate(`/technician/work-orders/${wo.id}`)}
                          >
                            <Eye size={14} />
                            Details
                          </button>
                          {wo.status !== 'RESOLVED' && (
                            <button
                              type="button"
                              className="btn btn-sm btn-aqua d-inline-flex align-items-center gap-1"
                              onClick={() => navigate(`/technician/work-orders/${wo.id}/progress`)}
                            >
                              <Wrench size={14} />
                              Update
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
