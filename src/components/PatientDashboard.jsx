import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
    LayoutDashboard, Calendar, FileText, Activity, LogOut,
    Clock, User, ChevronRight, Droplet, Heart, Thermometer,
    Plus, CreditCard, FlaskConical, Pill, Settings, Shield, Bell, Lock, Menu, X, Edit3,
    Weight, Ruler, AlertTriangle, Phone, Save, CheckCircle, Printer, Download
} from 'lucide-react';
import Toast from './Toast';
import { dbService } from '../services/db_service';
import NotificationTray from './NotificationTray';
import { generatePharmacyInvoicePdf } from '../utils/invoicePdf';
import TwoFactorSettingsCard from './TwoFactorSettingsCard';

const getTimeMs = (val) => {
    if (!val) return 0;
    if (typeof val === 'string') return Date.parse(val) || 0;
    if (typeof val.toMillis === 'function') return val.toMillis();
    return 0;
};

const formatDisplayDate = (val) => {
    if (!val) return new Date().toLocaleDateString();
    if (typeof val === 'string') return new Date(val).toLocaleDateString();
    if (typeof val.toDate === 'function') return val.toDate().toLocaleDateString();
    return new Date().toLocaleDateString();
};

const getInitials = (name) => {
    if (!name) return '??';
    const parts = name.split(' ');
    if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
    return name.slice(0, 2).toUpperCase();
};

