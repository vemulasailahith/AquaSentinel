import { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Footer from '../components/Footer';
import Navbar from '../components/Navbar';
import Sidebar from '../components/Sidebar';
import { USER_ROLES } from '../utils/constants';

function getReporterTitle(pathname) {
  if (pathname.includes('/report')) return 'Report Water Loss';
  if (pathname.includes('/feedback')) return 'Submit Feedback';
  if (pathname.includes('/issues/')) return 'Complaint Details';
  if (pathname.includes('/issues')) return 'My Submitted Issues';
  return 'Reporter Dashboard';
}

export default function ReporterLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { pathname } = useLocation();

  return (
    <div className="aqua-shell">
      <Sidebar
        role={USER_ROLES.REPORTER}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />
      <div className="aqua-main-wrapper">
        <Navbar
          pageTitle={getReporterTitle(pathname)}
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
