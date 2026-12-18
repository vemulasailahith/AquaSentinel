import { Outlet } from 'react-router-dom';
import { Droplets, ShieldCheck, Waves } from 'lucide-react';
import logo from '../assets/logo.svg';
import { API_MODE } from '../config/apiConfig';

export default function AuthLayout() {
  return (
    <div className="min-vh-100 d-flex flex-column justify-content-between py-4 px-3">
      <div className="container my-auto">
        <div className="row justify-content-center align-items-center g-4">
          <div className="col-lg-5 d-none d-lg-block pe-lg-4">
            <div className="d-flex align-items-center gap-3 mb-3">
              <img src={logo} alt="AquaSentinel" width={52} height={52} />
              <div>
                <h2 className="mb-0 fw-bold">AquaSentinel</h2>
                <div className="text-info small fw-medium">
                  Water Loss Reporting &amp; Response
                </div>
              </div>
            </div>
            <p className="fs-5 text-white fw-medium mb-4">
              Turn community water-loss reports into trackable repairs.
            </p>
            <div className="d-flex flex-column gap-3">
              <div className="aqua-surface p-3 d-flex align-items-start gap-3">
                <Droplets size={20} className="text-info flex-shrink-0 mt-1" />
                <div>
                  <div className="fw-semibold text-white">Citizen Reporting</div>
                  <div className="small aqua-text-muted">
                    Pinpoint leaks with GPS, maps, and photo evidence in seconds.
                  </div>
                </div>
              </div>
              <div className="aqua-surface p-3 d-flex align-items-start gap-3">
                <Waves size={20} className="text-info flex-shrink-0 mt-1" />
                <div>
                  <div className="fw-semibold text-white">Smart Coordination</div>
                  <div className="small aqua-text-muted">
                    Triage complaints, link duplicates, and dispatch field technicians.
                  </div>
                </div>
              </div>
              <div className="aqua-surface p-3 d-flex align-items-start gap-3">
                <ShieldCheck size={20} className="text-info flex-shrink-0 mt-1" />
                <div>
                  <div className="fw-semibold text-white">Transparent Audit Trail</div>
                  <div className="small aqua-text-muted">
                    Every repair step is logged from initial report to verified resolution.
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="col-12 col-sm-10 col-md-8 col-lg-6 col-xl-5">
            <div className="d-flex d-lg-none align-items-center justify-content-center gap-2 mb-3">
              <img src={logo} alt="AquaSentinel" width={38} height={38} />
              <div className="text-start">
                <div className="fw-bold text-white fs-5 lh-1">AquaSentinel</div>
                <small className="text-info">Water Loss Reporting &amp; Response</small>
              </div>
            </div>

            <div className="aqua-auth-card p-4 p-md-5">
              {API_MODE === 'mock' && (
                <div className="alert alert-info py-2 px-3 small mb-3">
                  <strong>Development Mock Mode:</strong> Running with local sample data. Switch{' '}
                  <code>VITE_API_MODE=api</code> in <code>.env</code> for Spring Boot.
                </div>
              )}
              <Outlet />
            </div>
          </div>
        </div>
      </div>

      <div className="text-center small aqua-text-muted pt-3">
        AquaSentinel Civic Water Conservation Platform
      </div>
    </div>
  );
}
