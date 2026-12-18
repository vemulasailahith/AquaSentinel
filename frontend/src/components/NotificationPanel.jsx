import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  Bell,
  CheckCheck,
  CheckCircle2,
  ClipboardCheck,
  Droplets,
  RefreshCw,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { getNotifications, markNotificationRead } from '../services/notificationService';
import { formatRelativeTime } from '../utils/formatters';
import { USER_ROLES } from '../utils/constants';

const TYPE_META = {
  OVERDUE: { icon: AlertTriangle, color: '#ef4444', label: 'Overdue Alert' },
  NEW_COMPLAINT: { icon: Droplets, color: '#22d3ee', label: 'New Report' },
  ASSIGNMENT: { icon: ClipboardCheck, color: '#f97316', label: 'Assignment' },
  STATUS_CHANGE: { icon: RefreshCw, color: '#14b8a6', label: 'Status Update' },
  RESOLUTION: { icon: CheckCircle2, color: '#22c55e', label: 'Resolved' },
};

export default function NotificationPanel({ compact = false, maxItems = 6 }) {
  const { role } = useAuth();
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [source, setSource] = useState('api');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getNotifications(role);
      setItems(res.items || []);
      setSource(res.source || 'api');
    } catch (err) {
      setError(err.message || 'Unable to load notifications.');
    } finally {
      setLoading(false);
    }
  }, [role]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const handleOpen = async (item) => {
    if (!item.read) {
      try {
        await markNotificationRead(item.id);
        setItems((prev) =>
          prev.map((n) => (n.id === item.id ? { ...n, read: true } : n))
        );
      } catch {
        // Keep navigation working even if mark-read fails
      }
    }

    if (!item.issueId) return;
    if (role === USER_ROLES.REPORTER) {
      navigate(`/reporter/issues/${item.issueId}`);
    } else if (role === USER_ROLES.COORDINATOR) {
      navigate(`/coordinator/issues/${item.issueId}`);
    } else if (role === USER_ROLES.TECHNICIAN) {
      navigate('/technician/work-orders');
    }
  };

  const unreadCount = items.filter((n) => !n.read).length;
  const visibleItems = items.slice(0, maxItems);

  return (
    <div className={compact ? '' : 'aqua-card p-3 h-100'}>
      <div className="d-flex align-items-center justify-content-between mb-3">
        <div className="d-flex align-items-center gap-2">
          <Bell size={18} className="text-info" />
          <h6 className="mb-0 fw-semibold">Notifications</h6>
          {unreadCount > 0 && (
            <span className="badge rounded-pill bg-info text-dark">{unreadCount}</span>
          )}
        </div>
        <div className="d-flex align-items-center gap-2">
          {source !== 'api' && (
            <span className="badge bg-secondary-subtle text-secondary border border-secondary-subtle" style={{ fontSize: '0.68rem' }}>
              {source === 'mock' ? 'Mock Feed' : 'Placeholder Feed'}
            </span>
          )}
          <button
            type="button"
            className="btn btn-sm btn-aqua-outline py-1 px-2"
            onClick={loadNotifications}
            title="Refresh notifications"
          >
            <RefreshCw size={13} />
          </button>
        </div>
      </div>

      {error && <div className="alert alert-danger py-2 small mb-2">{error}</div>}

      {loading ? (
        <div className="small aqua-text-muted py-3 text-center">Loading alerts...</div>
      ) : visibleItems.length === 0 ? (
        <div className="small aqua-text-muted py-4 text-center">
          No notifications right now.
        </div>
      ) : (
        <div className="d-flex flex-column gap-2">
          {visibleItems.map((item) => {
            const meta = TYPE_META[item.type] || TYPE_META.STATUS_CHANGE;
            const Icon = meta.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleOpen(item)}
                className="text-start btn p-2 rounded-3 border w-100"
                style={{
                  backgroundColor: item.read
                    ? 'rgba(14, 23, 41, 0.55)'
                    : 'rgba(6, 182, 212, 0.08)',
                  borderColor: item.read
                    ? 'var(--aqua-border)'
                    : 'rgba(34, 211, 238, 0.35)',
                }}
              >
                <div className="d-flex align-items-start gap-2">
                  <div
                    className="rounded-2 p-1 flex-shrink-0 mt-1"
                    style={{ backgroundColor: `${meta.color}20`, color: meta.color }}
                  >
                    <Icon size={15} />
                  </div>
                  <div className="flex-grow-1 min-w-0">
                    <div className="d-flex align-items-center justify-content-between gap-2">
                      <span className="small fw-semibold text-white text-truncate">
                        {item.title}
                      </span>
                      <span className="small aqua-text-muted flex-shrink-0" style={{ fontSize: '0.7rem' }}>
                        {formatRelativeTime(item.createdAt)}
                      </span>
                    </div>
                    <div className="small aqua-text-muted mt-1" style={{ fontSize: '0.8rem' }}>
                      {item.message}
                    </div>
                  </div>
                  {item.read && (
                    <CheckCheck size={14} className="aqua-text-muted flex-shrink-0 mt-1" />
                  )}
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
