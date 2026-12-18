import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, LogOut, Menu, User } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { subscribeToApiLoading } from '../services/api';
import { ROLE_LABELS } from '../utils/constants';
import NotificationPanel from './NotificationPanel';

export default function Navbar({ onOpenMobileMenu, pageTitle = 'Dashboard' }) {
  const { user, role, logout } = useAuth();
  const navigate = useNavigate();
  const [showNotifs, setShowNotifs] = useState(false);
  const [apiBusy, setApiBusy] = useState(false);

  useEffect(() => {
    return subscribeToApiLoading(setApiBusy);
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <header className="aqua-navbar px-3 px-lg-4 d-flex align-items-center justify-content-between gap-3">
      <div className="d-flex align-items-center gap-3 min-w-0">
        <button
          type="button"
          className="btn btn-aqua-outline btn-sm d-lg-none"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
        >
          <Menu size={18} />
        </button>
        <div className="min-w-0">
          <h5 className="mb-0 text-truncate">{pageTitle}</h5>
          <div className="small aqua-text-muted d-none d-sm-block" style={{ fontSize: '0.76rem' }}>
            AquaSentinel — Water Loss Reporting &amp; Response
          </div>
        </div>
      </div>

      <div className="d-flex align-items-center gap-2 gap-sm-3 position-relative">
        {apiBusy && (
          <div className="d-flex align-items-center gap-1 small text-info">
            <span className="spinner-border spinner-border-sm" role="status" />
            <span className="d-none d-md-inline">Syncing...</span>
          </div>
        )}

        <button
          type="button"
          className="btn btn-aqua-outline btn-sm position-relative"
          onClick={() => setShowNotifs((prev) => !prev)}
          aria-label="Toggle notifications"
        >
          <Bell size={17} />
        </button>

        {showNotifs && (
          <div
            className="aqua-card p-3 position-fixed end-0 mt-2"
            style={{
              top: '62px',
              right: '1rem',
              width: 'min(360px, calc(100vw - 2rem))',
              zIndex: 1060,
            }}
          >
            <div className="d-flex justify-content-end mb-1">
              <button
                type="button"
                className="btn btn-sm btn-link text-decoration-none aqua-text-muted p-0"
                onClick={() => setShowNotifs(false)}
              >
                Close
              </button>
            </div>
            <NotificationPanel compact maxItems={5} />
          </div>
        )}

        <div className="d-none d-md-flex align-items-center gap-2 px-2 py-1 rounded-3 aqua-surface">
          <User size={16} className="text-info" />
          <div className="lh-sm">
            <div className="small fw-semibold text-white">{user?.name || 'User'}</div>
            <div className="aqua-text-muted" style={{ fontSize: '0.7rem' }}>
              {ROLE_LABELS[role] || role}
            </div>
          </div>
        </div>

        <button
          type="button"
          className="btn btn-sm btn-outline-danger d-flex align-items-center gap-1"
          onClick={handleLogout}
        >
          <LogOut size={15} />
          <span className="d-none d-sm-inline">Logout</span>
        </button>
      </div>
    </header>
  );
}
