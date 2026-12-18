import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  Link2,
  MapPin,
  MessageSquarePlus,
  RotateCcw,
  Star,
  UserCheck,
} from 'lucide-react';
import IssueTimeline from '../../components/IssueTimeline';
import LoadingSpinner from '../../components/LoadingSpinner';
import MapComponent from '../../components/MapComponent';
import PriorityBadge from '../../components/PriorityBadge';
import StatusBadge from '../../components/StatusBadge';
import { useAuth } from '../../hooks/useAuth';
import { getIssueById, reopenIssue } from '../../services/issueService';
import { formatCoordinate, formatDateTime } from '../../utils/formatters';

export default function IssueDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();

  const [issue, setIssue] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reopenReason, setReopenReason] = useState('');
  const [showReopenBox, setShowReopenBox] = useState(false);
  const [reopening, setReopening] = useState(false);
  const [actionMessage, setActionMessage] = useState(
    location.state?.justCreated ? 'Your water-loss report was submitted successfully.' : ''
  );

  const loadIssue = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await getIssueById(id);
      setIssue(data);
    } catch (err) {
      setError(err.message || 'Unable to load complaint details.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadIssue();
  }, [loadIssue]);

  const handleReopen = async (e) => {
    e.preventDefault();
    if (!reopenReason.trim()) return;
    setReopening(true);
    setError('');
    try {
      await reopenIssue(id, {
        reason: reopenReason.trim(),
        actorId: user?.id,
        actorName: `${user?.name} (Reporter)`,
      });
      setReopenReason('');
      setShowReopenBox(false);
      setActionMessage('Issue has been reopened and previous history preserved.');
      await loadIssue();
    } catch (err) {
      setError(err.message || 'Unable to reopen this complaint.');
    } finally {
      setReopening(false);
    }
  };

  if (loading) return <LoadingSpinner message="Loading complaint details..." />;

  if (error && !issue) {
    return (
      <div className="aqua-card p-4">
        <div className="alert alert-danger mb-3">{error}</div>
        <button
          type="button"
          className="btn btn-aqua-outline"
          onClick={() => navigate('/reporter/issues')}
        >
          Back to My Issues
        </button>
      </div>
    );
  }

  const submittedPhoto = issue?.media?.[0]?.fileUrl || issue?.imageUrl;

  return (
    <div className="d-flex flex-column gap-4">
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
        <button
          type="button"
          className="btn btn-sm btn-aqua-outline d-inline-flex align-items-center gap-1"
          onClick={() => navigate('/reporter/issues')}
        >
          <ArrowLeft size={15} />
          Back to My Issues
        </button>

        <div className="d-flex flex-wrap gap-2">
          {issue?.status === 'RESOLVED' && !issue?.feedback && (
            <button
              type="button"
              className="btn btn-sm btn-aqua d-inline-flex align-items-center gap-1"
              onClick={() => navigate(`/reporter/issues/${issue.id}/feedback`)}
            >
              <MessageSquarePlus size={15} />
              Give Feedback
            </button>
          )}
          {issue?.status === 'RESOLVED' && (
            <button
              type="button"
              className="btn btn-sm btn-outline-warning d-inline-flex align-items-center gap-1"
              onClick={() => setShowReopenBox((prev) => !prev)}
            >
              <RotateCcw size={15} />
              Reopen Issue
            </button>
          )}
        </div>
      </div>

      {actionMessage && <div className="alert alert-success py-2 small mb-0">{actionMessage}</div>}
      {error && <div className="alert alert-danger py-2 small mb-0">{error}</div>}

      {/* Duplicate notice linking reporter to canonical issue */}
      {issue?.duplicateOfIssueId && (
        <div className="alert alert-info py-2 px-3 small mb-0 d-flex flex-wrap align-items-center justify-content-between gap-2">
          <div className="d-flex align-items-center gap-2">
            <Link2 size={16} />
            <span>
              This complaint was linked to canonical complaint{' '}
              <strong>#{issue.duplicateOfIssueId}</strong> so repairs are tracked under one work order.
            </span>
          </div>
          <Link to={`/reporter/issues/${issue.duplicateOfIssueId}`} className="fw-semibold">
            View Canonical Issue #{issue.duplicateOfIssueId}
          </Link>
        </div>
      )}

      {showReopenBox && (
        <form onSubmit={handleReopen} className="aqua-card p-3">
          <label htmlFor="reopenReason" className="form-label fw-semibold text-white">
            Why are you reopening this resolved issue?
          </label>
          <textarea
            id="reopenReason"
            rows={2}
            className="form-control mb-2"
            placeholder="e.g. Water started leaking again from the same joint."
            value={reopenReason}
            onChange={(e) => setReopenReason(e.target.value)}
            required
          />
          <div className="d-flex justify-content-end gap-2">
            <button
              type="button"
              className="btn btn-sm btn-aqua-outline"
              onClick={() => setShowReopenBox(false)}
            >
              Cancel
            </button>
            <button type="submit" disabled={reopening} className="btn btn-sm btn-warning">
              {reopening ? 'Reopening...' : 'Confirm Reopen'}
            </button>
          </div>
        </form>
      )}

      <div className="row g-4">
        <div className="col-lg-7 d-flex flex-column gap-4">
          {/* Complaint Overview */}
          <div className="aqua-card p-3 p-md-4">
            <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
              <div>
                <span className="text-info fw-bold small">COMPLAINT #{issue.id}</span>
                <h4 className="mb-0 mt-1 fw-bold">{issue.category}</h4>
              </div>
              <div className="d-flex gap-2">
                <PriorityBadge priority={issue.priority} />
                <StatusBadge status={issue.status} />
              </div>
            </div>

            <p className="text-light mb-3">{issue.description}</p>

            <div className="row g-3 small">
              <div className="col-sm-6">
                <div className="aqua-surface p-2 px-3">
                  <div className="aqua-text-muted">Observed At</div>
                  <div className="text-white fw-medium d-flex align-items-center gap-1 mt-1">
                    <Calendar size={14} className="text-info" />
                    {formatDateTime(issue.observedAt)}
                  </div>
                </div>
              </div>
              <div className="col-sm-6">
                <div className="aqua-surface p-2 px-3">
                  <div className="aqua-text-muted">Submitted At</div>
                  <div className="text-white fw-medium mt-1">
                    {formatDateTime(issue.createdAt)}
                  </div>
                </div>
              </div>
              <div className="col-12">
                <div className="aqua-surface p-2 px-3">
                  <div className="aqua-text-muted">Address &amp; Coordinates</div>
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
          </div>

          {/* Technician Assignment & Resolution Info */}
          {issue.workOrder && (
            <div className="aqua-card p-3 p-md-4">
              <h6 className="fw-semibold mb-3 d-flex align-items-center gap-2">
                <UserCheck size={17} className="text-info" />
                Technician Assignment
              </h6>
              <div className="row g-3 small">
                <div className="col-sm-4">
                  <div className="aqua-text-muted">Assigned Technician</div>
                  <div className="text-white fw-semibold">
                    {issue.workOrder.technicianName || `Tech #${issue.workOrder.technicianId}`}
                  </div>
                </div>
                <div className="col-sm-4">
                  <div className="aqua-text-muted">Work Order Status</div>
                  <div className="mt-1">
                    <StatusBadge status={issue.workOrder.status} />
                  </div>
                </div>
                <div className="col-sm-4">
                  <div className="aqua-text-muted">Target Completion</div>
                  <div className="text-white fw-medium">
                    {formatDateTime(issue.workOrder.dueAt)}
                  </div>
                </div>
              </div>

              {issue.resolution && (
                <div className="aqua-surface p-3 mt-3">
                  <div className="small fw-semibold text-success mb-1">
                    Repair Resolution Details
                  </div>
                  <p className="small text-white mb-2">{issue.resolution.repairNotes}</p>
                  <div className="small aqua-text-muted mb-2">
                    Completed: {formatDateTime(issue.resolution.resolvedAt)}
                  </div>
                  {issue.resolution.evidenceUrl && (
                    <img
                      src={issue.resolution.evidenceUrl}
                      alt="After-repair evidence"
                      className="img-fluid rounded-3 border"
                      style={{ maxHeight: 220 }}
                    />
                  )}
                </div>
              )}
            </div>
          )}

          {/* Feedback Display if already submitted */}
          {issue.feedback && (
            <div className="aqua-card p-3 p-md-4">
              <h6 className="fw-semibold mb-2">Your Submitted Feedback</h6>
              <div className="d-flex align-items-center gap-1 text-warning mb-1">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star
                    key={i}
                    size={16}
                    fill={i < issue.feedback.rating ? 'currentColor' : 'none'}
                  />
                ))}
                <span className="small text-white ms-2">{issue.feedback.rating}/5</span>
              </div>
              {issue.feedback.comment && (
                <p className="small aqua-text-muted mb-0">{issue.feedback.comment}</p>
              )}
            </div>
          )}

          {/* Full Timeline */}
          <IssueTimeline
            currentStatus={issue.status}
            events={issue.events || []}
            reopenCount={issue.reopenCount || 0}
          />
        </div>

        {/* Right column: Photo + Map */}
        <div className="col-lg-5 d-flex flex-column gap-4">
          <div className="aqua-card p-3">
            <h6 className="fw-semibold mb-3">Submitted Photograph</h6>
            {submittedPhoto ? (
              <img
                src={submittedPhoto}
                alt={`Complaint #${issue.id}`}
                className="img-fluid rounded-3 w-100 object-fit-cover"
                style={{ maxHeight: 280 }}
              />
            ) : (
              <div className="aqua-surface p-4 text-center small aqua-text-muted">
                No photograph was attached to this report.
              </div>
            )}
          </div>

          <div className="aqua-card p-3">
            <h6 className="fw-semibold mb-3">Reported Location</h6>
            <MapComponent
              mode="single"
              latitude={issue.latitude}
              longitude={issue.longitude}
              height="280px"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
