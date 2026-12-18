import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { Link, Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { CheckCircle2, ClipboardCheck, Droplets, ShieldCheck, Wrench } from 'lucide-react';
import { api, sessionKey } from './api';
import { Brand, Field, Form, Loading, Notice } from './components';
import { homeFor } from './services';

const PORTALS = {
  REPORTER: {
    key: 'REPORTER',
    slug: 'reporter',
    label: 'Reporter',
    shortDesc: 'Submit & track leaks',
    eyebrow: 'COMMUNITY REPORTING PORTAL',
    title: 'Reporter sign in',
    subtitle: 'Submit water-loss reports, follow repair timelines, and rate completed fixes.',
    storyEyebrow: 'COMMUNITY WATER CARE',
    storyTitle: <>Spot a leak.<br/>Start a <em>repair.</em></>,
    storyCopy: 'Report leaking pipes, taps, or overflowing tanks and track every update from submission to repair.',
    highlights: [
      'Pin locations on the map and attach issue photos',
      'Track live status and linked duplicate updates',
      'Share satisfaction ratings once repairs are resolved',
    ],
    canRegister: true,
    Icon: Droplets,
  },
  COORDINATOR: {
    key: 'COORDINATOR',
    slug: 'coordinator',
    label: 'Coordinator',
    shortDesc: 'Triage & dispatch',
    eyebrow: 'OPERATIONS & TRIAGE PORTAL',
    title: 'Coordinator sign in',
    subtitle: 'Validate reports, link duplicates, set urgency, and assign field technicians.',
    storyEyebrow: 'SERVICE COORDINATION',
    storyTitle: <>Triage faster.<br/>Protect <em>every drop.</em></>,
    storyCopy: 'Oversee community submissions, prioritize urgent leaks, and monitor field resolution performance.',
    highlights: [
      'Validate incoming reports and consolidate duplicates',
      'Set priority levels and assign technicians with due dates',
      'Inspect SLA trends, repeat clusters, and CSV exports',
    ],
    canRegister: false,
    accessNote: 'Coordinator accounts are provisioned by a system administrator.',
    Icon: ClipboardCheck,
  },
  TECHNICIAN: {
    key: 'TECHNICIAN',
    slug: 'technician',
    label: 'Technician',
    shortDesc: 'Inspect & repair',
    eyebrow: 'FIELD REPAIR PORTAL',
    title: 'Technician sign in',
    subtitle: 'Accept assigned work orders, log field progress, and submit repair evidence.',
    storyEyebrow: 'FIELD OPERATIONS',
    storyTitle: <>Accept jobs.<br/>Document <em>every fix.</em></>,
    storyCopy: 'Manage your dispatched work queue, update repair stages on site, and close jobs with proof.',
    highlights: [
      'Review assigned work orders and target completion dates',
      'Update progress from acceptance through active repair',
      'Submit repair notes and completion evidence',
    ],
    canRegister: false,
    accessNote: 'Technician accounts are provisioned by coordinators or administrators.',
    Icon: Wrench,
  },
};

const PORTAL_LIST = [PORTALS.REPORTER, PORTALS.COORDINATOR, PORTALS.TECHNICIAN];

function portalLoginPath(pathname) {
  const segment = pathname.split('/')[1]?.toUpperCase();
  return PORTALS[segment] ? `/login/${segment.toLowerCase()}` : '/login';
}

const Context = createContext();
export const useAuth = () => useContext(Context);
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null), [loading, setLoading] = useState(Boolean(sessionStorage.getItem(sessionKey))), [notice, setNotice] = useState('');
  function logout() {
    if (sessionStorage.getItem(sessionKey)) {
      api.post('/auth/logout').catch(() => {});
    }
    sessionStorage.removeItem(sessionKey);
    setUser(null);
  }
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
      if (values.role && me.role !== values.role) {
        throw new Error(`This account belongs to the ${me.role.toLowerCase()} portal. Please switch to the matching login section.`);
      }
      setUser(me); setNotice(''); return me;
    } catch (e) { logout(); throw e; }
  }
  return <Context.Provider value={{ user, loading, login, logout, notice }}>{children}</Context.Provider>;
}
export function Protected() {
  const auth = useAuth(), location = useLocation();
  if (auth.loading) return <Loading/>;
  return auth.user ? <Outlet/> : <Navigate to={portalLoginPath(location.pathname)} state={{ returnTo: location.pathname + location.search }} replace/>;
}
export function RoleGuard({ roles }) {
  const { user } = useAuth();
  return roles.includes(user.role) ? <Outlet/> : <Navigate to="/forbidden" replace/>;
}
export function Home() { const { user, loading } = useAuth(); return loading ? <Loading/> : <Navigate to={user ? homeFor(user.role) : '/login'} replace/>; }
export function AuthPage({ mode, portal = null }) {
  const { user, login, notice } = useAuth(), navigate = useNavigate(), location = useLocation();
  const [email, setEmail] = useState(sessionStorage.getItem('verification-email') || ''), [message, setMessage] = useState(location.state?.message || ''), loginStarted = useRef(false);
  useEffect(() => { setMessage(location.state?.message || ''); }, [location.key, location.state]);
  if (user && !loginStarted.current) return <Navigate to={homeFor(user.role)} replace/>;
  const activePortal = portal ? PORTALS[portal] : null;
  const storyClass = activePortal ? `auth-story portal-${activePortal.slug}` : 'auth-story';
  const heading = mode === 'login'
    ? (activePortal ? activePortal.title : 'Make every drop count.')
    : mode === 'register' ? 'Join your water community.' : 'Check your inbox.';
  const subcopy = mode === 'login'
    ? (activePortal ? activePortal.subtitle : 'Choose your role portal below, or sign in with your account credentials.')
    : mode === 'register' ? 'Create a reporter account to make a difference.' : 'Enter the six-digit code from your verification email.';

  return <main className="auth-page"><section className={storyClass}><Brand light/><div><span className="eyebrow">{activePortal ? activePortal.storyEyebrow : 'SMALL ACTIONS. SHARED RESOURCES.'}</span><h1>{activePortal ? activePortal.storyTitle : <>Better water care<br/>starts with <em>us.</em></>}</h1><p>{activePortal ? activePortal.storyCopy : <>Spot a leak. Start a repair. See the difference.<br/>One connected community, protecting every drop.</>}</p>{activePortal ? <ul className="portal-highlights">{activePortal.highlights.map(item => <li key={item}><CheckCircle2 size={16}/><span>{item}</span></li>)}</ul> : <div className="auth-water" aria-hidden="true">◉</div>}</div><p className="small"><ShieldCheck size={18}/> Built for your community. Designed for impact.</p></section><section className="auth-panel"><div className="auth-mobile-brand"><Brand/></div><div className="auth-card">
    {mode === 'login' && <div className="portal-section">
      <div className="portal-section-header">
        <span className="eyebrow">{activePortal ? activePortal.eyebrow : 'WELCOME TO AQUASENTINEL'}</span>
        {activePortal && <Link className="portal-reset" to="/login">All portals</Link>}
      </div>
      <nav className="portal-switcher" aria-label="Login category">
        {PORTAL_LIST.map(({ key, slug, label, shortDesc, Icon }) => {
          const selected = portal === key;
          return <Link key={key} to={`/login/${slug}`} className={`portal-tab portal-tab-${slug} ${selected ? 'active' : ''}`} aria-current={selected ? 'page' : undefined}>
            <Icon size={18}/>
            <div><strong>{label}</strong><small>{shortDesc}</small></div>
          </Link>;
        })}
      </nav>
    </div>}
    {mode !== 'login' && <span className="eyebrow">WELCOME TO AQUASENTINEL</span>}
    <h2>{heading}</h2>
    <p className="muted">{subcopy}</p>
    <Notice>{notice}</Notice>
    <Notice success>{message}</Notice>
    <Form key={`${mode}-${portal || 'all'}`} submit={mode === 'login' ? 'Sign in' : mode === 'register' ? 'Send verification code' : 'Verify email'} onSave={async values => {
      if (mode === 'login') {
        loginStarted.current = true;
        try {
          const payload = { email: values.email.trim(), password: values.password };
          if (portal) payload.role = portal;
          const me = await login(payload);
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
        sessionStorage.removeItem('verification-email'); navigate('/login/reporter', { state: { message: 'Email verified. You can now sign in.' } });
      }
    }}>{mode === 'register' && <Field title="Your name" name="name" required maxLength={120} autoComplete="name"/>}<Field title="Email address" name="email" type="email" required maxLength={255} autoComplete="email" value={email} onChange={e => setEmail(e.target.value)}/>{mode !== 'verify' ? <Field title="Password" name="password" type="password" required minLength={mode === 'register' ? 8 : undefined} autoComplete={mode === 'register' ? 'new-password' : 'current-password'} hint={mode === 'register' ? 'At least 8 characters; at most 72 UTF-8 bytes.' : undefined}/> : <Field title="Verification code" name="otp" inputMode="numeric" pattern="[0-9]{6}" maxLength={6} required autoComplete="one-time-code"/>}{mode === 'register' && <Field title="Confirm password" name="confirmPassword" type="password" required autoComplete="new-password"/>}</Form>
    {mode === 'login' ? (activePortal && !activePortal.canRegister ? <div className="portal-provision-note"><p>{activePortal.accessNote}</p><p className="auth-switch">Reporting a community leak? <Link to="/register">Create a reporter account</Link></p></div> : <p className="auth-switch">New to the community? <Link to="/register">Create an account</Link></p>) : <p className="auth-switch"><Link to="/login">Back to sign in</Link></p>}
    {mode === 'verify' && <Link to="/register">Request a new code</Link>}
    <p className="trust-note"><ShieldCheck size={18}/>{activePortal ? `Authenticated sessions open the ${activePortal.label.toLowerCase()} workspace.` : 'Your account connects you to the right workspace.'}</p>
  </div></section></main>;
}
