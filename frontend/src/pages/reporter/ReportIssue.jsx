import { useCallback, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Crosshair, MapPin, Send } from 'lucide-react';
import ImageUpload from '../../components/ImageUpload';
import MapComponent from '../../components/MapComponent';
import { useAuth } from '../../hooks/useAuth';
import { useGeolocation } from '../../hooks/useGeolocation';
import { createIssue } from '../../services/issueService';
import {
  DEFAULT_MAP_CENTER,
  ISSUE_CATEGORIES,
  PRIORITY_LEVELS,
} from '../../utils/constants';
import { toLocalDateTimeInputValue } from '../../utils/formatters';
import { validateIssueReportForm } from '../../utils/validators';

export default function ReportIssue() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { detectLocation, locating, geoError, setGeoError } = useGeolocation();

  const [form, setForm] = useState({
    category: ISSUE_CATEGORIES[0],
    description: '',
    address: '',
    area: '',
    latitude: DEFAULT_MAP_CENTER.lat,
    longitude: DEFAULT_MAP_CENTER.lng,
    observedAt: toLocalDateTimeInputValue(),
    estimatedSeverity: '',
  });
  const [imageFile, setImageFile] = useState(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleFieldChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (fieldErrors[field]) {
      setFieldErrors((prev) => ({ ...prev, [field]: '' }));
    }
  };

  const handleMapSelect = useCallback((lat, lng) => {
    setForm((prev) => ({ ...prev, latitude: lat, longitude: lng }));
    setFieldErrors((prev) => ({ ...prev, coordinates: '' }));
  }, []);

  const handleUseCurrentLocation = async () => {
    try {
      const result = await detectLocation();
      setForm((prev) => ({
        ...prev,
        latitude: result.lat,
        longitude: result.lng,
        address: prev.address.trim() ? prev.address : result.address || prev.address,
      }));
      setFieldErrors((prev) => ({ ...prev, coordinates: '' }));
    } catch {
      // geoError is set in hook state
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');

    const errors = validateIssueReportForm(form);
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setSubmitting(true);
    setUploadProgress(0);
    try {
      const payload = {
        reporterId: user?.id,
        reporterName: user?.name,
        category: form.category,
        description: form.description.trim(),
        address: form.address.trim(),
        area: form.area.trim() || undefined,
        latitude: Number(form.latitude),
        longitude: Number(form.longitude),
        observedAt: new Date(form.observedAt).toISOString(),
        estimatedSeverity: form.estimatedSeverity || undefined,
      };
      const created = await createIssue(payload, imageFile, setUploadProgress);
      navigate(`/reporter/issues/${created.id}`, {
        state: { justCreated: true },
      });
    } catch (err) {
      setSubmitError(err.message || 'Unable to submit water-loss report.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="row justify-content-center">
      <div className="col-xl-10">
        <div className="aqua-card p-3 p-md-4">
          <div className="mb-4">
            <h4 className="fw-bold mb-1">Report Water Leakage or Wastage</h4>
            <p className="small aqua-text-muted mb-0">
              Provide accurate location coordinates and an optional photo so coordinators can dispatch repairs quickly.
            </p>
          </div>

          {submitError && <div className="alert alert-danger py-2 small">{submitError}</div>}

          <form onSubmit={handleSubmit} noValidate>
            <div className="row g-4">
              {/* Left column: Issue metadata + photo */}
              <div className="col-lg-6 d-flex flex-column gap-3">
                <div>
                  <label htmlFor="issueCategory" className="form-label fw-medium text-white">
                    Issue Category <span className="text-danger">*</span>
                  </label>
                  <select
                    id="issueCategory"
                    className="form-select"
                    value={form.category}
                    onChange={(e) => handleFieldChange('category', e.target.value)}
                  >
                    {ISSUE_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                  {fieldErrors.category && (
                    <div className="text-danger small mt-1">{fieldErrors.category}</div>
                  )}
                </div>

                <div>
                  <label htmlFor="issueDescription" className="form-label fw-medium text-white">
                    Description <span className="text-danger">*</span>
                  </label>
                  <textarea
                    id="issueDescription"
                    rows={4}
                    className="form-control"
                    placeholder="Describe the leak severity, exact spot (e.g., near bus stand or pole #14), and whether water is flowing continuously."
                    value={form.description}
                    onChange={(e) => handleFieldChange('description', e.target.value)}
                  />
                  {fieldErrors.description && (
                    <div className="text-danger small mt-1">{fieldErrors.description}</div>
                  )}
                </div>

                <div className="row g-3">
                  <div className="col-sm-7">
                    <label htmlFor="observedAt" className="form-label fw-medium text-white">
                      Observed Date &amp; Time <span className="text-danger">*</span>
                    </label>
                    <input
                      id="observedAt"
                      type="datetime-local"
                      className="form-control"
                      value={form.observedAt}
                      onChange={(e) => handleFieldChange('observedAt', e.target.value)}
                    />
                    {fieldErrors.observedAt && (
                      <div className="text-danger small mt-1">{fieldErrors.observedAt}</div>
                    )}
                  </div>
                  <div className="col-sm-5">
                    <label htmlFor="estimatedSeverity" className="form-label fw-medium text-white">
                      Estimated Severity <span className="aqua-text-muted small">(Optional)</span>
                    </label>
                    <select
                      id="estimatedSeverity"
                      className="form-select"
                      value={form.estimatedSeverity}
                      onChange={(e) => handleFieldChange('estimatedSeverity', e.target.value)}
                    >
                      <option value="">Let Coordinator Decide</option>
                      {PRIORITY_LEVELS.map((p) => (
                        <option key={p} value={p}>
                          {p}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <ImageUpload
                  label="Leak Photograph (Optional)"
                  file={imageFile}
                  onFileChange={setImageFile}
                  uploadProgress={uploadProgress}
                />
              </div>

              {/* Right column: Location & Leaflet Map */}
              <div className="col-lg-6 d-flex flex-column gap-3">
                <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
                  <label className="form-label fw-medium text-white mb-0 d-flex align-items-center gap-1">
                    <MapPin size={16} className="text-info" />
                    Select Leak Location on Map <span className="text-danger">*</span>
                  </label>
                  <button
                    type="button"
                    className="btn btn-sm btn-aqua-outline d-inline-flex align-items-center gap-1"
                    disabled={locating}
                    onClick={handleUseCurrentLocation}
                  >
                    <Crosshair size={14} />
                    {locating ? 'Detecting GPS...' : 'Use Current Location'}
                  </button>
                </div>

                {geoError && (
                  <div className="alert alert-warning py-2 small mb-0 d-flex justify-content-between align-items-center">
                    <span>{geoError}</span>
                    <button
                      type="button"
                      className="btn-close btn-close-white btn-sm"
                      onClick={() => setGeoError('')}
                      aria-label="Dismiss location notice"
                    />
                  </div>
                )}

                <MapComponent
                  mode="picker"
                  latitude={form.latitude}
                  longitude={form.longitude}
                  onLocationSelect={handleMapSelect}
                  height="280px"
                />
                <div className="small aqua-text-muted">
                  Click anywhere on the map or drag the blue pin to fine-tune the leak spot.
                </div>

                <div className="row g-2">
                  <div className="col-6">
                    <label htmlFor="issueLat" className="form-label small fw-medium text-white">
                      Latitude
                    </label>
                    <input
                      id="issueLat"
                      type="number"
                      step="0.000001"
                      className="form-control"
                      value={form.latitude}
                      onChange={(e) => handleFieldChange('latitude', e.target.value)}
                    />
                  </div>
                  <div className="col-6">
                    <label htmlFor="issueLng" className="form-label small fw-medium text-white">
                      Longitude
                    </label>
                    <input
                      id="issueLng"
                      type="number"
                      step="0.000001"
                      className="form-control"
                      value={form.longitude}
                      onChange={(e) => handleFieldChange('longitude', e.target.value)}
                    />
                  </div>
                  {fieldErrors.coordinates && (
                    <div className="text-danger small">{fieldErrors.coordinates}</div>
                  )}
                </div>

                <div>
                  <label htmlFor="issueAddress" className="form-label fw-medium text-white">
                    Street Address / Landmark <span className="text-danger">*</span>
                  </label>
                  <input
                    id="issueAddress"
                    type="text"
                    className="form-control"
                    placeholder="e.g. 100 Feet Road, near Bus Stop, Indiranagar"
                    value={form.address}
                    onChange={(e) => handleFieldChange('address', e.target.value)}
                  />
                  {fieldErrors.address && (
                    <div className="text-danger small mt-1">{fieldErrors.address}</div>
                  )}
                </div>

                <div>
                  <label htmlFor="issueArea" className="form-label small fw-medium text-white">
                    Locality / Ward / Area <span className="aqua-text-muted">(Optional)</span>
                  </label>
                  <input
                    id="issueArea"
                    type="text"
                    className="form-control"
                    placeholder="e.g. Indiranagar"
                    value={form.area}
                    onChange={(e) => handleFieldChange('area', e.target.value)}
                  />
                </div>
              </div>
            </div>

            <hr className="aqua-divider my-4" />

            <div className="d-flex flex-wrap justify-content-end gap-2">
              <button
                type="button"
                className="btn btn-aqua-outline px-4"
                onClick={() => navigate('/reporter/dashboard')}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="btn btn-aqua px-4 d-inline-flex align-items-center gap-2"
              >
                <Send size={16} />
                {submitting ? 'Submitting Report...' : 'Submit Water-Loss Report'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
