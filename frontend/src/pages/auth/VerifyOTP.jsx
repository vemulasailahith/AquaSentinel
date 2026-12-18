import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { MailCheck, RotateCw } from 'lucide-react';
import { resendOtpCode, verifyOtpCode } from '../../services/authService';
import { isValidEmail } from '../../utils/validators';

export default function VerifyOTP() {
  const location = useLocation();
  const navigate = useNavigate();

  const [email, setEmail] = useState(location.state?.email || '');
  const [digits, setDigits] = useState(['', '', '', '', '', '']);
  const [countdown, setCountdown] = useState(60);
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const inputRefs = useRef([]);

  useEffect(() => {
    if (countdown <= 0) return undefined;
    const timer = setInterval(() => {
      setCountdown((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [countdown]);

  const handleDigitChange = (index, value) => {
    const cleaned = value.replace(/\D/g, '').slice(-1);
    const updated = [...digits];
    updated[index] = cleaned;
    setDigits(updated);

    if (cleaned && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !digits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handlePaste = (e) => {
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (pasted.length === 6) {
      setDigits(pasted.split(''));
      inputRefs.current[5]?.focus();
    }
  };

  const handleVerify = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!isValidEmail(email)) {
      setError('Please provide the email address you registered with.');
      return;
    }

    const otp = digits.join('');
    if (!/^\d{6}$/.test(otp)) {
      setError('Please enter all 6 digits of your verification OTP.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await verifyOtpCode({ email: email.trim(), otp });
      setSuccess(res?.message || 'Email verified successfully. Redirecting to login...');
      setTimeout(() => navigate('/login'), 1200);
    } catch (err) {
      setError(err.message || 'OTP verification failed. Please check the code and try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResend = async () => {
    setError('');
    setSuccess('');
    if (!isValidEmail(email)) {
      setError('Enter your registered email address before resending OTP.');
      return;
    }

    setResending(true);
    try {
      const res = await resendOtpCode({ email: email.trim() });
      setSuccess(res?.message || 'A new OTP has been sent to your email.');
      setCountdown(60);
    } catch (err) {
      setError(err.message || 'Unable to resend OTP.');
    } finally {
      setResending(false);
    }
  };

  return (
    <div>
      <h3 className="mb-1 fw-bold">Verify Your Email</h3>
      <p className="small aqua-text-muted mb-4">
        Enter the 6-digit verification code sent to your email address.
      </p>

      {error && <div className="alert alert-danger py-2 small">{error}</div>}
      {success && <div className="alert alert-success py-2 small">{success}</div>}

      <form onSubmit={handleVerify} noValidate>
        <div className="mb-3">
          <label htmlFor="otpEmail" className="form-label small fw-medium text-white">
            Email Address
          </label>
          <input
            id="otpEmail"
            type="email"
            className="form-control"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>

        <div className="mb-4">
          <label className="form-label small fw-medium text-white d-block">
            6-Digit Verification Code
          </label>
          <div className="d-flex justify-content-between gap-2" onPaste={handlePaste}>
            {digits.map((digit, idx) => (
              <input
                key={idx}
                ref={(el) => {
                  inputRefs.current[idx] = el;
                }}
                type="text"
                inputMode="numeric"
                maxLength={1}
                className="form-control otp-digit-input"
                value={digit}
                onChange={(e) => handleDigitChange(idx, e.target.value)}
                onKeyDown={(e) => handleKeyDown(idx, e)}
                aria-label={`OTP digit ${idx + 1}`}
              />
            ))}
          </div>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="btn btn-aqua w-100 py-2 d-flex align-items-center justify-content-center gap-2"
        >
          <MailCheck size={17} />
          {submitting ? 'Verifying...' : 'Verify Email'}
        </button>
      </form>

      <div className="d-flex align-items-center justify-content-between mt-3 pt-2 small">
        <span className="aqua-text-muted">
          {countdown > 0 ? `Resend available in ${countdown}s` : 'Did not receive the code?'}
        </span>
        <button
          type="button"
          className="btn btn-link btn-sm p-0 text-info text-decoration-none d-inline-flex align-items-center gap-1"
          disabled={countdown > 0 || resending}
          onClick={handleResend}
        >
          <RotateCw size={13} />
          {resending ? 'Sending...' : 'Resend OTP'}
        </button>
      </div>

      <div className="text-center small aqua-text-muted mt-4">
        <Link to="/login" className="fw-semibold">
          Return to Login
        </Link>
      </div>
    </div>
  );
}
