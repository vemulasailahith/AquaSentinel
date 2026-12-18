import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Link2, RotateCcw, UserPlus } from 'lucide-react';
import IssueTimeline from '../../components/IssueTimeline';
import LoadingSpinner from '../../components/LoadingSpinner';
import MapComponent from '../../components/MapComponent';
import PriorityBadge from '../../components/PriorityBadge';
import StatusBadge from '../../components/StatusBadge';
import { useAuth } from '../../hooks/useAuth';
import { getIssueById, reopenIssue } from '../../services/issueService';
import { formatCoordinate, formatDateTime } from '../../utils/formatters';

export default function CoordinatorIssueDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [issue, setIssue] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reopening, setReopening] = useState(false);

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

  const handleReopen = async () => {
    setReopening(true);
    setError('');
    try {
      await reopenIssue(id, {
        reason: 'Reopened by service coordinator for follow-up inspection.',
        actorId: user?.id,
        actorName: `${user?.name} (Coordinator)`,
      });
      await loadIssue();
    } catch (err) {
      setError(err.message || 'Failed to reopen issue.');
    } finally {
      setReopening(false);
    }
  };

  if (loading) return <LoadingSpinner message="Loading complaint inspection..." />;

  if (error && !issue) {
    return (
      <div className="aqua-card p-4">
        <div className="alert alert-danger mb-3">{error}</div>
        <button
          type="button"
          className="btn btn-aqua-outline"
          onClick={() => navigate('/coordinator/issues')}
        >
          Back to All Issues
        </button>
      </div>
    );
  }

  return (
    <div className="d-flex flex-column gap-4">
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
        <button
          type="button"
          className="btn btn-sm btn-aqua-outline d-inline-flex align-items-center gap-1"
          onClick={() => navigate('/coordinator/issues')}
        >
          <ArrowLeft size={15} />
          Back to All Issues
        </button>

        <div className="d-flex flex-wrap gap-2">
          <button
            type="button"
            className="btn btn-sm btn-aqua-outline"
            onClick={() => navigate('/coordinator/triage')}
          >
            Open Triage Board
          </button>
          {issue?.status !== 'DUPLICATE' && issue?.status !== 'RESOLVED' && (
            <button
              type="button"
              className="btn btn-sm btn-aqua d-inline-flex align-items-center gap-1"
              onClick={() => navigate(`/coordinator/issues/${issue.id}/assign`)}
            >
              <UserPlus size={15} />
              {issue?.workOrder ? 'Reassign Technician' : 'Assign Technician'}
            </button>
          )}
          {issue?.status === 'RESOLVED' && (
            <button
              type="button"
              disabled={reopening}
              className="btn btn-sm btn-outline-warning d-inline-flex align-items-center gap-1"
              onClick={handleReopen}
            >
              <RotateCcw size={15} />
              {reopening ? 'Reopening...' : 'Reopen Issue'}
            </button>
          )}
        </div>
      </div>

      {error && <div className="alert alert-danger py-2 small mb-0">{error}</div>}

      {issue?.duplicateOfIssueId && (
        <div className="alert alert-info py-2 small mb-0 d-flex align-items-center justify-content-between">
          <span className="d-flex align-items-center gap-2">
            <Link2 size={16} />
            Duplicate of canonical complaint #{issue.duplicateOfIssueId}.
          </span>
          <Link to={`/coordinator/issues/${issue.duplicateOfIssueId}`} className="fw-semibold">
            Open Canonical #{issue.duplicateOfIssueId}
          </Link>
        </div>
      )}

      <div className="row g-4">
        <div className="col-lg-7 d-flex flex-column gap-4">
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
            <p className="text-light">{issue.description}</p>
            <div className="row g-2 small">
              <div className="col-sm-6">
                <div className="aqua-surface p-2 px-3">
                  <div className="aqua-text-muted">Reporter</div>
                  <div className="text-white fw-medium">{issue.reporterName || `User #${issue.reporterId}`}</div>
                </div>
              </div>
              <div className="col-sm-6">
                <div className="aqua-surface p-2 px-3">
                  <div className="aqua-text-muted">Observed At</div>
                  <div className="text-white fw-medium">{formatDateTime(issue.observedAt)}</div>
                </div>
              </div>
              <div className="col-12">
                <div className="aqua-surface p-2 px-3">
                  <div className="aqua-text-muted">Address &amp; Coordinates</div>
                  <div className="text-white fw-medium">{issue.address}</div>
                  <div className="aqua-text-muted">
                    {formatCoordinate(issue.latitude)}, {formatCoordinate(issue.longitude)}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {issue.duplicateReports?.length > 0 && (
            <div className="aqua-card p-3">
              <h6 className="fw-semibold mb-2">Linked Duplicate Reports ({issue.duplicateReports.length})</h6>
              <div className="d-flex flex-wrap gap-2">
                {issue.duplicateReports.map((dup) => (
                  <Link
                    key={dup.id}
                    to={`/coordinator/issues/${dup.id}`}
                    className="btn btn-sm btn-aqua-outline"
                  >
                    #{dup.id} — {dup.reporterName || 'Reporter'}
                  </Link>
                ))}
              </div>
            </div>
          )}

          <IssueTimeline
            currentStatus={issue.status}
            events={issue.events || []}
            reopenCount={issue.reopenCount || 0}
          />
        </div>

        <div className="col-lg-5 d-flex flex-column gap-4">
          <div className="aqua-card p-3">
            <h6 className="fw-semibold mb-3">Reporter Photograph</h6>
            {issue.media?.[0]?.fileUrl ? (
              <img
                src={issue.media[0].fileUrl}
                alt={`Complaint #${issue.id}`}
                className="img-fluid rounded-3 w-100 object-fit-cover"
                style={{ maxHeight: 260 }}
              />
            ) : (
              <div className="aqua-surface p-4 text-center small aqua-text-muted">
                No photograph attached.
              </div>
            )}
          </div>

          <div className="aqua-card p-3">
            <h6 className="fw-semibold mb-3">Complaint Location</h6>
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
