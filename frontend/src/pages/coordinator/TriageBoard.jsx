import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, Link2, UserPlus } from 'lucide-react';
import LoadingSpinner from '../../components/LoadingSpinner';
import MapComponent from '../../components/MapComponent';
import PriorityBadge from '../../components/PriorityBadge';
import StatusBadge from '../../components/StatusBadge';
import { useAuth } from '../../hooks/useAuth';
import { getIssues, triageIssue } from '../../services/issueService';
import { PRIORITY_LEVELS } from '../../utils/constants';
import { formatDateTime } from '../../utils/formatters';

export default function TriageBoard() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [issues, setIssues] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [queueFilter, setQueueFilter] = useState('NEEDS_TRIAGE');

  const [priority, setPriority] = useState('MEDIUM');
  const [isDuplicate, setIsDuplicate] = useState(false);
  const [duplicateOfIssueId, setDuplicateOfIssueId] = useState('');
  const [triageNote, setTriageNote] = useState('');

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadIssues = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getIssues();
      const list = res?.content || [];
      setIssues(list);
      if (list.length > 0 && !selectedId) {
        const firstOpen = list.find((i) => i.status === 'OPEN' || i.status === 'REOPENED') || list[0];
        setSelectedId(firstOpen.id);
      }
    } catch (err) {
      setError(err.message || 'Unable to load triage queue.');
    } finally {
      setLoading(false);
    }
  }, [selectedId]);

  useEffect(() => {
    loadIssues();
  }, [loadIssues]);

  const queueItems = issues.filter((i) => {
    if (queueFilter === 'NEEDS_TRIAGE') {
      return i.status === 'OPEN' || i.status === 'REOPENED';
    }
    return true;
  });

  const selectedIssue =
    issues.find((i) => i.id === selectedId) || queueItems[0] || null;

  useEffect(() => {
    if (!selectedIssue) return;
    setPriority(selectedIssue.priority || 'MEDIUM');
    setIsDuplicate(Boolean(selectedIssue.duplicateOfIssueId));
    setDuplicateOfIssueId(
      selectedIssue.duplicateOfIssueId ? String(selectedIssue.duplicateOfIssueId) : ''
    );
    setTriageNote('');
    setSuccess('');
    setError('');
  }, [selectedIssue?.id]);

  const canonicalCandidates = issues.filter(
    (i) =>
      selectedIssue &&
      i.id !== selectedIssue.id &&
      i.status !== 'DUPLICATE' &&
      !i.duplicateOfIssueId
  );

  const handleSaveTriage = async (e) => {
    e.preventDefault();
    if (!selectedIssue) return;

    setError('');
    setSuccess('');

    if (isDuplicate && !duplicateOfIssueId) {
      setError('Please choose the canonical complaint to link this duplicate to.');
      return;
    }

    setSaving(true);
    try {
      await triageIssue(selectedIssue.id, {
        priority,
        duplicateOfIssueId: isDuplicate ? Number(duplicateOfIssueId) : null,
        note: triageNote.trim() || undefined,
        actorId: user?.id,
        actorName: user?.name,
      });
      setSuccess(`Triage saved for Complaint #${selectedIssue.id}.`);
      await loadIssues();
    } catch (err) {
      setError(err.message || 'Unable to update triage details.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingSpinner message="Loading triage board..." />;

  return (
    <div className="row g-4">
      {/* Left Queue */}
      <div className="col-lg-5 d-flex flex-column gap-3">
        <div className="aqua-card p-3">
          <div className="d-flex align-items-center justify-content-between gap-2 mb-3">
            <h6 className="mb-0 fw-semibold">Triage Queue</h6>
            <select
              className="form-select form-select-sm w-auto"
              value={queueFilter}
              onChange={(e) => setQueueFilter(e.target.value)}
            >
              <option value="NEEDS_TRIAGE">Needs Triage (Open/Reopened)</option>
              <option value="ALL">All Complaints</option>
            </select>
          </div>

          {queueItems.length === 0 ? (
            <div className="small aqua-text-muted py-4 text-center">
              No complaints currently awaiting triage.
            </div>
          ) : (
            <div className="d-flex flex-column gap-2" style={{ maxHeight: 580, overflowY: 'auto' }}>
              {queueItems.map((item) => {
                const active = selectedIssue?.id === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedId(item.id)}
                    className="text-start btn p-3 rounded-3 border w-100"
                    style={{
                      backgroundColor: active
                        ? 'rgba(6, 182, 212, 0.14)'
                        : 'rgba(14, 23, 41, 0.6)',
                      borderColor: active ? '#22d3ee' : 'var(--aqua-border)',
                    }}
                  >
                    <div className="d-flex align-items-center justify-content-between gap-2 mb-1">
                      <span className="fw-bold text-info small">#{item.id}</span>
                      <div className="d-flex gap-1">
                        <PriorityBadge priority={item.priority} />
                        <StatusBadge status={item.status} />
                      </div>
                    </div>
                    <div className="fw-semibold text-white small">{item.category}</div>
                    <div className="small aqua-text-muted text-truncate">{item.address}</div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Right Inspection & Triage Form */}
      <div className="col-lg-7">
        {!selectedIssue ? (
          <div className="aqua-card p-4 text-center aqua-text-muted">
            Select a complaint from the queue to review and triage.
          </div>
        ) : (
          <div className="aqua-card p-3 p-md-4 d-flex flex-column gap-4">
            <div className="d-flex flex-wrap align-items-start justify-content-between gap-2">
              <div>
                <span className="small fw-bold text-info">REVIEWING #{selectedIssue.id}</span>
                <h4 className="mb-1 fw-bold">{selectedIssue.category}</h4>
                <div className="small aqua-text-muted">
                  Reported by {selectedIssue.reporterName || 'Citizen'} on{' '}
                  {formatDateTime(selectedIssue.createdAt)}
                </div>
              </div>
              <div className="d-flex gap-2">
                <PriorityBadge priority={selectedIssue.priority} />
                <StatusBadge status={selectedIssue.status} />
              </div>
            </div>

            {error && <div className="alert alert-danger py-2 small mb-0">{error}</div>}
            {success && <div className="alert alert-success py-2 small mb-0">{success}</div>}

            <div>
              <h6 className="small text-uppercase aqua-text-muted fw-semibold">Description</h6>
              <p className="mb-0 text-light">{selectedIssue.description}</p>
            </div>

            <div className="row g-3">
              <div className="col-md-6">
                <h6 className="small text-uppercase aqua-text-muted fw-semibold">Submitted Photo</h6>
                {selectedIssue.media?.[0]?.fileUrl ? (
                  <img
                    src={selectedIssue.media[0].fileUrl}
                    alt={`Complaint #${selectedIssue.id}`}
                    className="img-fluid rounded-3 w-100 object-fit-cover"
                    style={{ height: 200 }}
                  />
                ) : (
                  <div className="aqua-surface p-4 text-center small aqua-text-muted" style={{ height: 200 }}>
                    No photo submitted
                  </div>
                )}
              </div>
              <div className="col-md-6">
                <h6 className="small text-uppercase aqua-text-muted fw-semibold">
                  Location ({selectedIssue.address})
                </h6>
                <MapComponent
                  mode="single"
                  latitude={selectedIssue.latitude}
                  longitude={selectedIssue.longitude}
                  height="200px"
                />
              </div>
            </div>

            <form onSubmit={handleSaveTriage} className="aqua-surface p-3 d-flex flex-column gap-3">
              <h6 className="mb-0 fw-semibold">Validation, Priority &amp; Duplicate Check</h6>

              <div className="row g-3">
                <div className="col-md-6">
                  <label htmlFor="triagePriority" className="form-label small fw-medium text-white">
                    Assign Priority
                  </label>
                  <select
                    id="triagePriority"
                    className="form-select"
                    value={priority}
                    onChange={(e) => setPriority(e.target.value)}
                  >
                    {PRIORITY_LEVELS.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="col-md-6 d-flex align-items-end">
                  <div className="form-check form-switch mb-2">
                    <input
                      id="duplicateSwitch"
                      type="checkbox"
                      className="form-check-input"
                      checked={isDuplicate}
                      onChange={(e) => setIsDuplicate(e.target.checked)}
                    />
                    <label htmlFor="duplicateSwitch" className="form-check-label small text-white">
                      Mark as Duplicate Report
                    </label>
                  </div>
                </div>
              </div>

              {isDuplicate && (
                <div>
                  <label htmlFor="canonicalSelect" className="form-label small fw-medium text-white">
                    Link to Canonical Complaint
                  </label>
                  <select
                    id="canonicalSelect"
                    className="form-select"
                    value={duplicateOfIssueId}
                    onChange={(e) => setDuplicateOfIssueId(e.target.value)}
                  >
                    <option value="">-- Select Canonical Issue --</option>
                    {canonicalCandidates.map((cand) => (
                      <option key={cand.id} value={cand.id}>
                        #{cand.id} — {cand.category} ({cand.address})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label htmlFor="triageNote" className="form-label small fw-medium text-white">
                  Validation / Clarification Note <span className="aqua-text-muted">(Optional)</span>
                </label>
                <input
                  id="triageNote"
                  type="text"
                  className="form-control"
                  placeholder="e.g. Verified continuous flow; prioritized for immediate dispatch."
                  value={triageNote}
                  onChange={(e) => setTriageNote(e.target.value)}
                />
              </div>

              <div className="d-flex flex-wrap justify-content-between gap-2 pt-1">
                <button
                  type="submit"
                  disabled={saving}
                  className="btn btn-aqua d-inline-flex align-items-center gap-2"
                >
                  {isDuplicate ? <Link2 size={16} /> : <CheckCircle2 size={16} />}
                  {saving ? 'Saving Triage...' : isDuplicate ? 'Link Duplicate' : 'Save Triage'}
                </button>

                {!isDuplicate && (
                  <button
                    type="button"
                    className="btn btn-aqua-outline d-inline-flex align-items-center gap-2"
                    onClick={() => navigate(`/coordinator/issues/${selectedIssue.id}/assign`)}
                  >
                    <UserPlus size={16} />
                    Assign Technician &amp; Due Date
                  </button>
                )}
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
