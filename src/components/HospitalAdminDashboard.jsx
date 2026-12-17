import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { LayoutDashboard, Users, Stethoscope, FileText, Settings, LogOut, Plus, Search, Mail, Phone, Trash2, CheckCircle, Menu, X } from 'lucide-react';
import { api } from '../services/api';
import { dbService } from '../services/db_service';

const HospitalAdminDashboard = ({ activeTab: propTab }) => {
    const navigate = useNavigate();
    const [user] = useState(JSON.parse(localStorage.getItem('user') || '{}'));
    const [activeTab, setActiveTab] = useState(propTab || 'Overview');

    useEffect(() => {
        if (propTab) setActiveTab(propTab);
    }, [propTab]);

    const handleLogout = () => {
        localStorage.removeItem('user');
        navigate('/hospital-login');
    };

    if (!user.hospitalId) {
        return <div style={{ padding: '2rem', color: 'var(--text-primary)' }}>Error: No Hospital Context. Please Login Again.</div>;
    }

    return (
        <div style={styles.dashboardWrapper}>
            <header style={styles.header}>
                <h1 style={styles.pageTitle}>{activeTab} Management</h1>
                <div style={styles.headerRight}>
                    <div style={{ color: 'var(--text-muted)' }}>{new Date().toLocaleDateString()}</div>
                </div>
            </header>

            <div style={styles.content}>
                {activeTab === 'Overview' && <OverviewView user={user} />}
                {activeTab === 'Staff Management' && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
                        <UsersView user={user} role="doctor" title="Doctor" />
                        <UsersView user={user} role="reception" title="Receptionist" />
                        <UsersView user={user} role="pharmacy" title="Pharmacist" />
                        <UsersView user={user} role="lab" title="Lab Technician" />
                    </div>
                )}
            </div>
        </div>
    );
};

const OverviewView = ({ user }) => {
    const [stats, setStats] = useState({ doctors: 0, staff: 0, patients: 0 });

    useEffect(() => {
        const unsubUsers = dbService.subscribeToHospitalUsers(user.hospitalId, '', (staffList) => {
            setStats((prev) => ({
                ...prev,
                doctors: staffList.filter((u) => u.role === 'doctor').length,
                staff: staffList.filter((u) => u.role === 'reception').length,
                pharmacy: staffList.filter((u) => u.role === 'pharmacy').length,
                lab: staffList.filter((u) => u.role === 'lab').length,
            }));
        });

        const unsubPatients = dbService.subscribeToPatients(
            (patientsList) => setStats((prev) => ({ ...prev, patients: patientsList.length })),
            { includeAll: true }
        );

        return () => {
            unsubUsers();
            unsubPatients();
        };
    }, [user.hospitalId]);

    return (
        <div style={styles.grid}>
            <div style={styles.dashboardGrid}>
                <StatCard title="Doctors" value={stats.doctors} icon={<Stethoscope color="#3b82f6" />} />
                <StatCard title="Reception" value={stats.staff} icon={<Users color="#22c55e" />} />
                <StatCard title="Pharmacy" value={stats.pharmacy || 0} icon={<Plus color="#10b981" />} />
                <StatCard title="Lab" value={stats.lab || 0} icon={<Plus color="#8b5cf6" />} />
                <StatCard title="Patients" value={stats.patients} icon={<FileText color="#ec4899" />} />
            </div>
            <div style={styles.card}>
                <h3 style={styles.cardTitle}>Hospital Insights</h3>
                <p style={{ color: 'var(--text-muted)', marginTop: '1rem' }}>
                    Welcome to the {user.hospitalName} Dashboard. You are currently managing {stats.doctors} doctors and {stats.staff} staff members.
                </p>
            </div>
        </div>
    );
};

