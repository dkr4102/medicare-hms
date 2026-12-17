import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { LayoutDashboard, Calendar, FileText, Settings, LogOut, Activity, Plus } from 'lucide-react';
import './AppLayout.css';

const PatientSidebar = ({ onClose }) => {
    const navigate = useNavigate();
    const location = useLocation();
    const { logout, user } = useAuth();

    const menuItems = [
        { label: 'Overview', icon: <LayoutDashboard size={20} />, path: '/patient-dashboard' },
        { label: 'Appointments', icon: <Calendar size={20} />, path: '/patient-appointments' },
        { label: 'Records', icon: <FileText size={20} />, path: '/patient-records' },
        { label: 'Settings', icon: <Settings size={20} />, path: '/patient-settings' },
        { label: 'Book Visit', icon: <Plus size={20} />, path: '/patient-book-appointment' },
    ];

    const handleLogout = () => {
        logout();
        navigate('/patient-login');
    };

    return (
        <aside className="sidebar-wrapper">
            <div className="sidebar-logo-area">
                <div className="sidebar-logo-icon" style={{ background: 'linear-gradient(135deg, #0d9488, #0284c7)' }}>
                    <Activity size={24} color="#fff" />
                </div>
                <div>
                    <h2 className="sidebar-logo-text">HMS</h2>
                    <span style={{ fontSize: '0.7rem', color: 'var(--color-accent)', fontWeight: '800', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                        {user?.name ? `${user.name.split(' ')[0]}'s Panel` : 'Patient Panel'}
                    </span>
                </div>
            </div>

            <nav className="sidebar-nav-list">
                {menuItems.map((item) => (
                    <div
                        key={item.path}
                        className={`sidebar-nav-item ${location.pathname === item.path ? 'active' : ''}`}
                        onClick={() => {
                            navigate(item.path);
                            if (onClose) onClose();
                        }}
                    >
                        {item.icon}
                        <span>{item.label}</span>
                    </div>
                ))}
            </nav>

            <div className="sidebar-footer">
                <button className="sidebar-logout-btn" onClick={handleLogout}>
                    <LogOut size={20} />
                    <span>Logout</span>
                </button>
            </div>
        </aside>
    );
};

export default PatientSidebar;
