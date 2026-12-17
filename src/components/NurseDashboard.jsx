import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    LayoutDashboard, Users, Activity, FileText, Clipboard, LogOut, Search, Bell, HeartPulse, Thermometer,
    Droplet, Activity as OxygenIcon, Move, CheckCircle
} from 'lucide-react';
import Toast from './Toast';
import { dbService } from '../services/db_service';

const NurseDashboard = () => {
    const navigate = useNavigate();
    const [user] = useState(JSON.parse(localStorage.getItem('user') || '{}'));
    const [activeTab, setActiveTab] = useState('Patients');
    const [toast, setToast] = useState(null);
    const [patients, setPatients] = useState([]);

    useEffect(() => {
        if (!user || user.role !== 'nurse') {
            navigate('/hospital-login');
            return;
        }

        const unsub = dbService.subscribeToPatients((data) => {
            setPatients(data);
        });

        return () => unsub();
    }, [user, navigate]);

    const handleLogout = () => {
        localStorage.removeItem('user');
        navigate('/hospital-login');
    };

    return (
        <div style={styles.container}>
            <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} user={user} handleLogout={handleLogout} />
            <main style={styles.main}>
                <Header title={activeTab === 'Patients' ? 'Patient Ward' : activeTab} />
                <div style={styles.contentArea}>
                    {activeTab === 'Patients' && <PatientCare patients={patients} setActiveTab={setActiveTab} />}
                    {activeTab === 'Vitals' && <VitalsEntry patients={patients} user={user} setToast={setToast} />}
                </div>
            </main>
            {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
        </div>
    );
};

// --- SUB-COMPONENTS ---

const PatientCare = ({ patients, setActiveTab }) => {
    const [search, setSearch] = useState('');
    const filtered = patients.filter(p => p.name.toLowerCase().includes(search.toLowerCase()));

    return (
        <div style={styles.card}>
            <div style={styles.sectionHeader}>
                <h3>Wards & Care Monitoring</h3>
                <div style={styles.searchBar}>
                    <Search size={18} color="#94a3b8" />
                    <input
                        style={styles.searchInput}
                        placeholder="Filter by name or ID..."
                        value={search}
                        onChange={e => setSearch(e.target.value)}
                    />
                </div>
            </div>
            <div style={styles.patientGrid}>
                {filtered.map(p => (
                    <div key={p.id} style={styles.patientCardSimple}>
                        <div style={styles.cardMeta}>
                            <div style={{ fontWeight: 'bold', fontSize: '1.1rem' }}>{p.name}</div>
                            <span style={styles.badge(p.status || 'Stable')}>{p.status || 'Stable'}</span>
                        </div>
                        <div style={styles.cardSecondary}>ID: {p.id.substring(0, 8)} • {p.age} Yrs</div>
                        <div style={styles.cardSecondary}>Blood Group: {p.bloodGroup || 'N/A'}</div>
                        <div style={styles.cardActions}>
                            <button style={styles.primaryBtnSmall} onClick={() => setActiveTab('Vitals')}>Log Vitals</button>
                            <button style={styles.secondaryBtnSmall}>Ward Notes</button>
                        </div>
                    </div>
                ))}
                {filtered.length === 0 && <div style={styles.emptyMsg}>No patients found in your ward.</div>}
            </div>
        </div>
    );
};

