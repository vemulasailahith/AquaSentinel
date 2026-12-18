import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, UserCheck } from 'lucide-react';
import LoadingSpinner from '../../components/LoadingSpinner';
import PriorityBadge from '../../components/PriorityBadge';
import StatusBadge from '../../components/StatusBadge';
import { useAuth } from '../../hooks/useAuth';
import {
  assignTechnician,
  getIssueById,
  getTechnicians,
} from '../../services/issueService';
import { toLocalDateTimeInputValue } from '../../utils/formatters';

export default function AssignTechnician() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [issue, setIssue] = useState(null);
  const [technicians, setTechnicians] = useState([]);
  const [technicianId, setTechnicianId] = useState('');
  const [dueAt, setDueAt] = useState(() =>
    toLocalDateTimeInputValue(new Date(Date.now() + 24 * 60 * 60 * 1000))
  );
  const [note, setNote] = useState('');

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [issueData, techData] = await Promise.all([
          getIssueById(id),
          getTechnicians(),
        ]);
        if (!active) return;
        setIssue(issueData);
        const techList = Array.isArray(techData) ? techData : techData?.content || [];
        setTechnicians(techList);
        if (issueData?.workOrder?.technicianId) {
          setTechnicianId(String(issueData.workOrder.technicianId));
        } else if (techList[0]?.id) {
          setTechnicianId(String(techList[0].id));
        }
      } catch (err) {
        if (active) setError(err.message || 'Unable to load assignment details.');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [id]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!technicianId) {
      setError('Please select a field technician.');
      return;
    }
    if (!dueAt) {
      setError('Please select a target completion date and time.');
      return;
    }

    setSubmitting(true);
    try {
      await assignTechnician(id, {
        technicianId: Number(technicianId),
        dueAt: new Date(dueAt).toISOString(),
        assignedBy: user?.id,
        assignedByName: user?.name,
        note: note.trim() || undefined,
      });
      navigate(`/coordinator/issues/${id}`);
    } catch (err) {
      setError(err.message || 'Unable to assign technician.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingSpinner message="Loading technician roster..." />;

  return (
    <div className="row justify-content-center">
      <div className="col-lg-8">
        <button
          type="button"
          className="btn btn-sm btn-aqua-outline mb-3 d-inline-flex align-items-center gap-1"
          onClick={() => navigate(`/coordinator/issues/${id}`)}
        >
          <ArrowLeft size={15} />
          Back to Complaint #{id}
        </button>

        <div className="aqua-card p-4">
          <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
            <div>
              <h4 className="fw-bold mb-1">Assign Field Technician</h4>
              <div className="small aqua-text-muted">
                Complaint #{id} — {issue?.category} ({issue?.address})
              </div>
            </div>
            {issue && (
              <div className="d-flex gap-2">
                <PriorityBadge priority={issue.priority} />
                <StatusBadge status={issue.status} />
              </div>
            )}
          </div>

          {error && <div className="alert alert-danger py-2 small">{error}</div>}

          <form onSubmit={handleSubmit} className="d-flex flex-column gap-3">
            <div>
              <label htmlFor="techSelect" className="form-label fw-medium text-white">
                Select Technician <span className="text-danger">*</span>
              </label>
              <select
                id="techSelect"
                className="form-select"
                value={technicianId}
                onChange={(e) => setTechnicianId(e.target.value)}
                required
              >
                <option value="">-- Choose Technician --</option>
                {technicians.map((tech) => (
                  <option key={tech.id} value={tech.id}>
                    {tech.name} — Active Workload: {tech.activeWorkload ?? 0} | Completed:{' '}
                    {tech.completedCount ?? 0}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="dueAtInput" className="form-label fw-medium text-white">
                Target Completion Date &amp; Time <span className="text-danger">*</span>
              </label>
              <input
                id="dueAtInput"
                type="datetime-local"
                className="form-control"
                value={dueAt}
                onChange={(e) => setDueAt(e.target.value)}
                required
              />
            </div>

            <div>
              <label htmlFor="assignNote" className="form-label fw-medium text-white">
                Dispatch Note <span className="aqua-text-muted small">(Optional)</span>
              </label>
              <textarea
                id="assignNote"
                rows={3}
                className="form-control"
                placeholder="Instructions for field technician (valve location, access notes, safety gear)..."
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            </div>

            <div className="d-flex justify-content-end gap-2 mt-2">
              <button
                type="button"
                className="btn btn-aqua-outline"
                onClick={() => navigate(`/coordinator/issues/${id}`)}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="btn btn-aqua px-4 d-inline-flex align-items-center gap-2"
              >
                <UserCheck size={16} />
                {submitting ? 'Assigning...' : 'Confirm Assignment'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
