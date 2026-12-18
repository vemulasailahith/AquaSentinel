const PRIORITY_MAP = {
  LOW: {
    bg: 'rgba(148, 163, 184, 0.14)',
    color: '#cbd5e1',
    border: 'rgba(148, 163, 184, 0.35)',
  },
  MEDIUM: {
    bg: 'rgba(234, 179, 8, 0.14)',
    color: '#fde047',
    border: 'rgba(234, 179, 8, 0.35)',
  },
  HIGH: {
    bg: 'rgba(249, 115, 22, 0.16)',
    color: '#fdba74',
    border: 'rgba(249, 115, 22, 0.4)',
  },
  CRITICAL: {
    bg: 'rgba(239, 68, 68, 0.18)',
    color: '#fca5a5',
    border: 'rgba(239, 68, 68, 0.45)',
  },
};

export default function PriorityBadge({ priority }) {
  const normalized = String(priority || 'MEDIUM').toUpperCase();
  const style = PRIORITY_MAP[normalized] || PRIORITY_MAP.MEDIUM;

  return (
    <span
      className="aqua-badge"
      style={{
        backgroundColor: style.bg,
        color: style.color,
        borderColor: style.border,
      }}
    >
      {normalized}
    </span>
  );
}
