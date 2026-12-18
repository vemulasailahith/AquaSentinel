import { ArrowRight, Clock, RotateCcw, UserCheck } from 'lucide-react';
import { WORKFLOW_STEPS } from '../utils/constants';
import { formatDateTime, formatStatusLabel } from '../utils/formatters';
import StatusBadge from './StatusBadge';

export default function IssueTimeline({
  currentStatus,
  events = [],
  reopenCount = 0,
}) {
  const activeStepIndex = WORKFLOW_STEPS.indexOf(currentStatus);

  return (
    <div className="aqua-card p-3 p-md-4">
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
        <h6 className="mb-0 fw-semibold">Status &amp; Audit Timeline</h6>
        <div className="d-flex align-items-center gap-2">
          {reopenCount > 0 && (
            <span className="aqua-badge badge-status-reopened">
              <RotateCcw size={12} />
              Reopened {reopenCount}x
            </span>
          )}
          <StatusBadge status={currentStatus} />
        </div>
      </div>

      {/* Visible 6-stage workflow bar */}
      <div className="aqua-surface p-3 mb-4">
        <div className="d-flex flex-wrap align-items-center gap-2">
          {WORKFLOW_STEPS.map((step, index) => {
            const isReached =
              activeStepIndex >= 0
                ? index <= activeStepIndex
                : currentStatus === 'REOPENED' && index === 0;
            const isCurrent = step === currentStatus;
            return (
              <div key={step} className="d-flex align-items-center gap-2">
                <span
                  className="px-2 py-1 rounded-2 small fw-semibold"
                  style={{
                    fontSize: '0.72rem',
                    backgroundColor: isCurrent
                      ? 'rgba(34, 211, 238, 0.22)'
                      : isReached
                      ? 'rgba(20, 184, 166, 0.16)'
                      : 'rgba(148, 163, 184, 0.08)',
                    color: isCurrent
                      ? '#67e8f9'
                      : isReached
                      ? '#5eead4'
                      : '#64748b',
                    border: `1px solid ${
                      isCurrent
                        ? 'rgba(34, 211, 238, 0.5)'
                        : isReached
                        ? 'rgba(20, 184, 166, 0.35)'
                        : 'var(--aqua-border)'
                    }`,
                  }}
                >
                  {formatStatusLabel(step)}
                </span>
                {index < WORKFLOW_STEPS.length - 1 && (
                  <ArrowRight size={13} className="aqua-text-muted" />
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Chronological event history (preserved even across reopenings) */}
      {events.length === 0 ? (
        <div className="small aqua-text-muted">No status events recorded yet.</div>
      ) : (
        <div className="aqua-timeline">
          {events.map((evt, idx) => (
            <div key={evt.id || idx} className="aqua-timeline-item">
              <span className="aqua-timeline-dot" />
              <div className="aqua-surface p-3">
                <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-1">
                  <div className="d-flex flex-wrap align-items-center gap-2 small fw-semibold">
                    {evt.oldStatus ? (
                      <>
                        <span className="aqua-text-muted">{formatStatusLabel(evt.oldStatus)}</span>
                        <ArrowRight size={13} className="text-info" />
                        <span className="text-white">{formatStatusLabel(evt.newStatus)}</span>
                      </>
                    ) : (
                      <span className="text-white">
                        Created ({formatStatusLabel(evt.newStatus)})
                      </span>
                    )}
                  </div>
                  <span className="small aqua-text-muted d-flex align-items-center gap-1" style={{ fontSize: '0.76rem' }}>
                    <Clock size={12} />
                    {formatDateTime(evt.createdAt)}
                  </span>
                </div>

                {evt.note && (
                  <p className="small mb-1 text-light" style={{ opacity: 0.9 }}>
                    {evt.note}
                  </p>
                )}

                <div className="small aqua-text-muted d-flex align-items-center gap-1" style={{ fontSize: '0.76rem' }}>
                  <UserCheck size={12} className="text-info" />
                  <span>{evt.actorName || `User #${evt.actorId || 'System'}`}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