const PatientDashboard = ({ activeTab }) => {
    const navigate = useNavigate();
    const { token, logout, user } = useAuth();

    const [profile, setProfile] = useState(null);
    const [appointments, setAppointments] = useState([]);
    const [records, setRecords] = useState([]);
    const [bills, setBills] = useState([]);
    const [loading, setLoading] = useState(true);
    const [toast, setToast] = useState(null);
    const [sidebarOpen, setSidebarOpen] = useState(false);

    useEffect(() => {
        if (!token) {
            navigate('/patient-login');
            return;
        }

        // For global patients without a hospitalId, force stop loading
        const tenantId = dbService.getTenantId();
        if (!tenantId) {
            setLoading(false);
        }

        const unsubProfile = dbService.subscribeToProfile(token, 'patients', (profileData) => {
            setProfile(profileData);
            setLoading(false);
        });

        const unsubApts = dbService.subscribeToAppointments({ patientId: token }, (apts) => {
            console.log("Patient Dashboard: Received appointments:", apts.length);
            apts.forEach(apt => {
                console.log(`  - Appointment ${apt.id}: Status=${apt.status}, Doctor=${apt.doctorName}`);
            });
            setAppointments(apts);
        });

        const unsubRecords = dbService.subscribeToRecords({ patientId: token }, (data) => {
            setRecords(data);
        });

        const unsubBilling = dbService.subscribeToBilling({ patientId: token }, (data) => {
            setBills(data);
        });

        return () => {
            unsubProfile();
            unsubApts();
            unsubRecords();
            unsubBilling();
        };
    }, [token, navigate]);

    useEffect(() => {
        if (!profile?.phone) return;

        // Unify appointments booked via mobile (Reception) with UID bookings
        const unsubMobileAppts = dbService.subscribeToAppointments({ phone: profile.phone }, (data) => {
            setAppointments(prev => {
                const combined = [...prev, ...data];
                const unique = [];
                const ids = new Set();
                combined.forEach(a => {
                    if (!ids.has(a.id)) {
                        ids.add(a.id);
                        unique.push(a);
                    }
                });
                return unique.sort((a, b) => getTimeMs(b.createdAt) - getTimeMs(a.createdAt));
            });
        });

        const unsubMobileBilling = dbService.subscribeToBilling({ phone: profile.phone }, (data) => {
            setBills(prev => {
                const combined = [...prev, ...data];
                const unique = [];
                const ids = new Set();
                combined.forEach(b => {
                    if (!ids.has(b.id)) {
                        ids.add(b.id);
                        unique.push(b);
                    }
                });
                return unique.sort((a, b) => getTimeMs(b.createdAt) - getTimeMs(a.createdAt));
            });
        });

        return () => unsubMobileBilling();
    }, [profile?.phone]);

    useEffect(() => {
        if (!profile?.phone) return;

        const unsubMobileRecords = dbService.subscribeToRecords({ phone: profile.phone }, (data) => {
            setRecords(prev => {
                const combined = [...prev, ...data];
                const unique = [];
                const ids = new Set();
                combined.forEach(r => {
                    if (!ids.has(r.id)) {
                        ids.add(r.id);
                        unique.push(r);
                    }
                });
                return unique.sort((a, b) => getTimeMs(b.createdAt) - getTimeMs(a.createdAt));
            });
        });

        return () => unsubMobileRecords();
    }, [profile?.phone]);

    const handleLogout = () => {
        logout();
        navigate('/patient-login');
    };

    if (loading) return (
        <div style={styles.loader}>
            <Activity className="animate-pulse" size={40} style={{ marginBottom: '1rem' }} />
            <div>Synchronizing Cloud Records...</div>
        </div>
    );

    return (
        <div style={styles.dashboardWrapper}>
            <div style={styles.topHeader}>
                <div style={{ flex: 1 }}>
                    <h1 style={styles.greeting}>Welcome, {user?.name || profile?.name || 'User'}</h1>
                    <p style={styles.subtitle}>Patient Record Management</p>
                </div>
                <div style={styles.headerActions}>
                    <NotificationTray user={{ ...profile, id: token }} />
                    <div style={styles.avatarCircle}>{getInitials(profile?.name)}</div>
                </div>
            </div>

            <div style={styles.viewContent}>
                {activeTab === 'Overview' && <OverviewTab profile={profile} appointments={appointments} records={records} navigate={navigate} setToast={setToast} />}
                {activeTab === 'Appointments' && <AppointmentsTab appointments={appointments} navigate={navigate} />}
                {activeTab === 'Records' && <RecordsTab records={records} bills={bills} />}
                {activeTab === 'Settings' && <SettingsTab profile={profile} setToast={setToast} />}
            </div>
            {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
        </div>
    );
};

const getStatusStyle = (status) => {
    switch (status) {
        case 'Pending': return { background: 'rgba(245, 158, 11, 0.1)', color: '#f59e0b' };
        case 'Confirmed':
        case 'Approved': return { background: 'rgba(34, 197, 94, 0.1)', color: '#22c55e' };
        case 'In Consultation': return { background: 'rgba(59, 130, 246, 0.1)', color: '#3b82f6' };
        case 'Completed': return { background: 'rgba(16, 185, 129, 0.15)', color: '#10b981' };
        default: return { background: 'var(--surface-pill)', color: 'var(--text-muted)' };
    }
};

// --- SUB-COMPONENTS ---

const OverviewTab = ({ profile, appointments, records, navigate, setToast }) => {
    const { token } = useAuth();

    // Priority-based visit selection: In Consultation > Confirmed/Waiting > Pending
    const nextAppt =
        appointments.find(a => a.status === 'In Consultation') ||
        appointments.find(a => ['Confirmed', 'Approved', 'Waiting'].includes(a.status)) ||
        appointments.find(a => a.status === 'Pending');

    const [isEditingVitals, setIsEditingVitals] = useState(false);
    const [vitalsData, setVitalsData] = useState({
        age: profile?.age || '',
        weight: profile?.weight || '',
        height: profile?.height || '',
        bloodGroup: profile?.bloodGroup || '',
        allergies: profile?.allergies || '',
        conditions: profile?.conditions || ''
    });

    useEffect(() => {
        if (profile) {
            setVitalsData({
                age: profile.age || '',
                weight: profile.weight || '',
                height: profile.height || '',
                bloodGroup: profile.bloodGroup || '',
                allergies: profile.allergies || '',
                conditions: profile.conditions || ''
            });
        }
    }, [profile]);

    const handleSaveVitals = async () => {
        try {
            if (!profile?.id) throw new Error("Patient ID not found");
            await dbService.updateUserProfile(profile.id, 'patients', vitalsData);
            setToast({ message: "Health profile updated!", type: 'success' });
            setIsEditingVitals(false);
        } catch (err) {
            setToast({ message: `Update failed: ${err.message}`, type: 'error' });
        }
    };

    return (
        <div style={styles.overviewLayout}>
            <div style={styles.mainCol}>
                <div style={styles.vitalsGrid}>
                    <VitalCard icon={<User size={20} color="#3b82f6" />} label="Age" value={profile?.age || '--'} unit="Years" />
                    <VitalCard icon={<Weight size={20} color="#10b981" />} label="Weight" value={profile?.weight || '--'} unit="kg" />
                    <VitalCard icon={<Ruler size={20} color="#8b5cf6" />} label="Height" value={profile?.height || '--'} unit="cm" />
                    <VitalCard icon={<Droplet size={20} color="#ef4444" />} label="Blood Group" value={profile?.bloodGroup || '--'} unit="" />
                </div>

                <div style={styles.card}>
                    <div style={styles.cardHeader}>
                        <h3 style={styles.cardTitle}>Upcoming Visit</h3>
                        <button onClick={() => navigate('/patient-book-appointment')} style={styles.bookIconBtn}><Plus size={18} /></button>
                    </div>
                    {nextAppt ? (
                        <div style={styles.activeAptBox}>
                            <div style={styles.docInfo}>
                                <div style={styles.docInitial}>{getInitials(nextAppt.doctorName)}</div>
                                <div>
                                    <div style={{ fontWeight: 'bold' }}>Dr. {nextAppt.doctorName}</div>
                                    <div style={{ fontSize: '0.8rem', color: '#64748b' }}>Scheduled: {nextAppt.date} @ {nextAppt.time}</div>
                                </div>
                            </div>
                            <span style={{ ...styles.badge, ...getStatusStyle(nextAppt.status) }}>{nextAppt.status}</span>
                        </div>
                    ) : (
                        <div style={styles.emptyCardState}>
                            <Calendar size={40} color="var(--text-faint)" />
                            <p style={{ margin: '1rem 0' }}>No visits scheduled</p>
                            <button onClick={() => navigate('/patient-book-appointment')} style={styles.primaryBtnSmall}>Book Appointment</button>
                        </div>
                    )}
                </div>

                <div style={styles.card}>
                    <h3 style={styles.cardTitle}>Health Profile & Conditions</h3>
                    <div style={styles.conditionsList}>
                        <div style={styles.conditionItem}>
                            <AlertTriangle size={18} color="#f59e0b" />
                            <div>
                                <div style={{ fontSize: '0.9rem', fontWeight: 'bold' }}>Allergies</div>
                                <div style={{ fontSize: '0.8rem', color: '#94a3b8' }}>{profile?.allergies || 'No allergies reported'}</div>
                            </div>
                        </div>
                        <div style={styles.conditionItem}>
                            <Activity size={18} color="#3b82f6" />
                            <div>
                                <div style={{ fontSize: '0.9rem', fontWeight: 'bold' }}>Medical Conditions</div>
                                <div style={{ fontSize: '0.8rem', color: '#94a3b8' }}>{profile?.conditions || 'Healthy'}</div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <div style={styles.sideCol}>
                <div style={styles.profileSummaryCard}>
                    <div style={styles.largeAvatar}>{getInitials(profile?.name)}</div>
                    <h3 style={{ margin: '15px 0 5px 0' }}>{profile?.name}</h3>
                    <p style={{ fontSize: '0.8rem', color: '#64748b', marginBottom: '1.5rem' }}>{profile?.email}</p>

                    {!isEditingVitals ? (
                        <div style={styles.summaryActions}>
                            <button style={styles.secondaryBtn} onClick={() => setIsEditingVitals(true)}>Edit Health Stats</button>
                            <button style={styles.secondaryBtn} onClick={() => navigate('/patient-settings')}>Account Settings</button>
                        </div>
                    ) : (
                        <div style={styles.editVitalsBox}>
                            <input style={styles.miniInput} placeholder="Age" value={vitalsData.age} onChange={e => setVitalsData({ ...vitalsData, age: e.target.value })} />
                            <input style={styles.miniInput} placeholder="Weight (kg)" value={vitalsData.weight} onChange={e => setVitalsData({ ...vitalsData, weight: e.target.value })} />
                            <input style={styles.miniInput} placeholder="Height (cm)" value={vitalsData.height} onChange={e => setVitalsData({ ...vitalsData, height: e.target.value })} />
                            <input style={styles.miniInput} placeholder="Blood Group" value={vitalsData.bloodGroup} onChange={e => setVitalsData({ ...vitalsData, bloodGroup: e.target.value })} />
                            <textarea style={styles.miniTextarea} placeholder="Allergies" value={vitalsData.allergies} onChange={e => setVitalsData({ ...vitalsData, allergies: e.target.value })} />
                            <textarea style={styles.miniTextarea} placeholder="Medical Conditions" value={vitalsData.conditions} onChange={e => setVitalsData({ ...vitalsData, conditions: e.target.value })} />
                            <div style={{ display: 'flex', gap: '8px' }}>
                                <button style={styles.saveBtnSmall} onClick={handleSaveVitals}><CheckCircle size={14} /> Save</button>
                                <button style={styles.cancelBtnSmall} onClick={() => setIsEditingVitals(false)}>Cancel</button>
                            </div>
                        </div>
                    )}
                </div>

                <div style={styles.card}>
                    <h3 style={styles.cardTitle}>Emergency Contact</h3>
                    <div style={styles.emergencyItem}>
                        <Phone size={18} color="#ef4444" />
                        <div>
                            <div style={{ fontWeight: 'bold', fontSize: '0.9rem' }}>{profile?.emergencyContactName || 'Family Contact'}</div>
                            <div style={{ fontSize: '0.8rem', color: '#94a3b8' }}>{profile?.emergencyContactPhone || 'Not provided'}</div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

const VitalCard = ({ icon, label, value, unit }) => (
    <div style={styles.vitalCard}>
        <div style={styles.vitalIcon}>{icon}</div>
        <div>
            <div style={styles.vitalValue}>{value} <span style={styles.vitalUnit}>{unit}</span></div>
            <div style={styles.vitalLabel}>{label}</div>
        </div>
    </div>
);

const AppointmentsTab = ({ appointments, navigate }) => (
    <div style={styles.card}>
        <div style={styles.cardHeader}>
            <h3 style={styles.cardTitle}>Appointment History</h3>
            <button onClick={() => navigate('/patient-book-appointment')} style={styles.primaryBtnSmall}>+ Book New</button>
        </div>
        <div style={styles.list}>
            {appointments.map(a => (
                <div key={a.id} style={styles.listItem}>
                    <div style={styles.listIcon}><Calendar size={18} /></div>
                    <div style={{ flex: 1 }}>
                        <div style={{ fontWeight: 'bold' }}>Dr. {a.doctorName}</div>
                        <div style={{ fontSize: '0.8rem', color: '#64748b' }}>{a.date} | {a.time}</div>
                    </div>
                    <span style={{ ...styles.badge, ...getStatusStyle(a.status) }}>{a.status}</span>
                </div>
            ))}
        </div>
    </div>
);

const RecordsTab = ({ records, bills }) => {
    const pharmaBills = bills.filter(b => b.type === 'Pharmacy');
    const medicalRecords = records.filter(r => r.type !== 'PHARMACY');

    const handleDownloadInvoice = (bill) => {
        generatePharmacyInvoicePdf(bill, { copyLabel: 'Patient Copy - Pharmacy Tax Invoice' });
    };

    return (
        <div style={styles.recordsLayout}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
                <div style={styles.card}>
                    <h3 style={styles.cardTitle}>Medical History & Prescriptions</h3>
                    <div style={styles.list}>
                        {medicalRecords.length > 0 ? medicalRecords.map(r => (
                            <div key={r.id} style={styles.listItem}>
                                <div style={styles.listIcon}><FileText size={18} color="#8b5cf6" /></div>
                                <div style={{ flex: 1 }}>
                                    <div style={{ fontWeight: 'bold' }}>{r.diagnosis || r.testName}</div>
                                    <div style={{ fontSize: '0.8rem', color: '#64748b' }}>By Dr. {r.doctorName} • {r.type}</div>
                                </div>
                                <button style={styles.viewBtn}>View</button>
                            </div>
                        )) : <div style={styles.emptyStateContainer}>No digital records available.</div>}
                    </div>
                </div>

                <div style={styles.card}>
                    <h3 style={styles.cardTitle}>🧾 Pharmacy Bills</h3>
                    <div style={{ overflowX: 'auto' }}>
                        <table style={styles.table}>
                            <thead>
                                <tr>
                                    <th style={styles.th}>Bill ID</th>
                                    <th style={styles.th}>Date</th>
                                    <th style={styles.th}>Amount</th>
                                    <th style={styles.th}>Method</th>
                                    <th style={styles.th}>View</th>
                                    <th style={styles.th}>Download</th>
                                </tr>
                            </thead>
                            <tbody>
                                {(() => {
                                    // Combine records and billing collections for robustness
                                    const syncedRecords = records.filter(r => r.type === 'PHARMACY');
                                    const legacyBills = bills.filter(b => b.type === 'Pharmacy' && !syncedRecords.find(r => r.referenceId === b.id));
                                    const allPharmacyHistory = [...syncedRecords, ...legacyBills];

                                    return allPharmacyHistory.length > 0 ? allPharmacyHistory.map(r => (
                                        <tr key={r.id} style={styles.tr}>
                                            <td style={styles.td}>#RX-{(r.referenceId || r.id).substring(0, 6).toUpperCase()}</td>
                                            <td style={styles.td}>{formatDisplayDate(r.createdAt)}</td>
                                            <td style={styles.td}>₹{r.totalAmount || r.amount}</td>
                                            <td style={styles.td}><span style={{ ...styles.badge, background: 'rgba(16,185,129,0.1)', color: '#10b981' }}>{r.paymentMode || 'Cash'}</span></td>
                                            <td style={styles.td}>
                                                <button style={{ ...styles.viewBtn, border: 'none', textDecoration: 'underline' }} onClick={() => handleDownloadInvoice(r)}>View PDF</button>
                                            </td>
                                            <td style={styles.td}>
                                                <button style={{ ...styles.viewBtn, border: 'none', color: '#3b82f6', textDecoration: 'underline' }} onClick={() => handleDownloadInvoice(r)}>Download</button>
                                            </td>
                                        </tr>
                                    )) : (
                                        <tr>
                                            <td colSpan="6" style={{ ...styles.td, textAlign: 'center', color: '#64748b', padding: '2rem' }}>No pharmacy records found.</td>
                                        </tr>
                                    );
                                })()}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            <div style={styles.card}>
                <h3 style={styles.cardTitle}>Hospital Bills & Invoices</h3>
                <div style={styles.list}>
                    {bills.filter(b => b.type !== 'Pharmacy').map(b => (
                        <div key={b.id} style={styles.listItem}>
                            <div style={styles.listIcon}><CreditCard size={18} color="#10b981" /></div>
                            <div style={{ flex: 1 }}>
                                <div style={{ fontWeight: 'bold' }}>Invoice #{b.id?.substring(0, 6)}</div>
                                <div style={{ fontSize: '0.8rem', color: '#64748b' }}>Total: Rs.{b.amount} • {b.type}</div>
                            </div>
                            <span style={{ ...styles.badge, background: b.status === 'Paid' ? 'rgba(16,185,129,0.1)' : 'rgba(239,68,68,0.1)', color: b.status === 'Paid' ? '#10b981' : '#ef4444' }}>{b.status}</span>
                        </div>
                    ))}
                    {bills.filter(b => b.type !== 'Pharmacy').length === 0 && <div style={styles.emptyStateContainer}>No billing records.</div>}
                </div>
            </div>
        </div>
    );
};

const SettingsTab = ({ profile, setToast }) => {
    const { token } = useAuth();
    const [formData, setFormData] = useState({
        name: profile?.name || '',
        phone: profile?.phone || '',
        emergencyContactName: profile?.emergencyContactName || '',
        emergencyContactPhone: profile?.emergencyContactPhone || '',
        address: profile?.address || '',
        age: profile?.age || '',
        weight: profile?.weight || '',
        height: profile?.height || '',
        gender: profile?.gender || '',
        bloodGroup: profile?.bloodGroup || '',
        allergies: profile?.allergies || '',
        conditions: profile?.conditions || ''
    });

    // Re-sync if profile loads after initial render
    useEffect(() => {
        if (profile) {
            setFormData({
                name: profile.name || '',
                phone: profile.phone || '',
                emergencyContactName: profile.emergencyContactName || '',
                emergencyContactPhone: profile.emergencyContactPhone || '',
                address: profile.address || '',
                age: profile.age || '',
                weight: profile.weight || '',
                height: profile.height || '',
                gender: profile.gender || '',
                bloodGroup: profile.bloodGroup || '',
                allergies: profile.allergies || '',
                conditions: profile.conditions || ''
            });
        }
    }, [profile]);

    const [isChangingPass, setIsChangingPass] = useState(false);
    const [passData, setPassData] = useState({ current: '', new: '', confirm: '' });

    const handleUpdate = async (e) => {
        e.preventDefault();
        try {
            const targetId = token || profile?.id;
            if (!targetId) throw new Error("User ID not found. Please log in again.");

            await dbService.updateUserProfile(targetId, 'patients', formData);
            setToast({ message: "Account settings saved!", type: 'success' });
        } catch (err) {
            setToast({ message: `Update failed: ${err.message}`, type: 'error' });
            console.error(err);
        }
    };

    const handlePasswordUpdate = async (e) => {
        e.preventDefault();
        if (passData.new !== passData.confirm) {
            setToast({ message: "New passwords do not match!", type: 'error' });
            return;
        }
        if (passData.new.length < 6) {
            setToast({ message: "Password must be at least 6 characters", type: 'error' });
            return;
        }

        try {
            await dbService.updateUserProfile(profile.id, 'patients', { password: passData.new });
            setToast({ message: "Password updated successfully!", type: 'success' });
            setIsChangingPass(false);
            setPassData({ current: '', new: '', confirm: '' });
        } catch (e) {
            setToast({ message: "Password update failed", type: 'error' });
        }
    };


    return (
        <div style={styles.settingsLayout}>
            <div style={styles.card}>
                <h3 style={styles.cardTitle}>Profile Information</h3>
                <form onSubmit={handleUpdate} style={styles.form}>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                        <div style={styles.formGroup}>
                            <label style={styles.label}>Full Name</label>
                            <input style={styles.input} value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })} />
                        </div>
                        <div style={styles.formGroup}>
                            <label style={styles.label}>Phone Number</label>
                            <input style={styles.input} value={formData.phone} onChange={e => setFormData({ ...formData, phone: e.target.value })} />
                        </div>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1rem' }}>
                        <div style={styles.formGroup}>
                            <label style={styles.label}>Age</label>
                            <input type="number" style={styles.input} value={formData.age} onChange={e => setFormData({ ...formData, age: e.target.value })} />
                        </div>
                        <div style={styles.formGroup}>
                            <label style={styles.label}>Gender</label>
                            <select style={styles.input} value={formData.gender} onChange={e => setFormData({ ...formData, gender: e.target.value })}>
                                <option value="">Select</option>
                                <option value="Male">Male</option>
                                <option value="Female">Female</option>
                                <option value="Other">Other</option>
                            </select>
                        </div>
                        <div style={styles.formGroup}>
                            <label style={styles.label}>Blood Group</label>
                            <select style={styles.input} value={formData.bloodGroup} onChange={e => setFormData({ ...formData, bloodGroup: e.target.value })}>
                                <option value="">Select</option>
                                <option value="A+">A+</option>
                                <option value="A-">A-</option>
                                <option value="B+">B+</option>
                                <option value="B-">B-</option>
                                <option value="O+">O+</option>
                                <option value="O-">O-</option>
                                <option value="AB+">AB+</option>
                                <option value="AB-">AB-</option>
                            </select>
                        </div>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                        <div style={styles.formGroup}>
                            <label style={styles.label}>Weight (kg)</label>
                            <input type="number" style={styles.input} value={formData.weight} onChange={e => setFormData({ ...formData, weight: e.target.value })} />
                        </div>
                        <div style={styles.formGroup}>
                            <label style={styles.label}>Height (cm)</label>
                            <input type="number" style={styles.input} value={formData.height} onChange={e => setFormData({ ...formData, height: e.target.value })} />
                        </div>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                        <div style={styles.formGroup}>
                            <label style={styles.label}>Emergency Contact (Name)</label>
                            <input style={styles.input} value={formData.emergencyContactName} onChange={e => setFormData({ ...formData, emergencyContactName: e.target.value })} />
                        </div>
                        <div style={styles.formGroup}>
                            <label style={styles.label}>Emergency Phone</label>
                            <input style={styles.input} value={formData.emergencyContactPhone} onChange={e => setFormData({ ...formData, emergencyContactPhone: e.target.value })} />
                        </div>
                    </div>

                    <div style={styles.formGroup}>
                        <label style={styles.label}>Allergies</label>
                        <input style={styles.input} placeholder="e.g. Peanuts, Penicillin" value={formData.allergies} onChange={e => setFormData({ ...formData, allergies: e.target.value })} />
                    </div>

                    <div style={styles.formGroup}>
                        <label style={styles.label}>Medical Conditions</label>
                        <textarea style={{ ...styles.input, minHeight: '80px', paddingTop: '10px' }} placeholder="e.g. Hypertension, Diabetes" value={formData.conditions} onChange={e => setFormData({ ...formData, conditions: e.target.value })} />
                    </div>

                    <button type="submit" style={styles.primaryBtn}><Save size={18} /> Save Settings</button>
                </form>
            </div>

            <div style={{ ...styles.card, display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <h3 style={styles.cardTitle}>Privacy & Security</h3>
                <TwoFactorSettingsCard />
                <div style={styles.securityOption} onClick={() => setIsChangingPass(true)}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <div style={{ ...styles.iconWrapper, background: 'rgba(59, 130, 246, 0.1)', color: '#3b82f6', padding: '8px', borderRadius: '10px' }}>
                            <Lock size={18} />
                        </div>
                        <span>Update Password</span>
                    </div>
                    <ChevronRight size={16} color="#64748b" />
                </div>
            </div>

            {isChangingPass && (
                <>
                    <div style={styles.overlay} onClick={() => setIsChangingPass(false)} />
                    <div style={{ ...styles.card, position: 'fixed', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', zIndex: 1100, width: '400px', boxShadow: '0 20px 25px -5px rgba(0,0,0,0.5)' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                            <h3 style={styles.cardTitle}>Change Password</h3>
                            <button onClick={() => setIsChangingPass(false)} style={{ background: 'transparent', border: 'none', color: '#64748b', cursor: 'pointer' }}><X size={20} /></button>
                        </div>
                        <form onSubmit={handlePasswordUpdate} style={styles.form}>
                            <div style={styles.formGroup}>
                                <label style={styles.label}>Current Password</label>
                                <input type="password" style={styles.input} required value={passData.current} onChange={e => setPassData({ ...passData, current: e.target.value })} />
                            </div>
                            <div style={styles.formGroup}>
                                <label style={styles.label}>New Password</label>
                                <input type="password" style={styles.input} required value={passData.new} onChange={e => setPassData({ ...passData, new: e.target.value })} />
                            </div>
                            <div style={styles.formGroup}>
                                <label style={styles.label}>Confirm New Password</label>
                                <input type="password" style={styles.input} required value={passData.confirm} onChange={e => setPassData({ ...passData, confirm: e.target.value })} />
                            </div>
                            <div style={{ display: 'flex', gap: '10px', marginTop: '1rem' }}>
                                <button type="submit" style={{ ...styles.primaryBtn, flex: 1 }}>Update Password</button>
                            </div>
                        </form>
                    </div>
                </>
            )}
        </div>
    );
};

const styles = {
    dashboardWrapper: { padding: '1.25rem 1.5rem', color: 'var(--text-primary)' },
    headerFlex: { display: 'flex', alignItems: 'center', gap: '8px' },
    logoBox: { background: 'var(--color-accent)', padding: '5px', borderRadius: '8px', display: 'flex', alignItems: 'center' },
    main: { flex: 1, padding: '1.25rem', overflowY: 'auto' },
    topHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' },
    greeting: { fontSize: '1.5rem', fontWeight: '800', margin: 0, color: 'var(--text-primary)' },
    subtitle: { color: 'var(--text-muted)', fontSize: '0.88rem', margin: '2px 0 0 0' },
    headerActions: { display: 'flex', alignItems: 'center', gap: '0.85rem' },
    avatarCircle: { width: '34px', height: '34px', borderRadius: '50%', background: 'linear-gradient(135deg, #0d9488, #0284c7)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold', fontSize: '0.78rem' },

    overviewLayout: { display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) 280px', gap: '1.25rem' },
    mainCol: { display: 'flex', flexDirection: 'column', gap: '1.25rem' },
    sideCol: { display: 'flex', flexDirection: 'column', gap: '1.25rem' },

    vitalsGrid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(135px, 1fr))', gap: '0.9rem' },
    vitalCard: { background: 'var(--glass-bg)', backdropFilter: 'var(--glass-blur)', WebkitBackdropFilter: 'var(--glass-blur)', padding: '0.95rem 1rem', borderRadius: '16px', display: 'flex', alignItems: 'center', gap: '0.75rem', border: '1px solid var(--glass-border-subtle)', boxShadow: 'var(--glass-highlight), var(--glass-shadow)' },
    vitalIcon: { background: 'var(--surface-pill)', padding: '8px', borderRadius: '10px' },
    vitalValue: { fontSize: '1.1rem', fontWeight: '800', color: 'var(--text-primary)' },
    vitalUnit: { fontSize: '0.72rem', color: 'var(--text-muted)' },
    vitalLabel: { fontSize: '0.76rem', color: 'var(--text-muted)' },

    card: { background: 'var(--glass-bg)', backdropFilter: 'var(--glass-blur)', WebkitBackdropFilter: 'var(--glass-blur)', padding: '1.2rem', borderRadius: '18px', border: '1px solid var(--glass-border-subtle)', boxShadow: 'var(--glass-highlight), var(--glass-shadow)' },
    cardHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' },
    cardTitle: { fontSize: '1rem', fontWeight: '700', margin: 0, color: 'var(--text-primary)' },
    bookIconBtn: { background: 'var(--surface-pill)', border: '1px solid var(--glass-border-subtle)', color: 'var(--color-accent)', padding: '6px', borderRadius: '50%', cursor: 'pointer' },

    activeAptBox: { background: 'var(--glass-bg-subtle)', border: '1px solid var(--glass-border-subtle)', padding: '0.95rem 1rem', borderRadius: '14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' },
    docInfo: { display: 'flex', gap: '10px', alignItems: 'center' },
    docInitial: { width: '34px', height: '34px', borderRadius: '9px', background: 'var(--surface-pill)', color: 'var(--color-accent)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold', fontSize: '0.8rem' },
    badge: { padding: '3px 10px', borderRadius: '20px', fontSize: '0.72rem', fontWeight: 'bold' },

    conditionsList: { display: 'flex', flexDirection: 'column', gap: '0.7rem' },
    conditionItem: { background: 'var(--glass-bg-subtle)', border: '1px solid var(--glass-border-subtle)', padding: '11px 12px', borderRadius: '13px', display: 'flex', alignItems: 'center', gap: '12px' },

    profileSummaryCard: { background: 'var(--glass-bg)', backdropFilter: 'var(--glass-blur)', WebkitBackdropFilter: 'var(--glass-blur)', border: '1px solid var(--glass-border-subtle)', boxShadow: 'var(--glass-highlight), var(--glass-shadow)', padding: '1.35rem', borderRadius: '18px', textAlign: 'center' },
    largeAvatar: { width: '60px', height: '60px', borderRadius: '18px', background: 'linear-gradient(135deg, #0d9488, #0284c7)', color: '#fff', fontSize: '1.65rem', fontWeight: 'bold', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto' },
    summaryActions: { display: 'flex', flexDirection: 'column', gap: '8px' },
    secondaryBtn: { background: 'var(--surface-pill)', border: '1px solid var(--glass-border-subtle)', color: 'var(--text-primary)', padding: '8px', borderRadius: '10px', fontSize: '0.82rem', fontWeight: '600', cursor: 'pointer' },

    editVitalsBox: { background: 'var(--glass-bg-subtle)', border: '1px solid var(--glass-border-subtle)', padding: '1rem', borderRadius: '16px', display: 'flex', flexDirection: 'column', gap: '8px' },
    miniInput: { background: 'var(--input-bg)', border: '1px solid var(--input-border)', padding: '7px 10px', borderRadius: '8px', color: 'var(--text-primary)', fontSize: '0.82rem', outline: 'none' },
    miniTextarea: { background: 'var(--input-bg)', border: '1px solid var(--input-border)', padding: '7px 10px', borderRadius: '8px', color: 'var(--text-primary)', fontSize: '0.82rem', minHeight: '52px', outline: 'none' },
    saveBtnSmall: { background: 'var(--color-primary)', border: 'none', color: '#fff', padding: '7px 10px', borderRadius: '8px', cursor: 'pointer', fontSize: '0.78rem', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: '5px' },
    cancelBtnSmall: { background: 'transparent', border: 'none', color: 'var(--text-muted)', fontSize: '0.78rem', cursor: 'pointer' },

    emergencyItem: { display: 'flex', gap: '12px', alignItems: 'center', padding: '10px', background: 'rgba(239, 68, 68, 0.08)', border: '1px solid rgba(239, 68, 68, 0.16)', borderRadius: '12px' },

    list: { display: 'flex', flexDirection: 'column', gap: '8px' },
    listItem: { background: 'var(--glass-bg-subtle)', border: '1px solid var(--glass-border-subtle)', padding: '0.8rem 1.1rem', borderRadius: '14px', display: 'flex', alignItems: 'center', gap: '1rem' },
    listIcon: { background: 'var(--surface-pill)', padding: '8px', borderRadius: '10px' },
    viewBtn: { background: 'transparent', border: '1px solid var(--color-accent)', color: 'var(--color-accent)', padding: '5px 12px', borderRadius: '8px', fontSize: '0.78rem', fontWeight: '600', cursor: 'pointer' },

    recordsLayout: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: '1.25rem' },
    emptyStateContainer: { textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' },
    table: { width: '100%', borderCollapse: 'collapse', marginTop: '0.5rem' },
    th: { textAlign: 'left', padding: '9px 10px', color: 'var(--text-muted)', fontSize: '0.75rem', borderBottom: '1px solid var(--divider-color)', textTransform: 'uppercase' },
    td: { padding: '9px 10px', fontSize: '0.85rem', borderBottom: '1px solid var(--divider-color)', color: 'var(--text-primary)' },
    tr: { transition: 'background 0.2s' },

    settingsLayout: { display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) 290px', gap: '1.25rem' },
    form: { display: 'flex', flexDirection: 'column', gap: '0.9rem' },
    formGroup: { display: 'flex', flexDirection: 'column', gap: '4px' },
    label: { fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: '600' },
    input: { background: 'var(--input-bg)', border: '1px solid var(--input-border)', padding: '9px 11px', borderRadius: '10px', color: 'var(--text-primary)', outline: 'none', fontSize: '0.9rem' },
    primaryBtn: { background: 'linear-gradient(135deg, #0284c7, #0d9488)', color: '#fff', border: 'none', padding: '11px', borderRadius: '10px', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: '8px', justifyContent: 'center', cursor: 'pointer', fontSize: '0.9rem' },
    primaryBtnSmall: { background: 'linear-gradient(135deg, #0284c7, #0d9488)', color: '#fff', border: 'none', padding: '8px 14px', borderRadius: '9px', fontWeight: 'bold', cursor: 'pointer', fontSize: '0.8rem' },
    securityOption: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.85rem', background: 'var(--glass-bg-subtle)', border: '1px solid var(--glass-border-subtle)', borderRadius: '12px', cursor: 'pointer' },

    sidebar: { width: '232px', background: 'var(--glass-sidebar)', display: 'flex', flexDirection: 'column', padding: '1.5rem 0.75rem', borderRight: '1px solid var(--glass-border-subtle)', position: 'fixed', height: '100vh', zIndex: 1100, transition: 'left 0.3s ease' },
    logo: { display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '2rem', padding: '0 0.75rem' },
    nav: { flex: 1, display: 'flex', flexDirection: 'column', gap: '4px' },
    navItem: { display: 'flex', alignItems: 'center', gap: '10px', padding: '10px 12px', borderRadius: '10px', color: 'var(--text-muted)', cursor: 'pointer', fontSize: '0.86rem' },
    navActive: { background: 'var(--surface-pill)', color: 'var(--color-accent)', fontWeight: 'bold' },
    logout: { marginTop: 'auto', background: 'transparent', color: '#ef4444', border: 'none', padding: '10px', borderRadius: '10px', display: 'flex', alignItems: 'center', gap: '8px' },

    loader: { height: '70vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', background: 'transparent', color: 'var(--color-primary)' },
    overlay: { position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'var(--glass-overlay)', backdropFilter: 'blur(6px)', zIndex: 1050 }
};

export default PatientDashboard;
