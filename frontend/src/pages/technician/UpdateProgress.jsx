import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Save } from 'lucide-react';
import LoadingSpinner from '../../components/LoadingSpinner';
import StatusBadge from '../../components/StatusBadge';
import { useAuth } from '../../hooks/useAuth';
import { getWorkOrderById, updateWorkOrderStatus } from '../../services/workOrderService';
import { TECHNICIAN_PROGRESS_STATUSES } from '../../utils/constants';
import { formatStatusLabel } from '../../utils/formatters';

export default function UpdateProgress() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [workOrder, setWorkOrder] = useState(null);
  const [status, setStatus] = useState('ACCEPTED');
  const [note, setNote] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const data = await getWorkOrderById(id, user?.id);
        if (!active) return;
        setWorkOrder(data);
        if (TECHNICIAN_PROGRESS_STATUSES.includes(data.status)) {
          setStatus(data.status);
        } else {
          setStatus('ACCEPTED');
        }
      } catch (err) {
        if (active) setError(err.message || 'Unable to load work order.');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [id, user?.id]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    // Require completion evidence + repair notes via SubmitResolution before closing as RESOLVED
    if (status === 'RESOLVED') {
      navigate(`/technician/work-orders/${id}/resolve`);
      return;
    }

    setSaving(true);
    try {
      await updateWorkOrderStatus(id, {
        status,
        note: note.trim() || undefined,
        actorId: user?.id,
        actorName: user?.name,
      });
      navigate(`/technician/work-orders/${id}`);
    } catch (err) {
      setError(err.message || 'Unable to update work order progress.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingSpinner message="Loading progress form..." />;

  return (
    <div className="row justify-content-center">
      <div className="col-lg-7">
        <button
          type="button"
          className="btn btn-sm btn-aqua-outline mb-3 d-inline-flex align-items-center gap-1"
          onClick={() => navigate(`/technician/work-orders/${id}`)}
        >
          <ArrowLeft size={15} />
          Back to Work Order #{id}
        </button>

        <div className="aqua-card p-4">
          <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
            <div>
              <h4 className="fw-bold mb-1">Update Work Order Progress</h4>
              <div className="small aqua-text-muted">
                Work Order #{id} — {workOrder?.issue?.category}
              </div>
            </div>
            {workOrder && <StatusBadge status={workOrder.status} />}
          </div>

          {error && <div className="alert alert-danger py-2 small">{error}</div>}

          <form onSubmit={handleSubmit} className="d-flex flex-column gap-3">
            <div>
              <label className="form-label fw-medium text-white">
                Select Progress Status
              </label>
              <div className="row g-2">
                {TECHNICIAN_PROGRESS_STATUSES.map((st) => (
                  <div key={st} className="col-6">
                    <button
                      type="button"
                      onClick={() => setStatus(st)}
                      className={`btn w-100 py-2 text-start px-3 ${
                        status === st ? 'btn-aqua' : 'btn-aqua-outline'
                      }`}
                    >
                      <div className="fw-semibold small">{st}</div>
                      <div style={{ fontSize: '0.72rem', opacity: 0.85 }}>
                        {formatStatusLabel(st)}
                      </div>
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {status === 'RESOLVED' ? (
              <div className="alert alert-info small mb-0">
                Marking a job as <strong>RESOLVED</strong> requires repair notes, completion time, and after-repair photo evidence. Click below to complete the Resolution Submission form.
              </div>
            ) : (
              <div>
                <label htmlFor="progressNote" className="form-label fw-medium text-white">
                  Field Update Note <span className="aqua-text-muted small">(Optional)</span>
                </label>
                <textarea
                  id="progressNote"
                  rows={3}
                  className="form-control"
                  placeholder="Describe inspection findings, isolated valves, or parts needed..."
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                />
              </div>
            )}

            <div className="d-flex justify-content-end gap-2 mt-2">
              <button
                type="button"
                className="btn btn-aqua-outline"
                onClick={() => navigate(`/technician/work-orders/${id}`)}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="btn btn-aqua px-4 d-inline-flex align-items-center gap-2"
              >
                {status === 'RESOLVED' ? <CheckCircle2 size={16} /> : <Save size={16} />}
                {saving
                  ? 'Updating...'
                  : status === 'RESOLVED'
                  ? 'Continue to Resolution Form'
                  : 'Save Progress Update'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
