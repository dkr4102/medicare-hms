import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Calendar, Users, FileText, Settings, LogOut, Activity, User } from 'lucide-react';
import './DoctorDashboard.css';

const DoctorSidebar = ({ onClose }) => {
    const navigate = useNavigate();
    const location = useLocation();
    const { logout, user } = useAuth();

    const menuItems = [
        { label: 'Appointments', icon: <Calendar size={20} />, path: '/doctor-dashboard' },
        { label: 'My Patients', icon: <Users size={20} />, path: '/doctor-patients' },
        { label: 'Records', icon: <FileText size={20} />, path: '/doctor-records' },
        { label: 'Settings', icon: <Settings size={20} />, path: '/doctor-settings' },
    ];

    const handleLogout = () => {
        logout();
        navigate('/hospital-login');
    };

    return (
        <aside className="doctor-sidebar">
            <div className="sidebar-logo">
                <div className="logo-icon">
                    <Activity size={24} color="#fff" />
                </div>
                <div>
                    <h2 className="logo-text">HMS</h2>
                    <span className="logo-badge">Doctor</span>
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
                <div className="doctor-profile-card">
                    <div className="profile-avatar">
                        <User size={20} color="#fff" />
                    </div>
                    <div className="profile-info">
                        <p className="profile-name">Dr. {user?.name?.split(' ')[0] || 'Doctor'}</p>
                        <p className="profile-role">{user?.specialization || 'Consultant'}</p>
                    </div>
                    <button className="logout-btn" onClick={handleLogout}>
                        <LogOut size={18} />
                    </button>
                </div>
            </div>
        </aside>
    );
};

export default DoctorSidebar;

