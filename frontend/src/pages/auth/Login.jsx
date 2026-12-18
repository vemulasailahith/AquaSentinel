import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, LogIn } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { API_MODE } from '../../config/apiConfig';
import { ROLE_HOME_ROUTES } from '../../utils/constants';
import { isValidEmail } from '../../utils/validators';
import { normalizeRole } from '../../services/authService';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!isValidEmail(email)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!password) {
      setError('Please enter your password.');
      return;
    }

    setSubmitting(true);
    try {
      const user = await login({ email: email.trim(), password });
      const role = normalizeRole(user.role);
      navigate(ROLE_HOME_ROUTES[role] || '/login', { replace: true });
    } catch (err) {
      setError(err.message || 'Sign-in failed. Check your credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemoUser = (demoEmail) => {
    setEmail(demoEmail);
    setPassword('demo1234');
    setError('');
  };

  return (
    <div>
      <h3 className="mb-1 fw-bold">Sign in to AquaSentinel</h3>
      <p className="small aqua-text-muted mb-4">
        Access your water-loss reporting or response workspace.
      </p>

      {error && <div className="alert alert-danger py-2 small">{error}</div>}

      <form onSubmit={handleSubmit} noValidate>
        <div className="mb-3">
          <label htmlFor="loginEmail" className="form-label small fw-medium text-white">
            Email Address
          </label>
          <input
            id="loginEmail"
            type="email"
            className="form-control"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
            required
          />
        </div>

        <div className="mb-3">
          <div className="d-flex justify-content-between align-items-center mb-1">
            <label htmlFor="loginPassword" className="form-label small fw-medium text-white mb-0">
              Password
            </label>
            <Link to="/forgot-password" className="small">
              Forgot password?
            </Link>
          </div>
          <div className="input-group">
            <input
              id="loginPassword"
              type={showPassword ? 'text' : 'password'}
              className="form-control"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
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

        <button
          type="submit"
          disabled={submitting}
          className="btn btn-aqua w-100 py-2 d-flex align-items-center justify-content-center gap-2 mt-2"
        >
          <LogIn size={17} />
          {submitting ? 'Signing in...' : 'Login'}
        </button>
      </form>

      {API_MODE === 'mock' && (
        <div className="aqua-surface p-3 mt-4">
          <div className="small fw-semibold text-white mb-2">Quick Mock Sign-In Presets</div>
          <div className="d-flex flex-wrap gap-2">
            <button
              type="button"
              className="btn btn-sm btn-aqua-outline"
              onClick={() => fillDemoUser('reporter@aquasentinel.org')}
            >
              Reporter
            </button>
            <button
              type="button"
              className="btn btn-sm btn-aqua-outline"
              onClick={() => fillDemoUser('coordinator@aquasentinel.org')}
            >
              Coordinator
            </button>
            <button
              type="button"
              className="btn btn-sm btn-aqua-outline"
              onClick={() => fillDemoUser('tech1@aquasentinel.org')}
            >
              Technician
            </button>
          </div>
        </div>
      )}

      <div className="text-center small aqua-text-muted mt-4">
        New to AquaSentinel?{' '}
        <Link to="/register" className="fw-semibold">
          Create an account
        </Link>
      </div>
    </div>
  );
}
