import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2 } from 'lucide-react';
import ImageUpload from '../../components/ImageUpload';
import LoadingSpinner from '../../components/LoadingSpinner';
import { useAuth } from '../../hooks/useAuth';
import {
  getWorkOrderById,
  submitWorkOrderResolution,
} from '../../services/workOrderService';
import { toLocalDateTimeInputValue } from '../../utils/formatters';
import { validateResolutionForm } from '../../utils/validators';

export default function SubmitResolution() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [workOrder, setWorkOrder] = useState(null);
  const [repairNotes, setRepairNotes] = useState('');
  const [resolvedAt, setResolvedAt] = useState(() => toLocalDateTimeInputValue());
  const [evidenceFile, setEvidenceFile] = useState(null);
  const [uploadProgress, setUploadProgress] = useState(0);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const data = await getWorkOrderById(id, user?.id);
        if (active) setWorkOrder(data);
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

    const errors = validateResolutionForm({ repairNotes, resolvedAt, evidenceFile });
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setSubmitting(true);
    setUploadProgress(0);
    try {
      await submitWorkOrderResolution(
        id,
        {
          repairNotes: repairNotes.trim(),
          resolvedAt: new Date(resolvedAt).toISOString(),
          actorId: user?.id,
          actorName: user?.name,
        },
        evidenceFile,
        setUploadProgress
      );
      navigate(`/technician/work-orders/${id}`);
    } catch (err) {
      setError(err.message || 'Failed to submit resolution evidence.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingSpinner message="Loading resolution form..." />;

  return (
    <div className="row justify-content-center">
      <div className="col-lg-8">
        <button
          type="button"
          className="btn btn-sm btn-aqua-outline mb-3 d-inline-flex align-items-center gap-1"
          onClick={() => navigate(`/technician/work-orders/${id}`)}
        >
          <ArrowLeft size={15} />
          Back to Work Order #{id}
        </button>

        <div className="aqua-card p-4">
          <h4 className="fw-bold mb-1">Submit Repair Resolution</h4>
          <p className="small aqua-text-muted mb-4">
            Work Order #{id} — {workOrder?.issue?.category} ({workOrder?.issue?.address})
          </p>

          {error && <div className="alert alert-danger py-2 small">{error}</div>}

          <form onSubmit={handleSubmit} noValidate className="d-flex flex-column gap-3">
            <div>
              <label htmlFor="repairNotes" className="form-label fw-medium text-white">
                Repair Notes <span className="text-danger">*</span>
              </label>
              <textarea
                id="repairNotes"
                rows={4}
                className="form-control"
                placeholder="Detail the root cause, parts replaced, valve testing, and verification of zero water loss..."
                value={repairNotes}
                onChange={(e) => {
                  setRepairNotes(e.target.value);
                  setFieldErrors((prev) => ({ ...prev, repairNotes: '' }));
                }}
                required
              />
              {fieldErrors.repairNotes && (
                <div className="text-danger small mt-1">{fieldErrors.repairNotes}</div>
              )}
            </div>

            <div>
              <label htmlFor="resolvedAt" className="form-label fw-medium text-white">
                Completion Timestamp <span className="text-danger">*</span>
              </label>
              <input
                id="resolvedAt"
                type="datetime-local"
                className="form-control"
                value={resolvedAt}
                onChange={(e) => {
                  setResolvedAt(e.target.value);
                  setFieldErrors((prev) => ({ ...prev, resolvedAt: '' }));
                }}
                required
              />
              {fieldErrors.resolvedAt && (
                <div className="text-danger small mt-1">{fieldErrors.resolvedAt}</div>
              )}
            </div>

            <ImageUpload
              label="After-Repair Photograph Evidence"
              helperText="Required completion photo (JPG, JPEG, PNG up to 5 MB)."
              file={evidenceFile}
              onFileChange={(f) => {
                setEvidenceFile(f);
                setFieldErrors((prev) => ({ ...prev, evidenceFile: '' }));
              }}
              uploadProgress={uploadProgress}
              required
              error={fieldErrors.evidenceFile}
            />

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
                disabled={submitting}
                className="btn btn-aqua px-4 d-inline-flex align-items-center gap-2"
              >
                <CheckCircle2 size={16} />
                {submitting ? 'Submitting Resolution...' : 'Submit Resolution'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
