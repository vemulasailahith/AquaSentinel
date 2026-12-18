import { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Footer from '../components/Footer';
import Navbar from '../components/Navbar';
import Sidebar from '../components/Sidebar';
import { USER_ROLES } from '../utils/constants';

function getTechnicianTitle(pathname) {
  if (pathname.includes('/resolve')) return 'Submit Repair Resolution';
  if (pathname.includes('/progress')) return 'Update Repair Progress';
  if (pathname.includes('/work-orders/')) return 'Work Order Details';
  if (pathname.includes('/work-orders')) return 'My Work Orders';
  return 'Field Technician Dashboard';
}

export default function TechnicianLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { pathname } = useLocation();

  return (
    <div className="aqua-shell">
      <Sidebar
        role={USER_ROLES.TECHNICIAN}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />
      <div className="aqua-main-wrapper">
        <Navbar
          pageTitle={getTechnicianTitle(pathname)}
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
