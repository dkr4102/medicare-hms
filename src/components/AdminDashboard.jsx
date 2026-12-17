import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { LayoutDashboard, Settings, LogOut, Plus, Database, Server, Building, Trash2 } from 'lucide-react';
import { api } from '../services/api';
import HospitalRegistrationModal from './HospitalRegistrationModal';
import TwoFactorSettingsCard from './TwoFactorSettingsCard';

const AdminDashboard = ({ activeTab: propTab }) => {
    // Simplified Tab selection based on user request to usually see just the main view
    const [activeTab, setActiveTab] = useState(propTab || 'Hospitals');
    useEffect(() => {
        if (propTab) setActiveTab(propTab);
    }, [propTab]);
    const [showModal, setShowModal] = useState(false);
    const [hospitals, setHospitals] = useState([]);
    const [logs, setLogs] = useState([]);
    const [systemHealth, setSystemHealth] = useState({ frontend: 'Online', backend: 'Checking...', database: 'Checking...' });
    const [loading, setLoading] = useState(true);
    const [selectedHospital, setSelectedHospital] = useState(null);

    // Load Data on Mount
    useEffect(() => {
        refreshData();
        // Poll for updates every 30 seconds
        const interval = setInterval(refreshData, 30000);
        return () => clearInterval(interval);
    }, []);

    const refreshData = async () => {
        try {
            const [hospitalsData, healthData, logsData] = await Promise.all([
                api.getHospitals(),
                api.getSystemHealth(),
                api.getLogs()
            ]);

            setHospitals(hospitalsData);
            setSystemHealth(healthData);
            setLogs(logsData);
        } catch (error) {
            console.error("Failed to refresh data", error);
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async (e, id, name) => {
        e.stopPropagation();
        if (window.confirm(`Are you sure you want to remove ${name}?`)) {
            await api.removeHospital(id);
            refreshData();
        }
    };

    return (
        <div style={styles.dashboardWrapper}>
            {/* Main Content - Always shows Hospital Management View as requested */}
            <main>
                <header style={styles.header}>
                    <h1 style={styles.pageTitle}>Hospital Management</h1>
                    <button style={styles.primaryBtn} onClick={() => setShowModal(true)}>
                        <Plus size={20} /> Register New Hospital
                    </button>
                </header>

                {/* Database & System Status Bar */}
                <div style={styles.systemBar}>
                    <div style={styles.sysItem}>
                        <Server size={16} color="#22c55e" />
                        <span>Frontend: <b style={{ color: '#22c55e' }}>{systemHealth.frontend}</b></span>
                    </div>
                    <div style={styles.sysItem}>
                        <Database size={16} color="#3b82f6" />
                        <span>Backend: <b style={{ color: systemHealth.backend === 'Online' ? '#3b82f6' : '#ef4444' }}>{systemHealth.backend}</b></span>
                    </div>
                    <div style={styles.sysItem}>
                        <Database size={16} color="#f59e0b" />
                        <span>Database: <b style={{ color: '#f59e0b' }}>{systemHealth.database}</b></span>
                    </div>
                </div>

                <div style={styles.contentGrid}>
                    {/* Stats Cards - Removed Doctors/Revenue/Load */}
                    <StatCard title="Registered Hospitals" value={hospitals.length} icon={<Building color="#ef4444" />} />

                    {/* Hospital List Table */}
                    <div style={styles.largeCard}>
                        <div style={styles.cardHeaderRow}>
                            <h3 style={styles.cardHeader}>Registered Hospitals (Multi-Tenant)</h3>
                            <span style={styles.badge}>{hospitals.length} Active</span>
                        </div>

                        <div style={styles.tableContainer}>
                            <table style={styles.table}>
                                <thead>
                                    <tr>
                                        <th style={styles.th}>Hospital Name</th>
                                        <th style={styles.th}>Contact</th>
                                        <th style={styles.th}>License No.</th>
                                        <th style={styles.th}>Status</th>
                                        <th style={styles.th}>Enabled Roles</th>
                                        <th style={styles.th}>Action</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {loading ? (
                                        <tr>
                                            <td colSpan="6" style={{ padding: '2rem', textAlign: 'center', color: '#64748b' }}>
                                                Loading data...
                                            </td>
                                        </tr>
                                    ) : (
                                        hospitals.length > 0 ? hospitals.map((hospital) => (
                                            <tr
                                                key={hospital.id}
                                                style={{ ...styles.tr, cursor: 'pointer' }}
                                                onClick={() => setSelectedHospital(hospital)}
                                                title="Click to view details"
                                            >
                                                <td style={styles.td}>
                                                    <div style={{ fontWeight: 'bold', color: 'var(--text-primary)' }}>{hospital.name}</div>
                                                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{hospital.address}</div>
                                                </td>
                                                <td style={styles.td}>
                                                    <div>{hospital.email}</div>
                                                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{hospital.phone}</div>
                                                </td>
                                                <td style={styles.td}>{hospital.license}</td>
                                                <td style={styles.td}><span style={styles.statusBadge}>Active</span></td>
                                                <td style={styles.td}>
                                                    <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
                                                        {hospital.roles && Object.keys(hospital.roles).filter(r => hospital.roles[r]).map(role => (
                                                            <span key={role} style={styles.roleTag}>{role}</span>
                                                        ))}
                                                    </div>
                                                </td>
                                                <td style={styles.td}>
                                                    <button
                                                        onClick={(e) => handleDelete(e, hospital.id, hospital.name)}
                                                        style={{ ...styles.iconBtn, color: '#ef4444', background: 'transparent', border: 'none', cursor: 'pointer' }}
                                                        title="Remove Hospital"
                                                    >
                                                        <Trash2 size={18} />
                                                    </button>
                                                </td>
                                            </tr>
                                        )) : (
                                            <tr>
                                                <td colSpan="6" style={{ padding: '2rem', textAlign: 'center', color: '#64748b' }}>
                                                    No hospitals registered yet. Click "Register New Hospital" to add one.
                                                </td>
                                            </tr>
                                        )
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>

                {/* Recent Activity & Security */}
                {activeTab === 'Settings' && (
                    <div style={{ marginBottom: '1.5rem' }}>
                        <TwoFactorSettingsCard />
                    </div>
                )}

                <div style={styles.largeCard}>
                    <h3 style={styles.cardHeader}>Developer Logs (Server Events)</h3>
                    <div style={styles.timeline}>
                        {logs.map((log, index) => (
                            <TimelineItem key={log.id || index} time={log.time} text={log.text} />
                        ))}
                        {logs.length === 0 && <div style={{ padding: '1rem', color: '#64748b' }}>No logs available</div>}
                    </div>
                </div>
            </main>

            {/* Registration Modal */}
            {showModal && (
                <HospitalRegistrationModal
                    onClose={() => setShowModal(false)}
                    onRegisterSuccess={() => {
                        refreshData();
                    }}
                />
            )}

            {/* View Details Modal */}
            {selectedHospital && (
                <div style={styles.overlay}>
                    <div style={styles.modal}>
                        <div style={{ ...styles.header, marginBottom: '1.5rem' }}>
                            <h2 style={{ ...styles.cardHeader, fontSize: '1.5rem', fontWeight: 'bold' }}>Hospital Credentials</h2>
                            <button onClick={() => setSelectedHospital(null)} style={{ background: 'transparent', border: 'none', color: '#94a3b8', cursor: 'pointer' }}>
                                <Trash2 size={24} style={{ transform: 'rotate(45deg)' }} />
                            </button>
                        </div>

                        <div style={{ padding: '1.5rem', background: 'var(--glass-bg-subtle)', borderRadius: '18px', marginBottom: '2rem', border: '1px solid var(--glass-border-subtle)' }}>
                            <div style={{ marginBottom: '1.5rem' }}>
                                <label style={{ color: 'var(--text-muted)', fontSize: '0.75rem', display: 'block', marginBottom: '0.5rem', textTransform: 'uppercase', letterSpacing: '1px' }}>Hospital Name</label>
                                <div style={{ fontSize: '1.25rem', fontWeight: '700', color: 'var(--text-primary)' }}>{selectedHospital.name}</div>
                            </div>

                            <div style={{ marginBottom: '1.5rem' }}>
                                <label style={{ color: 'var(--text-muted)', fontSize: '0.75rem', display: 'block', marginBottom: '0.5rem', textTransform: 'uppercase', letterSpacing: '1px' }}>Official Email</label>
                                <div style={{ fontSize: '1.05rem', color: 'var(--text-secondary)' }}>{selectedHospital.email}</div>
                            </div>

                            <div style={{ borderTop: '1px dashed var(--divider-color)', paddingTop: '1.5rem', marginTop: '1rem' }}>
                                <label style={{ color: 'var(--color-primary)', fontSize: '0.8rem', display: 'block', marginBottom: '0.8rem', fontWeight: 'bold', textTransform: 'uppercase', letterSpacing: '1px', textAlign: 'center' }}>System Access Password</label>
                                <div style={{
                                    fontSize: '2rem',
                                    fontWeight: 'bold',
                                    letterSpacing: '3px',
                                    background: 'var(--input-bg)',
                                    padding: '1rem',
                                    borderRadius: '14px',
                                    textAlign: 'center',
                                    color: 'var(--text-primary)',
                                    border: '1px solid rgba(2, 132, 199, 0.3)',
                                    boxShadow: 'var(--glass-highlight)'
                                }}>
                                    {selectedHospital.password || '••••••••'}
                                </div>
                                <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', textAlign: 'center', marginTop: '1rem' }}>
                                    Please share this password securely with the hospital administrator.
                                </p>
                            </div>
                        </div>

                        <div style={{ display: 'flex', justifyContent: 'center' }}>
                            <button
                                onClick={() => setSelectedHospital(null)}
                                className="btn-secondary"
                                style={{ padding: '0.8rem 3rem' }}
                            >
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

// Sub-components
const NavItem = ({ icon, label, active, onClick }) => (
    <div onClick={onClick} style={{ ...styles.navItem, ...(active ? styles.navItemActive : {}) }}>
        {icon}
        <span>{label}</span>
    </div>
);

const StatCard = ({ title, value, icon }) => (
    <div style={styles.statCard}>
        <div style={styles.statHeader}>
            <span style={styles.statTitle}>{title}</span>
            {icon}
        </div>
        <div style={styles.statValue}>{value}</div>
    </div>
);

const TimelineItem = ({ time, text }) => (
    <div style={styles.timelineItem}>
        <span style={styles.time}>{time}</span>
        <span style={styles.timelineText}>{text}</span>
    </div>
);

const styles = {
    dashboardWrapper: { padding: '1.25rem 1.5rem' },
    nav: { padding: '1rem', display: 'flex', flexDirection: 'column', gap: '0.4rem' },
    navItem: { display: 'flex', alignItems: 'center', gap: '0.85rem', padding: '0.75rem', borderRadius: '11px', color: 'var(--text-muted)', cursor: 'pointer', transition: 'all 0.2s' },
    navItemActive: { background: 'var(--color-primary)', color: '#fff' },
    logoutArea: { marginTop: 'auto', padding: '1rem', borderTop: '1px solid var(--divider-color)' },
    logoutBtn: { display: 'flex', alignItems: 'center', gap: '0.7rem', background: 'transparent', border: 'none', color: '#ef4444', cursor: 'pointer', fontSize: '0.9rem' },
    main: { flex: 1, padding: '0.25rem', overflowY: 'auto' },
    header: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '0.75rem' },
    pageTitle: { fontSize: '1.5rem', fontWeight: '800', color: 'var(--text-primary)' },
    primaryBtn: { background: 'linear-gradient(135deg, #10b981, #059669)', color: '#fff', border: 'none', padding: '9px 16px', borderRadius: '10px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '7px', fontWeight: '700', fontSize: '0.86rem', boxShadow: '0 8px 18px -6px rgba(16, 185, 129, 0.4)' },
    systemBar: { display: 'flex', gap: '1.5rem', flexWrap: 'wrap', background: 'var(--glass-bg)', backdropFilter: 'var(--glass-blur)', WebkitBackdropFilter: 'var(--glass-blur)', padding: '0.75rem 1.25rem', borderRadius: '14px', marginBottom: '1.25rem', border: '1px solid var(--glass-border-subtle)', boxShadow: 'var(--glass-highlight), var(--glass-shadow)' },
    sysItem: { display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.84rem', color: 'var(--text-secondary)' },
    contentGrid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '1.1rem', marginBottom: '1.1rem' },
    statCard: { background: 'var(--glass-bg)', backdropFilter: 'var(--glass-blur)', WebkitBackdropFilter: 'var(--glass-blur)', padding: '1.1rem 1.25rem', borderRadius: '18px', border: '1px solid var(--glass-border-subtle)', boxShadow: 'var(--glass-highlight), var(--glass-shadow)' },
    statHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.6rem' },
    statTitle: { color: 'var(--text-muted)', fontSize: '0.84rem', fontWeight: '600' },
    statValue: { fontSize: '1.55rem', fontWeight: '800', color: 'var(--text-primary)' },
    largeCard: { gridColumn: '1 / -1', background: 'var(--glass-bg)', backdropFilter: 'var(--glass-blur)', WebkitBackdropFilter: 'var(--glass-blur)', padding: '1.2rem', borderRadius: '18px', border: '1px solid var(--glass-border-subtle)', boxShadow: 'var(--glass-highlight), var(--glass-shadow)' },
    cardHeaderRow: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' },
    cardHeader: { fontSize: '1.05rem', color: 'var(--text-primary)' },
    badge: { background: 'linear-gradient(135deg, #0284c7, #0d9488)', color: '#fff', fontSize: '0.74rem', fontWeight: '700', padding: '3px 10px', borderRadius: '9999px' },
    tableContainer: { overflowX: 'auto' },
    table: { width: '100%', borderCollapse: 'collapse', textAlign: 'left' },
    th: { padding: '0.7rem 0.9rem', borderBottom: '1px solid var(--divider-color)', color: 'var(--text-muted)', fontSize: '0.74rem', fontWeight: '700', textTransform: 'uppercase' },
    tr: { borderBottom: '1px solid var(--divider-color)' },
    td: { padding: '0.75rem 0.9rem', fontSize: '0.88rem', color: 'var(--text-primary)' },
    statusBadge: { background: 'rgba(16, 185, 129, 0.14)', color: '#10b981', padding: '3px 10px', borderRadius: '9999px', fontSize: '0.74rem', fontWeight: '700' },
    roleTag: { background: 'var(--surface-pill)', border: '1px solid var(--glass-border-subtle)', padding: '2px 8px', borderRadius: '9999px', fontSize: '0.72rem', color: 'var(--text-secondary)', fontWeight: '600', textTransform: 'capitalize' },
    timeline: { display: 'flex', flexDirection: 'column', gap: '0.75rem', maxHeight: '250px', overflowY: 'auto' },
    timelineItem: { display: 'flex', gap: '1.1rem', paddingBottom: '0.75rem', borderBottom: '1px solid var(--divider-color)' },
    time: { color: 'var(--text-muted)', fontSize: '0.8rem', width: '82px', flexShrink: 0 },
    timelineText: { color: 'var(--text-secondary)', fontSize: '0.88rem' },
    overlay: {
        position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
        background: 'var(--glass-overlay)', backdropFilter: 'blur(8px)',
        display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000
    },
    modal: {
        background: 'var(--glass-modal)', backdropFilter: 'var(--glass-blur)', WebkitBackdropFilter: 'var(--glass-blur)',
        width: '90%', maxWidth: '450px',
        borderRadius: '20px', padding: '1.5rem', border: '1px solid var(--glass-border-subtle)',
        boxShadow: 'var(--glass-highlight), 0 25px 50px -12px rgba(0,0,0,0.35)',
        animation: 'fadeIn 0.2s ease-out'
    }
};

export default AdminDashboard;
