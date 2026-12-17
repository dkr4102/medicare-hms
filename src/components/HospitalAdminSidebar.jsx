import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { LayoutDashboard, Users, LogOut, Activity, User } from 'lucide-react';
import './HospitalAdminDashboard.css';

const HospitalAdminSidebar = ({ onClose }) => {
    const navigate = useNavigate();
    const location = useLocation();
    const { logout, user } = useAuth();

    const menuItems = [
        { label: 'Overview', icon: <LayoutDashboard size={20} />, path: '/hospital-admin-dashboard' },
        { label: 'Staff Management', icon: <Users size={20} />, path: '/hospital-admin-staff' },
    ];

    const handleLogout = () => {
        logout();
        navigate('/hospital-login');
    };

    return (
        <aside className="hospital-admin-sidebar">
            <div className="sidebar-logo">
                <div className="logo-icon">
                    <Activity size={24} color="#fff" />
                </div>
                <div>
                    <h2 className="logo-text">HMS</h2>
                    <span className="logo-badge">Hospital Admin</span>
                </div>
            </div>

            <nav className="sidebar-nav">
                {menuItems.map((item) => (
                    <div
                        key={item.label}
                        className={`nav-item ${location.pathname === item.path ? 'active' : ''}`}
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

            <div className="sidebar-footer" style={{ padding: '0.85rem', borderTop: '1px solid var(--divider-color)' }}>
                <div className="doctor-profile-card" style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <div className="profile-avatar" style={{ background: 'linear-gradient(135deg, #7c3aed, #0284c7)', width: '34px', height: '34px', borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <User size={18} color="#fff" />
                    </div>
                    <div className="profile-info" style={{ flex: 1 }}>
                        <p className="profile-name" style={{ fontWeight: 'bold', margin: 0, fontSize: '0.9rem', color: 'var(--text-primary)' }}>{user?.name?.split(' ')[0] || 'Admin'}</p>
                        <p className="profile-role" style={{ color: 'var(--text-muted)', fontSize: '0.75rem', margin: 0 }}>Manager</p>
                    </div>
                    <button onClick={handleLogout} className="logout-btn" title="Logout">
                        <LogOut size={18} />
                    </button>
                </div>
            </div>
        </aside>
    );
};

export default HospitalAdminSidebar;

