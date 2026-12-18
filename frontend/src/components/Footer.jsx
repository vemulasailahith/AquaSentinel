import { Droplets } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="border-top px-4 py-3 mt-auto" style={{ borderColor: 'var(--aqua-border)' }}>
      <div className="d-flex flex-column flex-sm-row align-items-center justify-content-between gap-2 small aqua-text-muted">
        <div className="d-flex align-items-center gap-2">
          <Droplets size={15} className="text-info" />
          <span>
            <strong className="text-white">AquaSentinel</strong> — Turn community water-loss reports into trackable repairs.
          </span>
        </div>
        <div>Water Conservation &amp; Smart City Operations</div>
      </div>
    </footer>
  );
}
