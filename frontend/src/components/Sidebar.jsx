import { NavLink } from 'react-router-dom';
import {
  BarChart3,
  ClipboardList,
  Droplets,
  FilePlus2,
  LayoutDashboard,
  ListChecks,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import logo from '../assets/logo.svg';
import { ROLE_LABELS, USER_ROLES } from '../utils/constants';
import { API_MODE } from '../config/apiConfig';

const NAV_ITEMS_BY_ROLE = {
  [USER_ROLES.REPORTER]: [
    { to: '/reporter/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/reporter/report', label: 'Report Water Loss', icon: FilePlus2 },
    { to: '/reporter/issues', label: 'My Issues', icon: ClipboardList },
  ],
  [USER_ROLES.COORDINATOR]: [
    { to: '/coordinator/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/coordinator/issues', label: 'All Issues', icon: ClipboardList },
    { to: '/coordinator/triage', label: 'Triage Board', icon: ListChecks },
    { to: '/coordinator/technicians', label: 'Technicians', icon: Users },
    { to: '/coordinator/analytics', label: 'Analytics', icon: BarChart3 },
  ],
  [USER_ROLES.TECHNICIAN]: [
    { to: '/technician/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/technician/work-orders', label: 'My Work Orders', icon: Wrench },
  ],
};

function SidebarContent({ role, onNavigate }) {
  const navItems = NAV_ITEMS_BY_ROLE[role] || [];

  return (
    <div className="d-flex flex-column h-100 p-3">
      <div className="d-flex align-items-center justify-content-between mb-4 px-1">
        <div className="d-flex align-items-center gap-2">
          <img src={logo} alt="AquaSentinel logo" width={36} height={36} />
          <div>
            <div className="fw-bold text-white lh-1">AquaSentinel</div>
            <small className="text-info" style={{ fontSize: '0.72rem' }}>
              {ROLE_LABELS[role] || 'Workspace'}
            </small>
          </div>
        </div>
        {onNavigate && (
          <button
            type="button"
            className="btn btn-sm btn-aqua-outline d-lg-none"
            onClick={onNavigate}
            aria-label="Close navigation"
          >
            <X size={16} />
          </button>
        )}
      </div>

      <div className="small text-uppercase aqua-text-muted fw-semibold px-2 mb-2" style={{ fontSize: '0.7rem', letterSpacing: '0.06em' }}>
        Navigation
      </div>

      <nav className="d-flex flex-column gap-1 flex-grow-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={onNavigate}
              className={({ isActive }) => `aqua-nav-link ${isActive ? 'active' : ''}`}
            >
              <Icon size={18} />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="aqua-surface p-3 mt-3">
        <div className="d-flex align-items-center gap-2 mb-1">
          <Droplets size={15} className="text-info" />
          <span className="small fw-semibold text-white">Environment Mode</span>
        </div>
        <div className="small aqua-text-muted" style={{ fontSize: '0.76rem' }}>
          Data source:{' '}
          <span className={API_MODE === 'mock' ? 'text-warning fw-semibold' : 'text-success fw-semibold'}>
            {API_MODE === 'mock' ? 'Mock Dev Mode' : 'Spring Boot API'}
          </span>
        </div>
      </div>
    </div>
  );
}

export default function Sidebar({ role, mobileOpen, onCloseMobile }) {
  return (
    <>
      <aside className="aqua-sidebar">
        <SidebarContent role={role} />
      </aside>

      {mobileOpen && (
        <div
          className="d-lg-none position-fixed top-0 start-0 w-100 h-100"
          style={{ zIndex: 1050, backgroundColor: 'rgba(2, 8, 23, 0.72)' }}
          onClick={onCloseMobile}
        >
          <div
            className="h-100"
            style={{
              width: 272,
              background: 'linear-gradient(180deg, #0b1426 0%, #09101f 100%)',
              borderRight: '1px solid var(--aqua-border)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <SidebarContent role={role} onNavigate={onCloseMobile} />
          </div>
        </div>
      )}
    </>
  );
}
