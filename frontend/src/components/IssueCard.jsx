import { Calendar, Eye, MapPin } from 'lucide-react';
import PriorityBadge from './PriorityBadge';
import StatusBadge from './StatusBadge';
import { formatDate } from '../utils/formatters';

export default function IssueCard({ issue, onView, actionLabel = 'View Details' }) {
  return (
    <div className="aqua-card aqua-card-hover p-3 h-100 d-flex flex-column justify-content-between">
      <div>
        <div className="d-flex align-items-center justify-content-between gap-2 mb-2">
          <span className="small fw-bold text-info">#{issue.id}</span>
          <div className="d-flex align-items-center gap-1">
            <PriorityBadge priority={issue.priority} />
            <StatusBadge status={issue.status} />
          </div>
        </div>

        <h6 className="mb-1 text-white">{issue.category}</h6>
        <p className="small aqua-text-muted mb-2" style={{ display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
          {issue.description}
        </p>
      </div>

      <div className="pt-2 border-top" style={{ borderColor: 'var(--aqua-border)' }}>
        <div className="d-flex align-items-center gap-1 small aqua-text-muted mb-1">
          <MapPin size={13} className="text-info flex-shrink-0" />
          <span className="text-truncate">{issue.address}</span>
        </div>
        <div className="d-flex align-items-center justify-content-between gap-2 mt-2">
          <span className="small aqua-text-muted d-flex align-items-center gap-1">
            <Calendar size={13} />
            {formatDate(issue.createdAt || issue.observedAt)}
          </span>
          {onView && (
            <button
              type="button"
              className="btn btn-sm btn-aqua-outline d-inline-flex align-items-center gap-1"
              onClick={() => onView(issue)}
            >
              <Eye size={14} />
              {actionLabel}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
