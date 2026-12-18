import { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Footer from '../components/Footer';
import Navbar from '../components/Navbar';
import Sidebar from '../components/Sidebar';
import { USER_ROLES } from '../utils/constants';

function getCoordinatorTitle(pathname) {
  if (pathname.includes('/triage')) return 'Triage & Duplicate Board';
  if (pathname.includes('/assign')) return 'Assign Field Technician';
  if (pathname.includes('/technicians')) return 'Technician Management';
  if (pathname.includes('/analytics')) return 'Service Performance Analytics';
  if (pathname.includes('/issues/')) return 'Complaint Inspection';
  if (pathname.includes('/issues')) return 'All Reported Issues';
  return 'Coordinator Dashboard';
}

export default function CoordinatorLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { pathname } = useLocation();

  return (
    <div className="aqua-shell">
      <Sidebar
        role={USER_ROLES.COORDINATOR}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />
      <div className="aqua-main-wrapper">
        <Navbar
          pageTitle={getCoordinatorTitle(pathname)}
          onOpenMobileMenu={() => setMobileOpen(true)}
        />
        <main className="aqua-content">
          <Outlet />
        </main>
        <Footer />
      </div>
    </div>
  );
}
