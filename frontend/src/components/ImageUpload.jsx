import { useEffect, useRef, useState } from 'react';
import { ImagePlus, RefreshCw, Trash2 } from 'lucide-react';
import { validateImageFile } from '../utils/validators';

export default function ImageUpload({
  label = 'Upload Photograph',
  helperText = 'Accepted formats: JPG, JPEG, PNG (max 5 MB).',
  file,
  onFileChange,
  uploadProgress = 0,
  required = false,
  error: externalError = '',
}) {
  const inputRef = useRef(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [localError, setLocalError] = useState('');

  useEffect(() => {
    if (!file) {
      setPreviewUrl('');
      return undefined;
    }
    const objectUrl = URL.createObjectURL(file);
    setPreviewUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [file]);

  const handleSelect = (e) => {
    const selected = e.target.files?.[0];
    if (!selected) return;

    const validationErr = validateImageFile(selected);
    if (validationErr) {
      setLocalError(validationErr);
      e.target.value = '';
      return;
    }

    setLocalError('');
    onFileChange(selected);
  };

  const handleRemove = () => {
    setLocalError('');
    if (inputRef.current) inputRef.current.value = '';
    onFileChange(null);
  };

  const displayedError = localError || externalError;

  return (
    <div>
      <label className="form-label fw-medium text-white">
        {label} {required && <span className="text-danger">*</span>}
      </label>

      <input
        ref={inputRef}
        type="file"
        accept=".jpg,.jpeg,.png,image/jpeg,image/png"
        className="d-none"
        onChange={handleSelect}
      />

      {!previewUrl ? (
        <div
          role="button"
          tabIndex={0}
          onClick={() => inputRef.current?.click()}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') inputRef.current?.click();
          }}
          className="aqua-surface p-4 text-center"
          style={{ borderStyle: 'dashed', cursor: 'pointer' }}
        >
          <ImagePlus size={30} className="text-info mb-2" />
          <div className="fw-medium text-white">Click to select an image</div>
          <div className="small aqua-text-muted mt-1">{helperText}</div>
        </div>
      ) : (
        <div className="aqua-surface p-3">
          <div className="position-relative overflow-hidden rounded-3 mb-2" style={{ maxHeight: 260 }}>
            <img
              src={previewUrl}
              alt="Selected preview"
              className="w-100 object-fit-cover"
              style={{ maxHeight: 260 }}
            />
          </div>
          <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
            <span className="small aqua-text-muted text-truncate" style={{ maxWidth: 240 }}>
              {file?.name} ({Math.round((file?.size || 0) / 1024)} KB)
            </span>
            <div className="d-flex gap-2">
              <button
                type="button"
                className="btn btn-sm btn-aqua-outline d-inline-flex align-items-center gap-1"
                onClick={() => inputRef.current?.click()}
              >
                <RefreshCw size={13} />
                Replace
              </button>
              <button
                type="button"
                className="btn btn-sm btn-outline-danger d-inline-flex align-items-center gap-1"
                onClick={handleRemove}
              >
                <Trash2 size={13} />
                Remove
              </button>
            </div>
          </div>

          {uploadProgress > 0 && uploadProgress < 100 && (
            <div className="progress mt-2" style={{ height: 6 }}>
              <div
                className="progress-bar bg-info"
                role="progressbar"
                style={{ width: `${uploadProgress}%` }}
              />
            </div>
          )}
        </div>
      )}

      {displayedError && <div className="text-danger small mt-1">{displayedError}</div>}
    </div>
  );
}
