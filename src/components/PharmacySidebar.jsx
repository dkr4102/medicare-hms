import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { LayoutDashboard, Pill, Package, CreditCard, LogOut, Activity, User } from 'lucide-react';
import './PharmacyDashboard.css';

const PharmacySidebar = ({ onClose }) => {
    const navigate = useNavigate();
    const location = useLocation();
    const { logout, user } = useAuth();

    const menuItems = [
        { label: 'Dashboard', icon: <LayoutDashboard size={20} />, path: '/pharmacy-dashboard' },
        { label: 'Prescriptions', icon: <Pill size={20} />, path: '/pharmacy-prescriptions' },
        { label: 'Inventory', icon: <Package size={20} />, path: '/pharmacy-inventory' },
        { label: 'Billing', icon: <CreditCard size={20} />, path: '/pharmacy-billing' },
    ];

    const handleLogout = () => {
        logout();
        navigate('/hospital-login');
    };

    return (
        <aside className="pharmacy-sidebar">
            <div className="sidebar-logo">
                <div className="logo-icon" style={{ background: 'linear-gradient(135deg, #f59e0b, #d97706)' }}>
                    <Activity size={24} color="#fff" />
                </div>
                <div>
                    <h2 className="logo-text">HMS</h2>
                    <span className="logo-badge" style={{ color: 'var(--pharmacy-accent)' }}>Pharmacy</span>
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
                <div className="pharmacy-profile-card">
                    <div className="profile-avatar" style={{ background: '#f59e0b' }}>
                        <User size={20} color="#fff" />
                    </div>
                    <div className="profile-info">
                        <p className="profile-name">{user?.name?.split(' ')[0] || 'Pharmacist'}</p>
                        <p className="profile-role">Pharmacist</p>
                    </div>
                    <button className="logout-btn" onClick={handleLogout}>
                        <LogOut size={18} />
                    </button>
                </div>
            </div>
        </aside>
    );
};

export default PharmacySidebar;

