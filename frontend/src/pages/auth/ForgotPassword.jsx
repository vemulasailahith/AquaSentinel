import { useState } from 'react';
import { Link } from 'react-router-dom';
import { KeyRound } from 'lucide-react';
import { requestPasswordReset } from '../../services/authService';
import { isValidEmail } from '../../utils/validators';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!isValidEmail(email)) {
      setError('Please enter a valid email address.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await requestPasswordReset({ email: email.trim() });
      setSuccess(
        res?.message ||
          'If an account exists for this email, reset instructions have been sent.'
      );
    } catch (err) {
      setError(
        err.message ||
          'Unable to send password reset request. Confirm the backend reset endpoint is active.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <h3 className="mb-1 fw-bold">Reset Password</h3>
      <p className="small aqua-text-muted mb-4">
        Enter your registered email address to request a password reset.
      </p>

      {error && <div className="alert alert-danger py-2 small">{error}</div>}
      {success && <div className="alert alert-success py-2 small">{success}</div>}

      <form onSubmit={handleSubmit} noValidate>
        <div className="mb-3">
          <label htmlFor="forgotEmail" className="form-label small fw-medium text-white">
            Registered Email
          </label>
          <input
            id="forgotEmail"
            type="email"
            className="form-control"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="btn btn-aqua w-100 py-2 d-flex align-items-center justify-content-center gap-2"
        >
          <KeyRound size={17} />
          {submitting ? 'Sending Request...' : 'Send Reset Instructions'}
        </button>
      </form>

      <div className="text-center small aqua-text-muted mt-4">
        Remembered your password?{' '}
        <Link to="/login" className="fw-semibold">
          Back to Sign In
        </Link>
      </div>
    </div>
  );
}
