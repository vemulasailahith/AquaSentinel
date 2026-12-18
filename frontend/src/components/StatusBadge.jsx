import { formatStatusLabel } from '../utils/formatters';

const STATUS_STYLE_MAP = {
  OPEN: 'badge-status-open',
  ASSIGNED: 'badge-status-assigned',
  ACCEPTED: 'badge-status-accepted',
  INSPECTING: 'badge-status-inspecting',
  IN_PROGRESS: 'badge-status-in-progress',
  RESOLVED: 'badge-status-resolved',
  DUPLICATE: 'badge-status-duplicate',
  REOPENED: 'badge-status-reopened',
};

export default function StatusBadge({ status }) {
  const normalized = String(status || 'OPEN').toUpperCase();
  const badgeClass = STATUS_STYLE_MAP[normalized] || 'badge-status-duplicate';

  return (
    <span className={`aqua-badge ${badgeClass}`}>
      <span
        style={{
          width: 6,
          height: 6,
          borderRadius: '50%',
          backgroundColor: 'currentColor',
        }}
      />
      {formatStatusLabel(normalized)}
    </span>
  );
}
