import React, { lazy, Suspense } from 'react';
import { BrowserRouter, Link, Navigate, Route, Routes } from 'react-router-dom';
import { AuthPage, AuthProvider, Home, Protected, RoleGuard, useAuth } from './auth';
import { Loading } from './components';
import { Alerts, Overview, Queue, Shell } from './workspace';
import { homeFor } from './services';

const ReportForm = lazy(() => import('./report-form'));
const IssueDetail = lazy(() => import('./issue-detail'));
const Analytics = lazy(() => import('./analytics'));
function ErrorPage({ forbidden = false }) {
  const { user } = useAuth();
  return <main className="error-page"><h1>{forbidden ? 'This page belongs to another workspace.' : 'We couldn’t find that page.'}</h1><p>Your reports and assignments are still available from your workspace.</p><Link className="button primary" to={user ? homeFor(user.role) : '/login'}>Return to workspace</Link></main>;
}
function MapPage() { return <Queue mapOnly/>; }
export default function App() {
  return <BrowserRouter><AuthProvider><Suspense fallback={<Loading/>}><Routes>
    <Route path="/" element={<Home/>}/>
    <Route path="/login" element={<AuthPage key="login" mode="login"/>}/>
    <Route path="/register" element={<AuthPage key="register" mode="register"/>}/>
    <Route path="/verify" element={<AuthPage key="verify" mode="verify"/>}/>
    <Route element={<Protected/>}>
      {['REPORTER', 'COORDINATOR', 'TECHNICIAN'].map(role => <Route key={role} element={<RoleGuard roles={[role]}/>}><Route path={`/${role.toLowerCase()}`} element={<Shell/>}>
        <Route index element={<Navigate to="overview" replace/>}/>
        <Route path="overview" element={<Overview/>}/>
        <Route path="reports" element={<Queue/>}/>
        <Route path="map" element={<MapPage/>}/>
        <Route path="alerts" element={<Alerts/>}/>
        <Route path="issues/:id" element={<IssueDetail/>}/>
        {role === 'REPORTER' && <Route path="reports/new" element={<ReportForm/>}/>}
        {role === 'COORDINATOR' && <Route path="analytics" element={<Analytics/>}/>}
        {role === 'TECHNICIAN' && <Route path="work-orders/:id" element={<IssueDetail workMode/>}/>}
      </Route></Route>)}
      <Route path="/forbidden" element={<ErrorPage forbidden/>}/>
    </Route><Route path="*" element={<ErrorPage/>}/>
  </Routes></Suspense></AuthProvider></BrowserRouter>;
}
