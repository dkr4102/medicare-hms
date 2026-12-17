import React, { useState } from 'react';
import { X, Copy, Check, Building, Mail, Phone, FileText, MapPin, Users } from 'lucide-react';
import { api } from '../services/api';

const HospitalRegistrationModal = ({ onClose, onRegisterSuccess }) => {
    const [formData, setFormData] = useState({
        name: '',
        email: '',
        phone: '',
        license: '',
        address: '',
        roles: {
            doctor: false,
            reception: false,
            pharmacy: false,
            lab: false
        }
    });

    const [generatedPassword, setGeneratedPassword] = useState(null);
    const [copied, setCopied] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleRoleChange = (role) => {
        setFormData(prev => ({
            ...prev,
            roles: { ...prev.roles, [role]: !prev.roles[role] }
        }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (isSubmitting) return;

        // Validation Check
        if (!formData.name.trim() || !formData.email.trim() || !formData.phone.trim() ||
            !formData.license.trim() || !formData.address.trim()) {
            alert("Please fill in all hospital details.");
            return;
        }

        // Check for at least one role
        const hasRole = Object.values(formData.roles).some(isActive => isActive);
        if (!hasRole) {
            alert("Please select at least one role for this hospital.");
            return;
        }

        setIsSubmitting(true);
        try {
            // Generate Password
            const password = api.generatePassword();
            setGeneratedPassword(password);

            // Save to DB
            const newHospital = {
                ...formData,
                password: password, // In a real app, hash this!
                status: 'Active'
            };

            await api.addHospital(newHospital);
            if (onRegisterSuccess) onRegisterSuccess();
        } catch (error) {
            alert("Failed to register hospital. Please try again.");
            console.error(error);
        } finally {
            setIsSubmitting(false);
        }
    };

    const copyToClipboard = () => {
        navigator.clipboard.writeText(generatedPassword);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    return (
        <div style={styles.overlay}>
            <div style={styles.modal}>
                <div style={styles.header}>
                    <h2 style={styles.title}>{generatedPassword ? 'Registration Complete' : 'Register New Hospital'}</h2>
                    <button onClick={onClose} style={styles.closeBtn}><X size={24} /></button>
                </div>

                {!generatedPassword ? (
                    <form style={styles.form} onSubmit={handleSubmit}>
                        <div style={styles.grid}>
                            <div style={styles.inputGroup}>
                                <label style={styles.label}><Building size={16} /> Hospital Name</label>
                                <input required style={styles.input} onChange={e => setFormData({ ...formData, name: e.target.value })} />
                            </div>
                            <div style={styles.inputGroup}>
                                <label style={styles.label}><Mail size={16} /> Official Email</label>
                                <input required type="email" style={styles.input} onChange={e => setFormData({ ...formData, email: e.target.value })} />
                            </div>
                            <div style={styles.inputGroup}>
                                <label style={styles.label}><Phone size={16} /> Contact Number</label>
                                <input required style={styles.input} onChange={e => setFormData({ ...formData, phone: e.target.value })} />
                            </div>
                            <div style={styles.inputGroup}>
                                <label style={styles.label}><FileText size={16} /> License Number</label>
                                <input required style={styles.input} onChange={e => setFormData({ ...formData, license: e.target.value })} />
                            </div>
                            <div style={{ ...styles.inputGroup, gridColumn: '1 / -1' }}>
                                <label style={styles.label}><MapPin size={16} /> Address / Location</label>
                                <textarea required style={styles.textarea} onChange={e => setFormData({ ...formData, address: e.target.value })} />
                            </div>
                        </div>

                        <div style={styles.roleSection}>
                            <label style={styles.label}><Users size={16} /> Enable Roles</label>
                            <div style={styles.roleGrid}>
                                {['Doctor', 'Reception', 'Pharmacy', 'Lab'].map(role => {
                                    const key = role.toLowerCase();
                                    return (
                                        <label key={key} style={styles.checkboxLabel}>
                                            <input
                                                type="checkbox"
                                                checked={formData.roles[key]}
                                                onChange={() => handleRoleChange(key)}
                                            />
                                            {role}
                                        </label>
                                    );
                                })}
                            </div>
                        </div>

                        <button type="submit" style={styles.submitBtn}>Register Hospital</button>
                    </form>
                ) : (
                    <div style={styles.successView}>
                        <div style={styles.successIcon}><Check size={40} /></div>
                        <h3>Hospital Registered Successfully!</h3>
                        <p style={{ color: '#94a3b8', marginBottom: '1.5rem' }}>Please share these credentials with the hospital administrator securely.</p>

                        <div style={styles.passwordBox}>
                            <span style={styles.passLabel}>System Password:</span>
                            <div style={styles.passValue}>
                                {generatedPassword}
                                <button onClick={copyToClipboard} style={styles.copyBtn} title="Copy Password">
                                    {copied ? <Check size={20} color="#22c55e" /> : <Copy size={20} />}
                                </button>
                            </div>
                        </div>

                        <button onClick={onClose} style={styles.doneBtn}>Done</button>
                    </div>
                )}
            </div>
        </div>
    );
};

const styles = {
    overlay: {
        position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
        background: 'var(--glass-overlay)', backdropFilter: 'blur(8px)',
        display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000
    },
    modal: {
        background: 'var(--glass-modal)', backdropFilter: 'var(--glass-blur)', WebkitBackdropFilter: 'var(--glass-blur)',
        width: '90%', maxWidth: '580px',
        borderRadius: '20px', padding: '1.5rem', border: '1px solid var(--glass-border-subtle)',
        boxShadow: 'var(--glass-highlight), 0 25px 50px -12px rgba(0,0,0,0.35)', maxHeight: '90vh', overflowY: 'auto'
    },
    header: {
        display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem'
    },
    title: {
        color: 'var(--text-primary)', fontSize: '1.3rem', fontWeight: '800'
    },
    closeBtn: {
        background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer'
    },
    form: { display: 'flex', flexDirection: 'column', gap: '1rem' },
    grid: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' },
    inputGroup: { display: 'flex', flexDirection: 'column', gap: '0.35rem' },
    label: { display: 'flex', alignItems: 'center', gap: '0.4rem', color: 'var(--text-muted)', fontSize: '0.84rem', fontWeight: '600' },
    input: {
        background: 'var(--input-bg)', border: '1px solid var(--input-border)', borderRadius: '10px',
        padding: '0.65rem 0.8rem', color: 'var(--text-primary)', fontSize: '0.92rem', outline: 'none'
    },
    textarea: {
        background: 'var(--input-bg)', border: '1px solid var(--input-border)', borderRadius: '10px',
        padding: '0.65rem 0.8rem', color: 'var(--text-primary)', fontSize: '0.92rem', outline: 'none', minHeight: '64px', fontFamily: 'inherit'
    },
    roleSection: { borderTop: '1px solid var(--divider-color)', paddingTop: '1.5rem' },
    roleGrid: { display: 'flex', flexWrap: 'wrap', gap: '1rem', marginTop: '0.8rem' },
    checkboxLabel: {
        display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-primary)',
        background: 'var(--surface-pill)', border: '1px solid var(--glass-border-subtle)', padding: '0.5rem 1rem', borderRadius: '9999px', cursor: 'pointer', userSelect: 'none', fontWeight: '600'
    },
    submitBtn: {
        background: 'linear-gradient(135deg, #0284c7, #0d9488)', color: '#fff', padding: '1rem', borderRadius: '14px',
        border: 'none', fontSize: '1rem', fontWeight: 'bold', cursor: 'pointer', marginTop: '1rem',
        boxShadow: '0 8px 20px -6px rgba(2, 132, 199, 0.4)'
    },
    successView: { textAlign: 'center', padding: '1rem 0', color: 'var(--text-primary)' },
    successIcon: {
        width: '80px', height: '80px', background: 'rgba(16, 185, 129, 0.16)', color: '#10b981',
        borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1.5rem'
    },
    passwordBox: {
        background: 'var(--input-bg)', padding: '1.5rem', borderRadius: '18px', border: '1px dashed var(--input-border)',
        marginBottom: '2rem', display: 'flex', flexDirection: 'column', gap: '0.5rem', alignItems: 'center'
    },
    passLabel: { color: 'var(--text-muted)', fontSize: '0.9rem', textTransform: 'uppercase', letterSpacing: '1px' },
    passValue: { fontSize: '2rem', fontWeight: 'bold', letterSpacing: '2px', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '1rem' },
    copyBtn: {
        background: 'var(--surface-pill)', border: '1px solid var(--glass-border-subtle)', borderRadius: '8px',
        width: '40px', height: '40px', display: 'flex', alignItems: 'center', justifyContent: 'center',
        color: 'var(--text-primary)', cursor: 'pointer', transition: 'background 0.2s'
    },
    doneBtn: {
        background: 'var(--surface-pill)', color: 'var(--text-primary)', padding: '0.8rem 2rem', borderRadius: '10px',
        border: '1px solid var(--glass-border-subtle)', fontSize: '1rem', fontWeight: 'bold', cursor: 'pointer'
    }
};

export default HospitalRegistrationModal;