const VitalsEntry = ({ patients, user, setToast }) => {
    const [formData, setFormData] = useState({ patientId: '', bp: '', heartRate: '', temp: '', oxygen: '' });

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!formData.patientId) return;

        try {
            const selectedPatient = patients.find(p => p.id === formData.patientId);
            await dbService.createRecord({
                patientId: formData.patientId,
                patientName: selectedPatient.name,
                doctorId: 'WARD-NURSE', // Recorded by nurse
                doctorName: user.name,
                type: 'Vitals',
                data: {
                    bp: formData.bp,
                    heartRate: formData.heartRate,
                    temp: formData.temp,
                    oxygen: formData.oxygen
                }
            });
            setToast({ message: 'Vitals Recorded Successfully!', type: 'success' });
            setFormData({ patientId: '', bp: '', heartRate: '', temp: '', oxygen: '' });
        } catch (e) {
            setToast({ message: 'Error recording vitals', type: 'error' });
        }
    };

    return (
        <div style={styles.card}>
            <div style={styles.sectionHeader}>
                <h3>Record Patient Vitals</h3>
            </div>
            <form onSubmit={handleSubmit} style={styles.vitalsForm}>
                <div style={styles.inputGroupWide}>
                    <label style={styles.label}>Select Patient from Ward</label>
                    <select
                        style={styles.select}
                        required
                        value={formData.patientId}
                        onChange={e => setFormData({ ...formData, patientId: e.target.value })}
                    >
                        <option value="">-- Choose Patient --</option>
                        {patients.map(p => <option key={p.id} value={p.id}>{p.name} ({p.id.substring(0, 6)})</option>)}
                    </select>
                </div>

                <div style={styles.metricsGrid}>
                    <div style={styles.inputGroup}>
                        <label style={styles.label}>Blood Pressure</label>
                        <div style={styles.inputIconBox}>
                            <Activity size={18} />
                            <input style={styles.iconInput} placeholder="120/80" value={formData.bp} onChange={e => setFormData({ ...formData, bp: e.target.value })} />
                        </div>
                    </div>
                    <div style={styles.inputGroup}>
                        <label style={styles.label}>Heart Rate</label>
                        <div style={styles.inputIconBox}>
                            <HeartPulse size={18} />
                            <input style={styles.iconInput} placeholder="72 BPM" value={formData.heartRate} onChange={e => setFormData({ ...formData, heartRate: e.target.value })} />
                        </div>
                    </div>
                    <div style={styles.inputGroup}>
                        <label style={styles.label}>Body Temp</label>
                        <div style={styles.inputIconBox}>
                            <Thermometer size={18} />
                            <input style={styles.iconInput} placeholder="98.6 °F" value={formData.temp} onChange={e => setFormData({ ...formData, temp: e.target.value })} />
                        </div>
                    </div>
                    <div style={styles.inputGroup}>
                        <label style={styles.label}>SpO2 Level</label>
                        <div style={styles.inputIconBox}>
                            <OxygenIcon size={18} />
                            <input style={styles.iconInput} placeholder="98 %" value={formData.oxygen} onChange={e => setFormData({ ...formData, oxygen: e.target.value })} />
                        </div>
                    </div>
                </div>

                <button type="submit" style={styles.saveMetricBtn}>
                    <CheckCircle size={18} /> Save Measurements
                </button>
            </form>
        </div>
    );
};

const Sidebar = ({ activeTab, setActiveTab, user, handleLogout }) => (
    <aside style={styles.sidebar}>
        <div style={styles.logoArea}>
            <div style={styles.logoIcon}><Activity size={24} color="#fff" /></div>
            <div>
                <h2 style={{ color: 'var(--text-primary)', fontSize: '1.25rem', margin: 0 }}>HMS</h2>
                <span style={{ color: '#ec4899', fontSize: '0.75rem', fontWeight: 'bold' }}>NURSE PANEL</span>
            </div>
        </div>
        <div style={styles.nav}>
            <NavItem icon={<Users size={20} />} label="Patient Ward" active={activeTab === 'Patients'} onClick={() => setActiveTab('Patients')} />
            <NavItem icon={<HeartPulse size={20} />} label="Daily Vitals" active={activeTab === 'Vitals'} onClick={() => setActiveTab('Vitals')} />
        </div>
        <div style={styles.sidebarProfile}>
            <div style={styles.avatarMini}>{user.name?.[0]}</div>
            <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 'bold', fontSize: '0.85rem' }}>{user.name}</div>
                <div style={{ fontSize: '0.7rem', color: '#94a3b8' }}>Nurse Associate</div>
            </div>
            <button onClick={handleLogout} style={styles.logoutMini}><LogOut size={16} /></button>
        </div>
    </aside>
);

const NavItem = ({ icon, label, active, onClick }) => (
    <div onClick={onClick} style={{ ...styles.navItem, ...(active ? styles.navActive : {}) }}>
        {icon} <span>{label}</span>
    </div>
);

const Header = ({ title }) => (
    <header style={styles.header}>
        <h1 style={styles.h1}>{title}</h1>
        <div style={styles.headerRight}>
            <span style={{ color: '#64748b' }}>{new Date().toDateString()}</span>
            <div style={styles.notifBtn}><Bell size={20} /></div>
        </div>
    </header>
);

