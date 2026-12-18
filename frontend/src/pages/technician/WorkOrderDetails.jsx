import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, MapPin, Wrench } from 'lucide-react';
import IssueTimeline from '../../components/IssueTimeline';
import LoadingSpinner from '../../components/LoadingSpinner';
import MapComponent from '../../components/MapComponent';
import PriorityBadge from '../../components/PriorityBadge';
import StatusBadge from '../../components/StatusBadge';
import { useAuth } from '../../hooks/useAuth';
import { getWorkOrderById } from '../../services/workOrderService';
import { formatCoordinate, formatDateTime } from '../../utils/formatters';

export default function WorkOrderDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [workOrder, setWorkOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadOrder = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await getWorkOrderById(id, user?.id);
      setWorkOrder(data);
    } catch (err) {
      setError(err.message || 'Unable to load work order details.');
    } finally {
      setLoading(false);
    }
  }, [id, user?.id]);

  useEffect(() => {
    loadOrder();
  }, [loadOrder]);

  if (loading) return <LoadingSpinner message="Loading work order details..." />;

  if (error && !workOrder) {
    return (
      <div className="aqua-card p-4">
        <div className="alert alert-danger mb-3">{error}</div>
        <button
          type="button"
          className="btn btn-aqua-outline"
          onClick={() => navigate('/technician/work-orders')}
        >
          Back to My Work Orders
        </button>
      </div>
    );
  }

  const issue = workOrder?.issue || {};
  const reporterPhoto = issue.media?.[0]?.fileUrl || issue.imageUrl;

  return (
    <div className="d-flex flex-column gap-4">
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
        <button
          type="button"
          className="btn btn-sm btn-aqua-outline d-inline-flex align-items-center gap-1"
          onClick={() => navigate('/technician/work-orders')}
        >
          <ArrowLeft size={15} />
          Back to Work Orders
        </button>

        {workOrder?.status !== 'RESOLVED' && (
          <div className="d-flex flex-wrap gap-2">
            <button
              type="button"
              className="btn btn-sm btn-aqua-outline d-inline-flex align-items-center gap-1"
              onClick={() => navigate(`/technician/work-orders/${workOrder.id}/progress`)}
            >
              <Wrench size={15} />
              Update Progress
            </button>
            <button
              type="button"
              className="btn btn-sm btn-aqua d-inline-flex align-items-center gap-1"
              onClick={() => navigate(`/technician/work-orders/${workOrder.id}/resolve`)}
            >
              <CheckCircle2 size={15} />
              Submit Resolution
            </button>
          </div>
        )}
      </div>

      <div className="row g-4">
        <div className="col-lg-7 d-flex flex-column gap-4">
          <div className="aqua-card p-3 p-md-4">
            <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
              <div>
                <span className="text-info fw-bold small">
                  WORK ORDER #{workOrder.id} · COMPLAINT #{issue.id || workOrder.issueId}
                </span>
                <h4 className="mb-0 mt-1 fw-bold">{issue.category || 'Water Issue'}</h4>
              </div>
              <div className="d-flex gap-2">
                <PriorityBadge priority={issue.priority} />
                <StatusBadge status={workOrder.status} />
              </div>
            </div>

            <p className="text-light">{issue.description}</p>

            <div className="row g-3 small">
              <div className="col-sm-6">
                <div className="aqua-surface p-2 px-3">
                  <div className="aqua-text-muted">Assigned By</div>
                  <div className="text-white fw-medium">
                    {workOrder.assignedByName || `Coordinator #${workOrder.assignedBy}`}
                  </div>
                </div>
              </div>
              <div className="col-sm-6">
                <div className="aqua-surface p-2 px-3">
                  <div className="aqua-text-muted">Target Due Date</div>
                  <div className="text-white fw-medium">{formatDateTime(workOrder.dueAt)}</div>
                </div>
              </div>
              <div className="col-12">
                <div className="aqua-surface p-2 px-3">
                  <div className="aqua-text-muted">Site Address &amp; Coordinates</div>
                  <div className="text-white fw-medium d-flex align-items-center gap-1 mt-1">
                    <MapPin size={14} className="text-info flex-shrink-0" />
                    <span>{issue.address}</span>
                  </div>
                  <div className="aqua-text-muted mt-1">
                    Lat: {formatCoordinate(issue.latitude)} | Lng: {formatCoordinate(issue.longitude)}
                  </div>
                </div>
              </div>
            </div>

            {issue.resolution && (
              <div className="aqua-surface p-3 mt-3">
                <div className="small fw-semibold text-success mb-1">
                  Submitted Repair Resolution
                </div>
                <p className="small text-white mb-1">{issue.resolution.repairNotes}</p>
                <div className="small aqua-text-muted mb-2">
                  Completed At: {formatDateTime(issue.resolution.resolvedAt)}
                </div>
                {issue.resolution.evidenceUrl && (
                  <img
                    src={issue.resolution.evidenceUrl}
                    alt="After repair evidence"
                    className="img-fluid rounded-3"
                    style={{ maxHeight: 220 }}
                  />
                )}
              </div>
            )}
          </div>

          <IssueTimeline
            currentStatus={workOrder.status}
            events={issue.events || []}
          />
        </div>

        <div className="col-lg-5 d-flex flex-column gap-4">
          <div className="aqua-card p-3">
            <h6 className="fw-semibold mb-3">Reporter Photograph</h6>
            {reporterPhoto ? (
              <img
                src={reporterPhoto}
                alt="Reported leak"
                className="img-fluid rounded-3 w-100 object-fit-cover"
                style={{ maxHeight: 250 }}
              />
            ) : (
              <div className="aqua-surface p-4 text-center small aqua-text-muted">
                No photograph provided by reporter.
              </div>
            )}
          </div>

          <div className="aqua-card p-3">
            <h6 className="fw-semibold mb-3">Site Map Location</h6>
            <MapComponent
              mode="single"
              latitude={issue.latitude}
              longitude={issue.longitude}
              height="260px"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