const UsersView = ({ user, role, title }) => {
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showModal, setShowModal] = useState(false);

    useEffect(() => {
        const unsubscribe = dbService.subscribeToHospitalUsers(user.hospitalId, role, (list) => {
            setUsers(list);
            setLoading(false);
        });
        return () => unsubscribe();
    }, [user.hospitalId, role]);

    const handleDelete = async (id) => {
        if (window.confirm('Remove this user?')) {
            await api.deleteUser(id);
            setUsers((prev) => prev.filter((u) => u.id !== id));
        }
    };

    return (
        <div style={styles.card}>
            <div style={styles.cardHeader}>
                <h3 style={styles.cardTitle}>{title} Directory</h3>
                <button style={styles.primaryBtn} onClick={() => setShowModal(true)}>
                    <Plus size={18} /> Add {title}
                </button>
            </div>

            <div className="table-container">
                <table style={styles.table}>
                    <thead>
                        <tr>
                            <th style={styles.th}>Name</th>
                            <th style={styles.th}>Email</th>
                            <th style={styles.th}>Role / Dept</th>
                            {role === 'doctor' && <th style={styles.th}>Specialization</th>}
                            <th style={styles.th}>Joined</th>
                            <th style={styles.th}>Action</th>
                        </tr>
                    </thead>
                    <tbody>
                        {users.map(u => (
                            <tr key={u.id} style={styles.tr}>
                                <td style={styles.td}><div style={{ fontWeight: 'bold', color: 'var(--text-primary)' }}>{u.name}</div></td>
                                <td style={styles.td}>{u.email}</td>
                                <td style={styles.td}><span style={styles.tag}>{u.role}</span></td>
                                {role === 'doctor' && <td style={styles.td}>{u.specialization || '-'}</td>}
                                <td style={styles.td}>{u.createdAt ? new Date(u.createdAt).toLocaleDateString() : (u.joinedAt ? new Date(u.joinedAt).toLocaleDateString() : '--')}</td>
                                <td style={styles.td}>
                                    <button onClick={() => handleDelete(u.id)} style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer' }}><Trash2 size={18} /></button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {showModal && (
                <AddUserModal
                    user={user}
                    role={role}
                    title={title}
                    onClose={() => setShowModal(false)}
                />
            )}
        </div>
    );
};

const AddUserModal = ({ user, role, title, onClose }) => {
    const [formData, setFormData] = useState({ name: '', email: '', password: '', role, specialization: '', contact: '' });
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            await api.registerHospitalUser({ ...formData, hospitalId: user.hospitalId, hospitalName: user.hospitalName });
            alert(`${title} Added Successfully!`);
            onClose();
        } catch (err) { alert('Error: ' + err.message); } finally { setLoading(false); }
    };

    return (
        <div style={styles.overlay}>
            <div style={styles.modal}>
                <h3 style={{ ...styles.cardTitle, marginBottom: '1.5rem' }}>Add New {title}</h3>
                <form onSubmit={handleSubmit} style={styles.form}>
                    <div style={styles.formGroup}>
                        <label style={styles.label}>Full Name</label>
                        <input type="text" required value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })} style={styles.input} />
                    </div>
                    <div style={styles.formGroup}>
                        <label style={styles.label}>Email</label>
                        <input type="email" required value={formData.email} onChange={e => setFormData({ ...formData, email: e.target.value })} style={styles.input} />
                    </div>
                    <div style={styles.formGroup}>
                        <label style={styles.label}>Password</label>
                        <input type="password" required value={formData.password} onChange={e => setFormData({ ...formData, password: e.target.value })} style={styles.input} />
                    </div>

                    {role === 'Doctor' && (
                        <div style={styles.formGroup}>
                            <label style={styles.label}>Specialization</label>
                            <input type="text" required value={formData.specialization} onChange={e => setFormData({ ...formData, specialization: e.target.value })} style={styles.input} placeholder="e.g. Cardiology" />
                        </div>
                    )}

                    <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem' }}>
                        <button type="submit" style={{ ...styles.primaryBtn, flex: 1 }}>Add {title}</button>
                        <button type="button" onClick={onClose} style={{ ...styles.primaryBtn, background: '#334155', flex: 1 }}>Cancel</button>
                    </div>
                </form>
            </div>
        </div>
    );
};

const NavItem = ({ icon, label, active, onClick }) => (
    <div onClick={onClick} style={{ ...styles.navItem, ...(active ? styles.navItemActive : {}) }}>
        {icon}
        <span>{label}</span>
    </div>
);

const StatCard = ({ title, value, icon }) => (
    <div style={styles.statCard}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div>
                <div style={{ color: 'var(--text-muted)', fontSize: '0.84rem', marginBottom: '0.35rem', fontWeight: '600' }}>{title}</div>
                <div style={{ fontSize: '1.55rem', fontWeight: '800', color: 'var(--text-primary)' }}>{value}</div>
            </div>
            <div style={{ padding: '8px', background: 'var(--surface-pill)', borderRadius: '10px' }}>
                {icon}
            </div>
        </div>
    </div>
);