const styles = {
    container: { display: 'flex', minHeight: '100vh', background: 'transparent', color: 'var(--text-primary)' },
    sidebar: { width: '260px', background: 'var(--glass-sidebar)', backdropFilter: 'var(--glass-blur)', borderRight: '1px solid var(--glass-border-subtle)', display: 'flex', flexDirection: 'column', height: '100vh', position: 'fixed' },
    logoArea: { padding: '2rem', display: 'flex', gap: '1rem', alignItems: 'center' },
    logoIcon: { background: '#ec4899', width: '36px', height: '36px', borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center' },
    nav: { padding: '1rem', flex: 1, display: 'flex', flexDirection: 'column', gap: '4px' },
    navItem: { display: 'flex', alignItems: 'center', gap: '12px', padding: '12px 16px', borderRadius: '12px', color: 'var(--text-muted)', cursor: 'pointer', transition: '0.2s', fontSize: '0.9rem' },
    navActive: { background: 'rgba(236,72,153,0.12)', color: '#ec4899', fontWeight: 'bold' },
    sidebarProfile: { padding: '1.25rem', borderTop: '1px solid var(--divider-color)', display: 'flex', alignItems: 'center', gap: '12px' },
    avatarMini: { width: '32px', height: '32px', background: '#ec4899', color: '#fff', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold' },
    logoutMini: { background: 'transparent', border: 'none', color: '#ef4444', cursor: 'pointer' },

    main: { flex: 1, marginLeft: '260px', padding: '2.5rem' },
    header: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2.5rem' },
    h1: { fontSize: '2rem', fontWeight: '800', margin: 0, color: 'var(--text-primary)' },
    headerRight: { display: 'flex', alignItems: 'center', gap: '1.5rem' },
    notifBtn: { background: 'var(--glass-bg)', padding: '10px', borderRadius: '12px', color: 'var(--text-muted)' },

    contentArea: { display: 'flex', flexDirection: 'column', gap: '2rem' },
    card: { background: 'var(--glass-bg)', backdropFilter: 'var(--glass-blur)', borderRadius: '24px', padding: '2rem', border: '1px solid var(--glass-border-subtle)', boxShadow: 'var(--glass-highlight), var(--glass-shadow)' },
    sectionHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' },
    searchBar: { display: 'flex', alignItems: 'center', background: 'var(--input-bg)', border: '1px solid var(--input-border)', padding: '10px 15px', borderRadius: '12px', width: '300px' },
    searchInput: { background: 'transparent', border: 'none', color: 'var(--text-primary)', marginLeft: '10px', outline: 'none', fontSize: '0.85rem' },

    patientGrid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '1.5rem' },
    patientCardSimple: { background: 'var(--glass-bg-subtle)', borderRadius: '20px', padding: '1.5rem', border: '1px solid var(--glass-border-subtle)' },
    cardMeta: { display: 'flex', justifyContent: 'space-between', marginBottom: '8px' },
    cardSecondary: { color: 'var(--text-muted)', fontSize: '0.85rem', marginBottom: '4px' },
    cardActions: { marginTop: '1.5rem', display: 'flex', gap: '10px' },
    primaryBtnSmall: { background: '#ec4899', color: '#fff', border: 'none', padding: '8px 16px', borderRadius: '10px', fontSize: '0.85rem', fontWeight: 'bold', cursor: 'pointer' },
    secondaryBtnSmall: { background: 'var(--surface-pill)', color: 'var(--text-muted)', border: 'none', padding: '8px 16px', borderRadius: '10px', fontSize: '0.85rem', cursor: 'pointer' },

    vitalsForm: { maxWidth: '800px' },
    inputGroupWide: { marginBottom: '2rem' },
    metricsGrid: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem', marginBottom: '2rem' },
    inputGroup: { display: 'flex', flexDirection: 'column', gap: '8px' },
    label: { color: 'var(--text-muted)', fontSize: '0.85rem' },
    select: { width: '100%', padding: '15px', background: 'var(--input-bg)', border: '1px solid var(--input-border)', borderRadius: '15px', color: 'var(--text-primary)' },
    inputIconBox: { display: 'flex', alignItems: 'center', background: 'var(--input-bg)', padding: '15px', borderRadius: '15px', border: '1px solid var(--input-border)', gap: '12px' },
    iconInput: { background: 'transparent', border: 'none', color: 'var(--text-primary)', outline: 'none', fontSize: '1rem', width: '100%' },
    saveMetricBtn: { background: '#ec4899', color: '#fff', border: 'none', padding: '15px 30px', borderRadius: '15px', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer' },

    emptyMsg: { textAlign: 'center', padding: '4rem', color: 'var(--text-muted)' },
    badge: (status) => ({
        padding: '4px 12px', borderRadius: '20px', fontSize: '0.75rem', fontWeight: 'bold',
        background: status === 'Stable' ? 'rgba(16, 185, 129, 0.12)' : 'rgba(239, 68, 68, 0.12)',
        color: status === 'Stable' ? '#10b981' : '#ef4444'
    })
};

export default NurseDashboard;
