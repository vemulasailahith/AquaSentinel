import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, UserPlus } from 'lucide-react';
import { ALLOW_PUBLIC_ROLE_SELECTION } from '../../config/apiConfig';
import { useAuth } from '../../hooks/useAuth';
import { ROLE_LABELS, USER_ROLES } from '../../utils/constants';
import { isValidEmail, validatePassword } from '../../utils/validators';

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [role, setRole] = useState(USER_ROLES.REPORTER);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!name.trim() || name.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (!isValidEmail(email)) {
      setError('Please enter a valid email address.');
      return;
    }
    const pwdErr = validatePassword(password);
    if (pwdErr) {
      setError(pwdErr);
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        name: name.trim(),
        email: email.trim(),
        password,
        role: ALLOW_PUBLIC_ROLE_SELECTION ? role : USER_ROLES.REPORTER,
      };
      const res = await register(payload);
      // Route to OTP verification if required or configured in the workflow
      if (res?.requiresOtp === false) {
        navigate('/login');
      } else {
        navigate('/verify-otp', { state: { email: email.trim() } });
      }
    } catch (err) {
      setError(err.message || 'Registration failed. Please check your details.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <h3 className="mb-1 fw-bold">Create Account</h3>
      <p className="small aqua-text-muted mb-4">
        Join AquaSentinel to report and resolve community water losses.
      </p>

      {error && <div className="alert alert-danger py-2 small">{error}</div>}

      <form onSubmit={handleSubmit} noValidate>
        <div className="mb-3">
          <label htmlFor="regName" className="form-label small fw-medium text-white">
            Full Name
          </label>
          <input
            id="regName"
            type="text"
            className="form-control"
            placeholder="e.g. Aarav Mehta"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
        </div>

        <div className="mb-3">
          <label htmlFor="regEmail" className="form-label small fw-medium text-white">
            Email Address
          </label>
          <input
            id="regEmail"
            type="email"
            className="form-control"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>

        {ALLOW_PUBLIC_ROLE_SELECTION ? (
          <div className="mb-3">
            <label htmlFor="regRole" className="form-label small fw-medium text-white">
              Account Role
            </label>
            <select
              id="regRole"
              className="form-select"
              value={role}
              onChange={(e) => setRole(e.target.value)}
            >
              {Object.values(USER_ROLES).map((r) => (
                <option key={r} value={r}>
                  {ROLE_LABELS[r]} ({r})
                </option>
              ))}
            </select>
            <div className="form-text aqua-text-muted" style={{ fontSize: '0.75rem' }}>
              Final role authorization is enforced by Spring Security on the backend.
            </div>
          </div>
        ) : (
          <div className="small aqua-text-muted mb-3">
            Public registration creates a <strong>Citizen Reporter</strong> account.
          </div>
        )}

        <div className="mb-3">
          <label htmlFor="regPassword" className="form-label small fw-medium text-white">
            Password
          </label>
          <div className="input-group">
            <input
              id="regPassword"
              type={showPassword ? 'text' : 'password'}
              className="form-control"
              placeholder="Minimum 6 characters"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <button
              type="button"
              className="btn btn-aqua-outline"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </div>

        <div className="mb-3">
          <label htmlFor="regConfirm" className="form-label small fw-medium text-white">
            Confirm Password
          </label>
          <input
            id="regConfirm"
            type={showPassword ? 'text' : 'password'}
            className="form-control"
            placeholder="Re-enter password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            required
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="btn btn-aqua w-100 py-2 d-flex align-items-center justify-content-center gap-2"
        >
          <UserPlus size={17} />
          {submitting ? 'Creating Account...' : 'Register & Verify Email'}
        </button>
      </form>

      <div className="text-center small aqua-text-muted mt-4">
        Already registered?{' '}
        <Link to="/login" className="fw-semibold">
          Back to Sign In
        </Link>
      </div>
    </div>
  );
}
