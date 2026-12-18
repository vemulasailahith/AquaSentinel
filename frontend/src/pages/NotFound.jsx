import { Link } from 'react-router-dom';
import { Droplets } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';

export default function NotFound() {
  const { isAuthenticated, homeRoute } = useAuth();

  return (
    <div className="min-vh-100 d-flex align-items-center justify-content-center p-4 text-center">
      <div className="aqua-card p-5" style={{ maxWidth: 460 }}>
        <Droplets size={44} className="text-info mb-3" />
        <h2 className="fw-bold mb-2">404 — Page Not Found</h2>
        <p className="small aqua-text-muted mb-4">
          The AquaSentinel page you are looking for does not exist or has been moved.
        </p>
        <Link to={isAuthenticated ? homeRoute : '/login'} className="btn btn-aqua px-4">
          {isAuthenticated ? 'Return to Dashboard' : 'Go to Login'}
        </Link>
      </div>
    </div>
  );
}
