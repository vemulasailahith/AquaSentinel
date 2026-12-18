import { Navigate, Route, Routes } from 'react-router-dom';
import ProtectedRoute from './components/ProtectedRoute';
import { useAuth } from './hooks/useAuth';
import AuthLayout from './layouts/AuthLayout';
import CoordinatorLayout from './layouts/CoordinatorLayout';
import ReporterLayout from './layouts/ReporterLayout';
import TechnicianLayout from './layouts/TechnicianLayout';
import ForgotPassword from './pages/auth/ForgotPassword';
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';
import VerifyOTP from './pages/auth/VerifyOTP';
import AllIssues from './pages/coordinator/AllIssues';
import Analytics from './pages/coordinator/Analytics';
import AssignTechnician from './pages/coordinator/AssignTechnician';
import CoordinatorDashboard from './pages/coordinator/CoordinatorDashboard';
import CoordinatorIssueDetails from './pages/coordinator/IssueDetails';
import TechnicianManagement from './pages/coordinator/TechnicianManagement';
import TriageBoard from './pages/coordinator/TriageBoard';
import NotFound from './pages/NotFound';
import Feedback from './pages/reporter/Feedback';
import ReporterIssueDetails from './pages/reporter/IssueDetails';
import MyIssues from './pages/reporter/MyIssues';
import ReportIssue from './pages/reporter/ReportIssue';
import ReporterDashboard from './pages/reporter/ReporterDashboard';
import MyWorkOrders from './pages/technician/MyWorkOrders';
import SubmitResolution from './pages/technician/SubmitResolution';
import TechnicianDashboard from './pages/technician/TechnicianDashboard';
import UpdateProgress from './pages/technician/UpdateProgress';
import WorkOrderDetails from './pages/technician/WorkOrderDetails';
import { USER_ROLES } from './utils/constants';

function HomeRedirect() {
  const { isAuthenticated, homeRoute } = useAuth();
  return <Navigate to={isAuthenticated ? homeRoute : '/login'} replace />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<HomeRedirect />} />

      {/* Authentication Routes */}
      <Route element={<AuthLayout />}>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/verify-otp" element={<VerifyOTP />} />
      </Route>

      {/* Reporter Protected Routes */}
      <Route element={<ProtectedRoute allowedRoles={[USER_ROLES.REPORTER]} />}>
        <Route path="/reporter" element={<ReporterLayout />}>
          <Route index element={<Navigate to="/reporter/dashboard" replace />} />
          <Route path="dashboard" element={<ReporterDashboard />} />
          <Route path="report" element={<ReportIssue />} />
          <Route path="issues" element={<MyIssues />} />
          <Route path="issues/:id" element={<ReporterIssueDetails />} />
          <Route path="issues/:id/feedback" element={<Feedback />} />
        </Route>
      </Route>

      {/* Coordinator Protected Routes */}
      <Route element={<ProtectedRoute allowedRoles={[USER_ROLES.COORDINATOR]} />}>
        <Route path="/coordinator" element={<CoordinatorLayout />}>
          <Route index element={<Navigate to="/coordinator/dashboard" replace />} />
          <Route path="dashboard" element={<CoordinatorDashboard />} />
          <Route path="issues" element={<AllIssues />} />
          <Route path="triage" element={<TriageBoard />} />
          <Route path="issues/:id" element={<CoordinatorIssueDetails />} />
          <Route path="issues/:id/assign" element={<AssignTechnician />} />
          <Route path="technicians" element={<TechnicianManagement />} />
          <Route path="analytics" element={<Analytics />} />
        </Route>
      </Route>

      {/* Technician Protected Routes */}
      <Route element={<ProtectedRoute allowedRoles={[USER_ROLES.TECHNICIAN]} />}>
        <Route path="/technician" element={<TechnicianLayout />}>
          <Route index element={<Navigate to="/technician/dashboard" replace />} />
          <Route path="dashboard" element={<TechnicianDashboard />} />
          <Route path="work-orders" element={<MyWorkOrders />} />
          <Route path="work-orders/:id" element={<WorkOrderDetails />} />
          <Route path="work-orders/:id/progress" element={<UpdateProgress />} />
          <Route path="work-orders/:id/resolve" element={<SubmitResolution />} />
        </Route>
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
