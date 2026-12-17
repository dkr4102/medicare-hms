import React, { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Menu, Building2, Activity } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import PatientSidebar from './PatientSidebar';
import DoctorSidebar from './DoctorSidebar';
import ReceptionSidebar from './ReceptionSidebar';
import PharmacySidebar from './PharmacySidebar';
import AdminSidebar from './AdminSidebar';
import HospitalAdminSidebar from './HospitalAdminSidebar';
import ThemeToggle from './ThemeToggle';
import './AppLayout.css';

function AppLayout() {
    const location = useLocation();
    const { user } = useAuth();
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

    const getPortalMeta = (path) => {
        if (path.startsWith('/hospital-admin')) return { label: 'Hospital Administration', dept: 'Facility Command' };
        if (path.startsWith('/admin')) return { label: 'System Operations', dept: 'Multi-Tenant Admin' };
        if (path.startsWith('/doctor')) return { label: 'Clinical Care', dept: 'Physician Desk' };
        if (path.startsWith('/reception')) return { label: 'Front Desk & Triage', dept: 'Reception Desk' };
        if (path.startsWith('/patient')) return { label: 'Patient Care Portal', dept: 'Personal EHR' };
        if (path.startsWith('/pharmacy')) return { label: 'Dispensary Unit', dept: 'Pharmacy Control' };
        return { label: 'HMS Connect', dept: 'Clinical Network' };
    };

    const closeDrawer = () => setMobileMenuOpen(false);

    const getSidebar = () => {
        const path = location.pathname;

        if (path.startsWith('/hospital-admin'))
            return <HospitalAdminSidebar onClose={closeDrawer} />;

        if (path.startsWith('/admin'))
            return <AdminSidebar onClose={closeDrawer} />;

        if (path.startsWith('/doctor'))
            return <DoctorSidebar onClose={closeDrawer} />;

        if (path.startsWith('/reception'))
            return <ReceptionSidebar onClose={closeDrawer} />;

        if (path.startsWith('/patient'))
            return <PatientSidebar onClose={closeDrawer} />;

        if (path.startsWith('/pharmacy'))
            return <PharmacySidebar onClose={closeDrawer} />;

        return null;
    };

    const meta = getPortalMeta(location.pathname);
    const formattedDate = new Date().toLocaleDateString('en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
    });

    return (
        <div className="layout">
            <div
                className={`sidebar-backdrop ${mobileMenuOpen ? 'open' : ''}`}
                onClick={closeDrawer}
            />
            <div className={`sidebar-drawer-host ${mobileMenuOpen ? 'open' : ''}`}>
                {getSidebar()}
            </div>

            <div className="content">
                <header className="clinical-topbar">
                    <div className="clinical-topbar-left">
                        <button
                            type="button"
                            className="clinical-menu-btn"
                            aria-label="Toggle navigation menu"
                            onClick={() => setMobileMenuOpen((prev) => !prev)}
                        >
                            <Menu size={18} />
                        </button>

                        <span className="clinical-dept-badge">
                            <Activity size={14} />
                            <span>{meta.label}</span>
                        </span>

                        {user?.hospitalName && (
                            <span className="clinical-facility-chip">
                                <Building2 size={14} />
                                <span>{user.hospitalName}</span>
                            </span>
                        )}
                    </div>

                    <div className="clinical-topbar-right">
                        <span className="clinical-status-pill">
                            <span className="clinical-pulse-dot" />
                            <span>EHR Synced</span>
                        </span>
                        <span className="clinical-date-pill">{formattedDate}</span>
                        <ThemeToggle compact={false} />
                    </div>
                </header>

                <main style={{ flex: 1 }}>
                    <Outlet />
                </main>
            </div>
        </div>
    );
}

export default AppLayout;
