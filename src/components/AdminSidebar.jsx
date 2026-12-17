import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Shield, LayoutDashboard, Settings, LogOut, Activity } from 'lucide-react';
import './AppLayout.css';

const AdminSidebar = ({ onClose }) => {
    const navigate = useNavigate();
    const location = useLocation();
    const { logout } = useAuth();

    const menuItems = [
        { label: 'Overview', icon: <Shield size={20} />, path: '/admin-dashboard' },
        { label: 'Institutions', icon: <LayoutDashboard size={20} />, path: '/admin-dashboard' },
        { label: 'Settings', icon: <Settings size={20} />, path: '/admin-settings' },
    ];

    const handleLogout = () => {
        logout();
        navigate('/admin-login');
    };

    return (
        <aside className="sidebar-wrapper">
            <div className="sidebar-logo-area">
                <div className="sidebar-logo-icon" style={{ background: 'linear-gradient(135deg, #ef4444, #dc2626)' }}>
                    <Activity size={24} color="#fff" />
                </div>
                <div>
                    <h2 className="sidebar-logo-text">HMS</h2>
                    <span style={{ fontSize: '0.7rem', color: '#ef4444', fontWeight: '800', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Super Admin</span>
                </div>
            </div>

            <nav className="sidebar-nav-list">
                {menuItems.map((item) => (
                    <div
                        key={item.label + item.path}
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

export default AdminSidebar;
