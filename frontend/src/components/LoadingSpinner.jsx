export default function LoadingSpinner({
  message = 'Loading...',
  fullScreen = false,
  size = 'md',
}) {
  const spinnerClass =
    size === 'sm' ? 'spinner-border spinner-border-sm text-info' : 'spinner-border text-info';

  if (fullScreen) {
    return (
      <div className="d-flex flex-column align-items-center justify-content-center min-vh-100 p-4 text-center">
        <div className={spinnerClass} role="status" style={{ width: '2.5rem', height: '2.5rem' }}>
          <span className="visually-hidden">Loading</span>
        </div>
        {message && <p className="mt-3 mb-0 aqua-text-muted">{message}</p>}
      </div>
    );
  }

  return (
    <div className="d-flex align-items-center justify-content-center gap-2 py-4">
      <div className={spinnerClass} role="status">
        <span className="visually-hidden">Loading</span>
      </div>
      {message && <span className="aqua-text-muted small">{message}</span>}
    </div>
  );
}
