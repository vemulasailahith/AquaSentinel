import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { Link, Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import { api, sessionKey } from './api';
import { Brand, Field, Form, Loading, Notice } from './components';
import { homeFor } from './services';

const Context = createContext();
export const useAuth = () => useContext(Context);
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null), [loading, setLoading] = useState(Boolean(sessionStorage.getItem(sessionKey))), [notice, setNotice] = useState('');
  function logout() { sessionStorage.removeItem(sessionKey); setUser(null); }
  useEffect(() => {
    let alive = true;
    const expired = () => { logout(); setNotice('Your session has expired. Please sign in again.'); };
    window.addEventListener('session-expired', expired);
    if (sessionStorage.getItem(sessionKey)) api.get('/users/me').then(({ data }) => { if (alive) setUser(data); }).catch(() => { if (alive) logout(); }).finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; window.removeEventListener('session-expired', expired); };
  }, []);
  async function login(values) {
    const { data } = await api.post('/auth/login', values); sessionStorage.setItem(sessionKey, data.token);
    try {
      const me = (await api.get('/users/me')).data;
      if (!['REPORTER', 'COORDINATOR', 'TECHNICIAN'].includes(me.role)) throw new Error('This account has no supported workspace.');
      setUser(me); setNotice(''); return me;
    } catch (e) { logout(); throw e; }
  }
  return <Context.Provider value={{ user, loading, login, logout, notice }}>{children}</Context.Provider>;
}
export function Protected() {
  const auth = useAuth(), location = useLocation();
  if (auth.loading) return <Loading/>;
  return auth.user ? <Outlet/> : <Navigate to="/login" state={{ returnTo: location.pathname + location.search }} replace/>;
}
export function RoleGuard({ roles }) {
  const { user } = useAuth();
  return roles.includes(user.role) ? <Outlet/> : <Navigate to="/forbidden" replace/>;
}
export function Home() { const { user, loading } = useAuth(); return loading ? <Loading/> : <Navigate to={user ? homeFor(user.role) : '/login'} replace/>; }
export function AuthPage({ mode }) {
  const { user, login, notice } = useAuth(), navigate = useNavigate(), location = useLocation();
  const [email, setEmail] = useState(sessionStorage.getItem('verification-email') || ''), [message, setMessage] = useState(location.state?.message || ''), loginStarted = useRef(false);
  useEffect(() => { setMessage(location.state?.message || ''); }, [location.key, location.state]);
  if (user && !loginStarted.current) return <Navigate to={homeFor(user.role)} replace/>;
  return <main className="auth-page"><section className="auth-story"><Brand light/><div><span className="eyebrow">SMALL ACTIONS. SHARED RESOURCES.</span><h1>Better water care<br/>starts with <em>us.</em></h1><p>Spot a leak. Start a repair. See the difference.<br/>One connected community, protecting every drop.</p><div className="auth-water" aria-hidden="true">◉</div></div><p className="small"><ShieldCheck size={18}/> Built for your community. Designed for impact.</p></section><section className="auth-panel"><div className="auth-mobile-brand"><Brand/></div><div className="auth-card"><span className="eyebrow">WELCOME TO AQUASENTINEL</span><h2>{mode === 'login' ? 'Make every drop count.' : mode === 'register' ? 'Join your water community.' : 'Check your inbox.'}</h2><p className="muted">{mode === 'login' ? 'Sign in to report, coordinate, or get to work.' : mode === 'register' ? 'Create a reporter account to make a difference.' : 'Enter the six-digit code from your verification email.'}</p><Notice>{notice}</Notice><Notice success>{message}</Notice><Form key={mode} submit={mode === 'login' ? 'Sign in' : mode === 'register' ? 'Send verification code' : 'Verify email'} onSave={async values => {
    if (mode === 'login') {
      loginStarted.current = true;
      try {
        const me = await login({ email: values.email.trim(), password: values.password });
        const destination = location.state?.returnTo;
        navigate(destination?.startsWith(`/${me.role.toLowerCase()}/`) ? destination : homeFor(me.role), { replace: true });
      } catch (error) { loginStarted.current = false; throw error; }
    } else if (mode === 'register') {
      if (new TextEncoder().encode(values.password).length > 72) throw new Error('Password must contain at most 72 UTF-8 bytes.');
      if (values.password !== values.confirmPassword) throw new Error('Passwords do not match.');
      await api.post('/auth/register', { name: values.name.trim(), email: values.email.trim(), password: values.password });
      sessionStorage.setItem('verification-email', values.email.trim());
      navigate('/verify', { state: { message: 'Your code is on its way. It expires in five minutes.' } });
    } else {
      await api.post('/auth/verify-otp', { email: values.email.trim(), otp: values.otp });
      sessionStorage.removeItem('verification-email'); navigate('/login', { state: { message: 'Email verified. You can now sign in.' } });
    }
  }}>{mode === 'register' && <Field title="Your name" name="name" required maxLength={120} autoComplete="name"/>}<Field title="Email address" name="email" type="email" required maxLength={255} autoComplete="email" value={email} onChange={e => setEmail(e.target.value)}/>{mode !== 'verify' ? <Field title="Password" name="password" type="password" required minLength={mode === 'register' ? 8 : undefined} autoComplete={mode === 'register' ? 'new-password' : 'current-password'} hint={mode === 'register' ? 'At least 8 characters; at most 72 UTF-8 bytes.' : undefined}/> : <Field title="Verification code" name="otp" inputMode="numeric" pattern="[0-9]{6}" maxLength={6} required autoComplete="one-time-code"/>}{mode === 'register' && <Field title="Confirm password" name="confirmPassword" type="password" required autoComplete="new-password"/>}</Form><p className="auth-switch">{mode === 'login' ? <>New to the community? <Link to="/register">Create an account</Link></> : <Link to="/login">Back to sign in</Link>}</p>{mode === 'verify' && <Link to="/register">Request a new code</Link>}<p className="trust-note"><ShieldCheck size={18}/>Your account connects you to the right workspace.</p></div></section></main>;
}
