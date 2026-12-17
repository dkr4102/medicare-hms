import React, { useState, useEffect } from 'react';
import {
    User, Stethoscope, Clock, Bell, Lock, Globe, Save, X,
    Upload, CheckCircle, AlertCircle, Calendar, Plus, Trash2, Smartphone
} from 'lucide-react';
import { dbService } from '../services/db_service';
import { useAuth } from '../context/AuthContext';
import Toast from './Toast';
import TwoFactorSettingsCard from './TwoFactorSettingsCard';

const Settings = () => {
    const { user, token } = useAuth();
    const [activeTab, setActiveTab] = useState('Profile');
    const [loading, setLoading] = useState(false);
    const [toast, setToast] = useState(null);
    const [formData, setFormData] = useState({
        profile: {
            fullName: user?.name || '',
            specialization: '',
            qualification: '',
            experience: '',
            regNumber: '',
            email: user?.email || '',
            phone: '',
            clinicAddress: '',
            photoUrl: '',
            signatureUrl: ''
        },
        consultation: {
            fee: 500,
            followUpFee: 300,
            duration: '20',
            isOnline: true,
            maxPatients: 20
        },
        schedule: {
            workingDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
            timeSlots: [{ start: '09:00', end: '13:00' }, { start: '14:00', end: '18:00' }],
            breaks: [{ label: 'Lunch', start: '13:00', end: '14:00' }],
            holidays: []
        },
        notifications: {
            newAppt: { email: true, sms: true, push: true },
            cancelAppt: { email: true, sms: false, push: true },
            reportReady: { email: true, sms: true, push: false }
        },
        security: {
            twoFactor: false,
            lastLogins: [
                { device: 'Windows PC - Chrome', time: 'Today, 10:45 AM', ip: '192.168.1.1' },
                { device: 'iPhone 13 - Safari', time: 'Yesterday, 08:20 PM', ip: '102.14.55.2' }
            ]
        },
        integration: {
            pharmacyConn: true,
            ePrescription: true
        }
    });

    useEffect(() => {
        if (token) {
            const unsub = dbService.subscribeToDoctorSettings(token, (data) => {
                if (data && Object.keys(data).length > 0) {
                    setFormData(prev => ({ ...prev, ...data }));
                }
            });
            return () => unsub();
        }
    }, [token]);

    const handleSave = async () => {
        setLoading(true);
        try {
            await dbService.saveDoctorSettings(token, formData);
            setToast({ message: 'Settings saved successfully!', type: 'success' });
        } catch (err) {
            setToast({ message: 'Failed to save settings: ' + err.message, type: 'error' });
        } finally {
            setLoading(false);
        }
    };

    const handleInputChange = (section, field, value) => {
        setFormData(prev => ({
            ...prev,
            [section]: {
                ...prev[section],
                [field]: value
            }
        }));
    };

    const handleNotificationToggle = (category, channel) => {
        setFormData(prev => ({
            ...prev,
            notifications: {
                ...prev.notifications,
                [category]: {
                    ...prev.notifications[category],
                    [channel]: !prev.notifications[category][channel]
                }
            }
        }));
    };

    const tabs = [
        { id: 'Profile', icon: <User size={18} /> },
        { id: 'Consultation', icon: <Stethoscope size={18} /> },
        { id: 'Schedule', icon: <Calendar size={18} /> },
        { id: 'Notifications', icon: <Bell size={18} /> },
        { id: 'Security', icon: <Lock size={18} /> },
        { id: 'Integration', icon: <Globe size={18} /> }
    ];

    return (
        <div className="doctor-dashboard-container">
            <header className="dashboard-header" style={{ marginBottom: '1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                    <h1 className="logo-text">Practice Settings</h1>
                    <p style={{ color: 'var(--text-muted)' }}>Configure your clinical workflow and personal profile</p>
                </div>
                <div style={{ display: 'flex', gap: '12px' }}>
                    <button className="btn-secondary" style={{ padding: '0.6rem 1.2rem' }}>
                        Cancel
                    </button>
                    <button
                        className="btn-primary"
                        style={{ padding: '0.6rem 1.5rem', display: 'flex', alignItems: 'center', gap: '8px' }}
                        onClick={handleSave}
                        disabled={loading}
                    >
                        <Save size={18} /> {loading ? 'Saving...' : 'Save Changes'}
                    </button>
                </div>
            </header>

            <div style={{ display: 'grid', gridTemplateColumns: '240px 1fr', gap: '2rem' }}>
                {/* Tabs Sidebar */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    {tabs.map(tab => (
                        <button
                            key={tab.id}
                            onClick={() => setActiveTab(tab.id)}
                            style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '12px',
                                padding: '12px 16px',
                                borderRadius: '12px',
                                border: 'none',
                                background: activeTab === tab.id ? 'var(--surface-pill)' : 'transparent',
                                color: activeTab === tab.id ? 'var(--color-primary)' : 'var(--text-muted)',
                                cursor: 'pointer',
                                textAlign: 'left',
                                transition: '0.2s',
                                fontWeight: activeTab === tab.id ? '600' : '400'
                            }}
                        >
                            {tab.icon}
                            {tab.id}
                        </button>
                    ))}
                </div>

                {/* Tab Content */}
                <div className="table-container" style={{ padding: '2rem' }}>
                    {activeTab === 'Profile' && (
                        <section>
                            <h3 style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <User size={20} color="#3b82f6" /> Profile Information
                            </h3>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
                                <div className="form-group">
                                    <label style={{ color: '#94a3b8', fontSize: '0.85rem' }}>Full Name</label>
                                    <input
                                        type="text"
                                        className="hms-input"
                                        value={formData.profile.fullName}
                                        onChange={(e) => handleInputChange('profile', 'fullName', e.target.value)}
                                    />
                                </div>
                                <div className="form-group">
                                    <label style={{ color: '#94a3b8', fontSize: '0.85rem' }}>Specialization</label>
                                    <input
                                        type="text"
                                        className="hms-input"
                                        placeholder="e.g. Cardiologist"
                                        value={formData.profile.specialization}
                                        onChange={(e) => handleInputChange('profile', 'specialization', e.target.value)}
                                    />
                                </div>
                                <div className="form-group">
                                    <label style={{ color: '#94a3b8', fontSize: '0.85rem' }}>Qualification</label>
                                    <input
                                        type="text"
                                        className="hms-input"
                                        placeholder="e.g. MBBS, MD"
                                        value={formData.profile.qualification}
                                        onChange={(e) => handleInputChange('profile', 'qualification', e.target.value)}
                                    />
                                </div>
                                <div className="form-group">
                                    <label style={{ color: '#94a3b8', fontSize: '0.85rem' }}>Experience (Years)</label>
                                    <input
                                        type="number"
                                        className="hms-input"
                                        value={formData.profile.experience}
                                        onChange={(e) => handleInputChange('profile', 'experience', e.target.value)}
                                    />
                                </div>
                                <div className="form-group">
                                    <label style={{ color: '#94a3b8', fontSize: '0.85rem' }}>Registration Number</label>
                                    <input
                                        type="text"
                                        className="hms-input"
                                        value={formData.profile.regNumber}
                                        onChange={(e) => handleInputChange('profile', 'regNumber', e.target.value)}
                                    />
                                </div>
                                <div className="form-group">
                                    <label style={{ color: '#94a3b8', fontSize: '0.85rem' }}>Clinic Address</label>
                                    <input
                                        type="text"
                                        className="hms-input"
                                        value={formData.profile.clinicAddress}
                                        onChange={(e) => handleInputChange('profile', 'clinicAddress', e.target.value)}
                                    />
                                </div>
                            </div>

                            <div style={{ marginTop: '2rem', display: 'flex', gap: '2rem' }}>
                                <div style={{ flex: 1 }}>
                                    <label style={{ color: 'var(--text-muted)', fontSize: '0.85rem', display: 'block', marginBottom: '0.8rem' }}>Profile Photo</label>
                                    <div style={{ border: '2px dashed var(--divider-color)', padding: '2rem', borderRadius: '16px', textAlign: 'center' }}>
                                        <Upload size={32} color="var(--text-faint)" style={{ marginBottom: '0.5rem' }} />
                                        <p style={{ fontSize: '0.8rem', color: 'var(--text-faint)' }}>Upload JPG/PNG (Max 2MB)</p>
                                    </div>
                                </div>
                                <div style={{ flex: 1 }}>
                                    <label style={{ color: 'var(--text-muted)', fontSize: '0.85rem', display: 'block', marginBottom: '0.8rem' }}>Digital Signature</label>
                                    <div style={{ border: '2px dashed var(--divider-color)', padding: '2rem', borderRadius: '16px', textAlign: 'center' }}>
                                        <Upload size={32} color="var(--text-faint)" style={{ marginBottom: '0.5rem' }} />
                                        <p style={{ fontSize: '0.8rem', color: 'var(--text-faint)' }}>Transparent PNG (Max 1MB)</p>
                                    </div>
                                </div>
                            </div>
                        </section>
                    )}

                    {activeTab === 'Consultation' && (
                        <section>
                            <h3 style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <Stethoscope size={20} color="#10b981" /> Consultation Preferences
                            </h3>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
                                <div className="form-group">
                                    <label style={{ color: '#94a3b8', fontSize: '0.85rem' }}>Consultation Fee ($)</label>
                                    <input
                                        type="number"
                                        className="hms-input"
                                        value={formData.consultation.fee}
                                        onChange={(e) => handleInputChange('consultation', 'fee', e.target.value)}
                                    />
                                </div>
                                <div className="form-group">
                                    <label style={{ color: '#94a3b8', fontSize: '0.85rem' }}>Follow-up Fee ($)</label>
                                    <input
                                        type="number"
                                        className="hms-input"
                                        value={formData.consultation.followUpFee}
                                        onChange={(e) => handleInputChange('consultation', 'followUpFee', e.target.value)}
                                    />
                                </div>
                                <div className="form-group">
                                    <label style={{ color: '#94a3b8', fontSize: '0.85rem' }}>Default Duration</label>
                                    <select
                                        className="hms-input"
                                        value={formData.consultation.duration}
                                        onChange={(e) => handleInputChange('consultation', 'duration', e.target.value)}
                                    >
                                        <option value="15">15 Minutes</option>
                                        <option value="20">20 Minutes</option>
                                        <option value="30">30 Minutes</option>
                                        <option value="45">45 Minutes</option>
                                    </select>
                                </div>
                                <div className="form-group">
                                    <label style={{ color: '#94a3b8', fontSize: '0.85rem' }}>Max Patients Per Day</label>
                                    <input
                                        type="number"
                                        className="hms-input"
                                        value={formData.consultation.maxPatients}
                                        onChange={(e) => handleInputChange('consultation', 'maxPatients', e.target.value)}
                                    />
                                </div>
                            </div>
                            <div style={{ marginTop: '1.5rem', padding: '1.5rem', background: 'rgba(59, 130, 246, 0.05)', borderRadius: '16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                <div>
                                    <h4 style={{ margin: 0 }}>Online Consultation</h4>
                                    <p style={{ margin: 0, fontSize: '0.85rem', color: '#94a3b8' }}>Available for video visits</p>
                                </div>
                                <button
                                    onClick={() => handleInputChange('consultation', 'isOnline', !formData.consultation.isOnline)}
                                    style={{
                                        width: '48px', height: '24px', borderRadius: '12px',
                                        background: formData.consultation.isOnline ? '#3b82f6' : '#334155',
                                        border: 'none', position: 'relative', cursor: 'pointer'
                                    }}
                                >
                                    <div style={{
                                        width: '18px', height: '18px', background: '#fff', borderRadius: '50%',
                                        position: 'absolute', top: '3px',
                                        left: formData.consultation.isOnline ? '27px' : '3px',
                                        transition: '0.2s'
                                    }} />
                                </button>
                            </div>
                        </section>
                    )}

                    {activeTab === 'Schedule' && (
                        <section>
                            <h3 style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <Calendar size={20} color="#f59e0b" /> Weekly Availability
                            </h3>
                            <div style={{ display: 'flex', gap: '8px', marginBottom: '2rem', flexWrap: 'wrap' }}>
                                {['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].map(day => (
                                    <button
                                        key={day}
                                        onClick={() => {
                                            const active = formData.schedule.workingDays.includes(day);
                                            const newDays = active
                                                ? formData.schedule.workingDays.filter(d => d !== day)
                                                : [...formData.schedule.workingDays, day];
                                            handleInputChange('schedule', 'workingDays', newDays);
                                        }}
                                        style={{
                                            padding: '8px 16px', borderRadius: '20px',
                                            background: formData.schedule.workingDays.includes(day) ? 'var(--color-primary)' : 'var(--surface-pill)',
                                            color: formData.schedule.workingDays.includes(day) ? '#fff' : 'var(--text-muted)',
                                            border: '1px solid var(--glass-border-subtle)', cursor: 'pointer', fontSize: '0.85rem', fontWeight: '600'
                                        }}
                                    >
                                        {day.substring(0, 3)}
                                    </button>
                                ))}
                            </div>

                            <h4 style={{ color: '#94a3b8', fontSize: '0.9rem', marginBottom: '1rem' }}>Active Time Slots</h4>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                                {formData.schedule.timeSlots.map((slot, idx) => (
                                    <div key={idx} style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                                        <input type="time" className="hms-input" style={{ width: '120px' }} value={slot.start} />
                                        <span style={{ color: '#64748b' }}>to</span>
                                        <input type="time" className="hms-input" style={{ width: '120px' }} value={slot.end} />
                                        <button style={{ padding: '8px', border: 'none', background: 'transparent', color: '#ef4444', cursor: 'pointer' }}>
                                            <Trash2 size={18} />
                                        </button>
                                    </div>
                                ))}
                                <button style={{ display: 'flex', alignItems: 'center', gap: '8px', width: 'fit-content', padding: '8px 16px', borderRadius: '8px', border: '1px dashed #3b82f6', color: '#3b82f6', background: 'transparent', cursor: 'pointer' }}>
                                    <Plus size={16} /> Add Slot
                                </button>
                            </div>
                        </section>
                    )}

                    {activeTab === 'Notifications' && (
                        <section>
                            <h3 style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <Bell size={20} color="#8b5cf6" /> Alerts & Notifications
                            </h3>
                            <table className="hms-table">
                                <thead>
                                    <tr>
                                        <th>Notification Type</th>
                                        <th style={{ textAlign: 'center' }}>Email</th>
                                        <th style={{ textAlign: 'center' }}>SMS</th>
                                        <th style={{ textAlign: 'center' }}>Push</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {[
                                        { label: 'New Appointments', key: 'newAppt' },
                                        { label: 'Cancellations', key: 'cancelAppt' }
                                    ].map(row => (
                                        <tr key={row.key}>
                                            <td>{row.label}</td>
                                            <td style={{ textAlign: 'center' }}>
                                                <input
                                                    type="checkbox"
                                                    checked={formData.notifications[row.key].email}
                                                    onChange={() => handleNotificationToggle(row.key, 'email')}
                                                />
                                            </td>
                                            <td style={{ textAlign: 'center' }}>
                                                <input
                                                    type="checkbox"
                                                    checked={formData.notifications[row.key].sms}
                                                    onChange={() => handleNotificationToggle(row.key, 'sms')}
                                                />
                                            </td>
                                            <td style={{ textAlign: 'center' }}>
                                                <input
                                                    type="checkbox"
                                                    checked={formData.notifications[row.key].push}
                                                    onChange={() => handleNotificationToggle(row.key, 'push')}
                                                />
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </section>
                    )}

                    {activeTab === 'Security' && (
                        <section>
                            <h3 style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <Lock size={20} color="#ef4444" /> Account Security
                            </h3>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                                <TwoFactorSettingsCard />

                                <div style={{ padding: '1.5rem', background: 'rgba(239, 68, 68, 0.05)', borderRadius: '16px', border: '1px solid rgba(239, 68, 68, 0.1)' }}>
                                    <h4 style={{ margin: '0 0 1rem 0' }}>Change Password</h4>
                                    <div style={{ display: 'flex', gap: '12px' }}>
                                        <input type="password" placeholder="New Password" className="hms-input" />
                                        <button className="btn-primary" style={{ background: '#ef4444' }}>Update</button>
                                    </div>
                                </div>

                                <div>
                                    <h4 style={{ marginBottom: '1rem', fontSize: '0.9rem', color: '#94a3b8' }}>Recent Activity</h4>
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                                        {formData.security.lastLogins.map((log, idx) => (
                                            <div key={idx} style={{ padding: '12px', background: 'var(--glass-bg-subtle)', border: '1px solid var(--glass-border-subtle)', borderRadius: '12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                                <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                                                    <Smartphone size={18} color="var(--text-muted)" />
                                                    <div>
                                                        <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--text-primary)' }}>{log.device}</p>
                                                        <p style={{ margin: 0, fontSize: '0.75rem', color: 'var(--text-muted)' }}>IP: {log.ip}</p>
                                                    </div>
                                                </div>
                                                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{log.time}</span>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        </section>
                    )}

                    {activeTab === 'Integration' && (
                        <section>
                            <h3 style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <Globe size={20} color="#3b82f6" /> Integrations & Ecosystem
                            </h3>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '1rem' }}>
                                {[
                                    { label: 'Pharmacy Integration', desc: 'Auto-sync prescriptions with local pharmacies', key: 'pharmacyConn' },
                                    { label: 'e-Prescription (MCI Compliant)', desc: 'Generate verified digital prescriptions', key: 'ePrescription' }
                                ].map(item => (
                                    <div key={item.key} style={{ padding: '1.5rem', background: 'var(--glass-bg-subtle)', border: '1px solid var(--glass-border-subtle)', borderRadius: '16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                        <div>
                                            <h4 style={{ margin: 0, color: 'var(--text-primary)' }}>{item.label}</h4>
                                            <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-muted)' }}>{item.desc}</p>
                                        </div>
                                        <button
                                            onClick={() => handleInputChange('integration', item.key, !formData.integration[item.key])}
                                            style={{
                                                width: '48px', height: '24px', borderRadius: '12px',
                                                background: formData.integration[item.key] ? '#3b82f6' : '#334155',
                                                border: 'none', position: 'relative', cursor: 'pointer'
                                            }}
                                        >
                                            <div style={{
                                                width: '18px', height: '18px', background: '#fff', borderRadius: '50%',
                                                position: 'absolute', top: '3px',
                                                left: formData.integration[item.key] ? '27px' : '3px',
                                                transition: '0.2s'
                                            }} />
                                        </button>
                                    </div>
                                ))}
                            </div>
                        </section>
                    )}
                </div>
            </div>

            {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
        </div>
    );
};

export default Settings;
