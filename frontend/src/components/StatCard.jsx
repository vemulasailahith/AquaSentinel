export default function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  accent = '#22d3ee',
}) {
  return (
    <div className="aqua-card aqua-card-hover p-3 h-100">
      <div className="d-flex align-items-start justify-content-between gap-2">
        <div>
          <div className="small text-uppercase fw-semibold aqua-text-muted mb-1" style={{ fontSize: '0.74rem', letterSpacing: '0.04em' }}>
            {title}
          </div>
          <div className="fs-3 fw-bold text-white lh-sm">{value}</div>
          {subtitle && (
            <div className="small aqua-text-muted mt-1" style={{ fontSize: '0.78rem' }}>
              {subtitle}
            </div>
          )}
        </div>
        {Icon && (
          <div
            className="d-flex align-items-center justify-content-center rounded-3 flex-shrink-0"
            style={{
              width: 42,
              height: 42,
              backgroundColor: `${accent}20`,
              border: `1px solid ${accent}45`,
              color: accent,
            }}
          >
            <Icon size={20} />
          </div>
        )}
      </div>
    </div>
  );
}
