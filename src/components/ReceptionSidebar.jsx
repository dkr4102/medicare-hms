import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { LayoutDashboard, Calendar, Activity, Users, CreditCard, LogOut, User } from 'lucide-react';
import './ReceptionDashboard.css';

const ReceptionSidebar = ({ onClose }) => {
    const navigate = useNavigate();
    const location = useLocation();
    const { logout, user } = useAuth();

    const menuItems = [
        { label: 'Dashboard', icon: <LayoutDashboard size={20} />, path: '/reception-dashboard' },
        { label: 'Appointments', icon: <Calendar size={20} />, path: '/reception-appointments' },
        { label: 'Queue', icon: <Activity size={20} />, path: '/reception-queue' },
        { label: 'Patients', icon: <Users size={20} />, path: '/reception-patients' },
        { label: 'Billing', icon: <CreditCard size={20} />, path: '/reception-billing' },
    ];

    const handleLogout = () => {
        logout();
        navigate('/hospital-login');
    };

    return (
        <aside className="reception-sidebar">
            <div className="sidebar-logo">
                <div className="logo-icon" style={{ background: 'linear-gradient(135deg, #10b981, #059669)' }}>
                    <Activity size={24} color="#fff" />
                </div>
                <div>
                    <h2 className="logo-text">HMS</h2>
                    <span className="logo-badge" style={{ color: 'var(--reception-accent)' }}>Reception</span>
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

            <div className="sidebar-footer">
                <div className="reception-profile-card">
                    <div className="profile-avatar" style={{ background: '#10b981' }}>
                        <User size={20} color="#fff" />
                    </div>
                    <div className="profile-info">
                        <p className="profile-name">{user?.name?.split(' ')[0] || 'Staff'}</p>
                        <p className="profile-role">Receptionist</p>
                    </div>
                    <button className="logout-btn" onClick={handleLogout}>
                        <LogOut size={18} />
                    </button>
                </div>
            </div>
        </aside>
    );
};

export default ReceptionSidebar;