const styles = {
    dashboardWrapper: { padding: '1.25rem 1.5rem' },
    container: { display: 'flex', minHeight: '100vh', background: 'transparent', color: 'var(--text-primary)' },
    sidebar: { width: '232px', background: 'var(--glass-sidebar)', backdropFilter: 'var(--glass-blur)', borderRight: '1px solid var(--glass-border-subtle)', display: 'flex', flexDirection: 'column', position: 'sticky', top: 0, height: '100vh' },
    logoArea: { padding: '1.25rem', borderBottom: '1px solid var(--divider-color)' },
    userInfo: { padding: '1rem', display: 'flex', alignItems: 'center', gap: '0.85rem', borderBottom: '1px solid var(--divider-color)' },
    avatar: { width: '34px', height: '34px', background: 'var(--color-primary)', color: '#fff', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold' },
    nav: { padding: '1rem', display: 'flex', flexDirection: 'column', gap: '0.4rem' },
    navItem: { display: 'flex', alignItems: 'center', gap: '0.85rem', padding: '0.75rem', borderRadius: '11px', color: 'var(--text-muted)', cursor: 'pointer', transition: 'all 0.2s' },
    navItemActive: { background: 'var(--color-primary)', color: '#fff' },
    logoutArea: { marginTop: 'auto', padding: '1rem', borderTop: '1px solid var(--divider-color)' },
    logoutBtn: { display: 'flex', alignItems: 'center', gap: '0.7rem', background: 'transparent', border: 'none', color: '#ef4444', cursor: 'pointer', fontSize: '0.9rem' },
    main: { flex: 1, padding: '1.25rem', overflowY: 'auto' },
    header: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' },
    pageTitle: { fontSize: '1.5rem', fontWeight: '800', color: 'var(--text-primary)' },
    headerRight: { display: 'flex', gap: '0.75rem', alignItems: 'center' },
    content: { display: 'flex', flexDirection: 'column', gap: '1.25rem' },
    grid: { display: 'flex', flexDirection: 'column', gap: '1.25rem' },
    dashboardGrid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' },
    statCard: { background: 'var(--glass-bg)', backdropFilter: 'var(--glass-blur)', WebkitBackdropFilter: 'var(--glass-blur)', padding: '1.1rem 1.25rem', borderRadius: '18px', border: '1px solid var(--glass-border-subtle)', boxShadow: 'var(--glass-highlight), var(--glass-shadow)' },
    card: { background: 'var(--glass-bg)', backdropFilter: 'var(--glass-blur)', WebkitBackdropFilter: 'var(--glass-blur)', padding: '1.2rem', borderRadius: '18px', border: '1px solid var(--glass-border-subtle)', boxShadow: 'var(--glass-highlight), var(--glass-shadow)' },
    cardHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' },
    cardTitle: { fontSize: '1.05rem', fontWeight: '700', color: 'var(--text-primary)' },
    primaryBtn: { background: 'linear-gradient(135deg, #0284c7, #0d9488)', color: '#fff', border: 'none', padding: '8px 16px', borderRadius: '10px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px', fontWeight: '600', fontSize: '0.86rem' },
    table: { width: '100%', borderCollapse: 'collapse' },
    th: { textAlign: 'left', padding: '0.75rem 0.9rem', color: 'var(--text-muted)', fontSize: '0.78rem', borderBottom: '1px solid var(--divider-color)' },
    td: { padding: '0.75rem 0.9rem', borderBottom: '1px solid var(--divider-color)', fontSize: '0.88rem', color: 'var(--text-primary)' },
    tr: { transition: 'background 0.2s' },
    tag: { background: 'var(--surface-pill)', color: 'var(--color-primary)', padding: '3px 10px', borderRadius: '9999px', fontSize: '0.72rem', fontWeight: '700', textTransform: 'capitalize' },
    placeholder: { padding: '2.5rem', textAlign: 'center', color: 'var(--text-muted)', border: '2px dashed var(--divider-color)', borderRadius: '14px' },
    overlay: { position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'var(--glass-overlay)', backdropFilter: 'blur(8px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1050 },
    modal: { background: 'var(--glass-modal)', backdropFilter: 'var(--glass-blur)', WebkitBackdropFilter: 'var(--glass-blur)', width: '90%', maxWidth: '450px', borderRadius: '20px', padding: '1.5rem', border: '1px solid var(--glass-border-subtle)', boxShadow: 'var(--glass-highlight), 0 25px 50px -12px rgba(0,0,0,0.35)' },
    form: { display: 'flex', flexDirection: 'column', gap: '0.85rem' },
    formGroup: { display: 'flex', flexDirection: 'column', gap: '0.35rem' },
    label: { fontSize: '0.84rem', color: 'var(--text-muted)', fontWeight: '600' },
    input: { background: 'var(--input-bg)', border: '1px solid var(--input-border)', padding: '8px 11px', borderRadius: '10px', color: 'var(--text-primary)', fontSize: '0.92rem', outline: 'none' }
};

const Sidebar = ({ activeTab, setActiveTab, user, handleLogout, isOpen, setOpen }) => (
    <>
        {/* Overlay for mobile */}
        {isOpen && <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.5)', zIndex: 1050 }} onClick={() => setOpen(false)} />}

        <aside style={{
            ...styles.sidebar,
            left: isOpen ? 0 : '-280px',
            position: 'fixed',
            zIndex: 1100,
            transition: 'left 0.3s ease'
        }} className={isOpen ? 'sidebar-open' : 'sidebar-desktop'}>
            <div style={styles.logoArea}>
                <h2 style={{ color: 'var(--text-primary)', fontSize: '1.5rem', fontWeight: 'bold' }}>HMS <span style={{ color: 'var(--color-primary)' }}>Admin</span></h2>
            </div>
            <div style={styles.userInfo}>
                <div style={styles.avatar}>{user.name ? user.name[0] : 'A'}</div>
                <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 'bold', fontSize: '0.9rem', color: 'var(--text-primary)' }}>{user.name || 'Admin'}</div>
                    <div style={{ fontSize: '0.75rem', color: '#94a3b8', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{user.hospitalName}</div>
                </div>
            </div>
            <nav style={styles.nav}>
                <NavItem icon={<LayoutDashboard size={20} />} label="Overview" active={activeTab === 'Overview'} onClick={() => { setActiveTab('Overview'); setOpen(false); }} />
                <NavItem icon={<Stethoscope size={20} />} label="Doctors" active={activeTab === 'Doctors'} onClick={() => { setActiveTab('Doctors'); setOpen(false); }} />
                <NavItem icon={<Users size={20} />} label="Reception" active={activeTab === 'Staff'} onClick={() => { setActiveTab('Staff'); setOpen(false); }} />
                <NavItem icon={<Plus size={20} />} label="Pharmacy Staff" active={activeTab === 'Pharmacy'} onClick={() => { setActiveTab('Pharmacy'); setOpen(false); }} />
                <NavItem icon={<Plus size={20} />} label="Lab Staff" active={activeTab === 'Lab'} onClick={() => { setActiveTab('Lab'); setOpen(false); }} />
            </nav>
            <div style={styles.logoutArea}>
                <button style={styles.logoutBtn} onClick={handleLogout}>
                    <LogOut size={18} />
                    <span>Logout</span>
                </button>
            </div>
        </aside>

        {/* Desktop Sidebar (Persistent) */}
        <aside style={{ ...styles.sidebar, display: 'flex' }} className="sidebar-desktop">
            <div style={styles.logoArea}>
                <h2 style={{ color: 'var(--text-primary)', fontSize: '1.5rem', fontWeight: 'bold' }}>HMS <span style={{ color: 'var(--color-primary)' }}>Admin</span></h2>
            </div>
            <div style={styles.userInfo}>
                <div style={styles.avatar}>{user.name ? user.name[0] : 'A'}</div>
                <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 'bold', fontSize: '0.9rem', color: 'var(--text-primary)' }}>{user.name || 'Admin'}</div>
                    <div style={{ fontSize: '0.75rem', color: '#94a3b8', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{user.hospitalName}</div>
                </div>
            </div>
            <nav style={styles.nav}>
                <NavItem icon={<LayoutDashboard size={20} />} label="Overview" active={activeTab === 'Overview'} onClick={() => setActiveTab('Overview')} />
                <NavItem icon={<Stethoscope size={20} />} label="Doctors" active={activeTab === 'Doctors'} onClick={() => setActiveTab('Doctors')} />
                <NavItem icon={<Users size={20} />} label="Reception" active={activeTab === 'Staff'} onClick={() => setActiveTab('Staff')} />
                <NavItem icon={<Plus size={20} />} label="Pharmacy Staff" active={activeTab === 'Pharmacy'} onClick={() => setActiveTab('Pharmacy')} />
                <NavItem icon={<Plus size={20} />} label="Lab Staff" active={activeTab === 'Lab'} onClick={() => setActiveTab('Lab')} />
            </nav>
            <div style={styles.logoutArea}>
                <button style={styles.logoutBtn} onClick={handleLogout}>
                    <LogOut size={18} />
                    <span>Logout</span>
                </button>
            </div>
        </aside>
    </>
);

export default HospitalAdminDashboard;
