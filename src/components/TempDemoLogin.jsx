import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Stethoscope, Users, Pill, User, Building, Shield } from 'lucide-react';

// TEMPORARY DEMO LOGIN — remove this component and its usages before production.
const DEMO_ROLE_CONFIGS = [
    {
        key: 'doctor',
        label: 'Doctor',
        subtitle: 'Clinical & Consults',
        route: '/doctor-dashboard',
        color: '#0284c7',
        bg: 'rgba(2, 132, 199, 0.14)',
        border: 'rgba(2, 132, 199, 0.34)',
        icon: Stethoscope,
        token: 'demo_token_doctor',
        user: {
            id: '1770743661086',
            name: 'PQR (Demo)',
            email: 'pqr@hospital.com',
            role: 'doctor',
            hospitalId: '1770739315832',
            hospitalName: 'caner hospital',
            specialization: 'General Physician',
            isDemo: true,
        },
    },
    {
        key: 'reception',
        label: 'Reception',
        subtitle: 'Queue & Front Desk',
        route: '/reception-dashboard',
        color: '#059669',
        bg: 'rgba(16, 185, 129, 0.14)',
        border: 'rgba(16, 185, 129, 0.34)',
        icon: Users,
        token: 'demo_token_reception',
        user: {
            id: '1770739361204',
            name: 'AK (Demo)',
            email: 'ak@gmail.com',
            role: 'reception',
            hospitalId: '1770739315832',
            hospitalName: 'caner hospital',
            isDemo: true,
        },
    },
    {
        key: 'pharmacy',
        label: 'Pharmacy',
        subtitle: 'Rx & Inventory',
        route: '/pharmacy-dashboard',
        color: '#d97706',
        bg: 'rgba(245, 158, 11, 0.14)',
        border: 'rgba(245, 158, 11, 0.34)',
        icon: Pill,
        token: 'demo_token_pharmacy',
        user: {
            id: '1770739582918',
            name: 'Pharma (Demo)',
            email: 'abc@gmail.com',
            role: 'pharmacy',
            hospitalId: '1770739315832',
            hospitalName: 'caner hospital',
            isDemo: true,
        },
    },
    {
        key: 'patient',
        label: 'Patient',
        subtitle: 'Visits & Records',
        route: '/patient-dashboard',
        color: '#0d9488',
        bg: 'rgba(13, 148, 136, 0.14)',
        border: 'rgba(13, 148, 136, 0.34)',
        icon: User,
        token: 'PT-076927',
        user: {
            id: 'PT-076927',
            name: 'KK (Demo)',
            email: 'krisha@gmail.com',
            phone: '92313419022',
            role: 'patient',
            isDemo: true,
        },
    },
    {
        key: 'hospital_admin',
        label: 'Hospital Admin',
        subtitle: 'Staff & Overview',
        route: '/hospital-admin-dashboard',
        color: '#7c3aed',
        bg: 'rgba(124, 58, 237, 0.14)',
        border: 'rgba(124, 58, 237, 0.34)',
        icon: Building,
        token: 'demo_token_hospital_admin',
        user: {
            id: 'demo_hospital_admin',
            name: 'Hospital Admin (Demo)',
            email: 'hospitaladmin@demo.hms',
            role: 'hospital_admin',
            hospitalId: '1770739315832',
            hospitalName: 'caner hospital',
            isDemo: true,
        },
    },
    {
        key: 'admin',
        label: 'System Admin',
        subtitle: 'All Hospitals',
        route: '/admin-dashboard',
        color: '#dc2626',
        bg: 'rgba(239, 68, 68, 0.14)',
        border: 'rgba(239, 68, 68, 0.34)',
        icon: Shield,
        token: 'demo_token_admin',
        user: {
            id: 'demo_system_admin',
            name: 'System Administrator (Demo)',
            email: 'admin@hms.com',
            role: 'admin',
            isDemo: true,
        },
    },
];

const TempDemoLogin = ({ highlightRole }) => {
    const navigate = useNavigate();
    const { setUser, setToken } = useAuth();

    const handleDemoLogin = (roleConfig) => {
        const { user, token, route, key } = roleConfig;

        if (key === 'patient') {
            localStorage.setItem('patientToken', token);
            localStorage.setItem('patientUser', JSON.stringify(user));
        } else {
            localStorage.removeItem('patientToken');
            localStorage.removeItem('patientUser');
        }

        localStorage.setItem('token', token);
        localStorage.setItem('user', JSON.stringify(user));

        setUser(user);
        setToken(token);
        navigate(route);
    };

    return (
        <div style={styles.wrapper} data-testid="temp-demo-login">
            <div style={styles.dividerRow}>
                <span style={styles.dividerLine} />
                <span style={styles.dividerLabel}>Temporary Demo Login</span>
                <span style={styles.dividerLine} />
            </div>

            <p style={styles.helperText}>
                Quick temporary access by role (no password required)
            </p>

            <div style={styles.grid}>
                {DEMO_ROLE_CONFIGS.map((roleConfig) => {
                    const IconComponent = roleConfig.icon;
                    const isHighlighted = highlightRole === roleConfig.key;
                    return (
                        <button
                            key={roleConfig.key}
                            type="button"
                            onClick={() => handleDemoLogin(roleConfig)}
                            data-testid={`demo-login-${roleConfig.key}`}
                            style={{
                                ...styles.roleButton,
                                background: isHighlighted ? roleConfig.bg : 'var(--glass-bg-subtle)',
                                borderColor: isHighlighted ? roleConfig.color : roleConfig.border,
                            }}
                        >
                            <span
                                style={{
                                    ...styles.iconBadge,
                                    background: roleConfig.bg,
                                    color: roleConfig.color,
                                }}
                            >
                                <IconComponent size={16} />
                            </span>
                            <span style={styles.textGroup}>
                                <span style={styles.roleTitle}>{roleConfig.label}</span>
                                <span style={styles.roleSubtitle}>{roleConfig.subtitle}</span>
                            </span>
                        </button>
                    );
                })}
            </div>
        </div>
    );
};

const styles = {
    wrapper: {
        marginTop: '1.1rem',
        paddingTop: '0.95rem',
        borderTop: '1px solid var(--divider-color)',
    },
    dividerRow: {
        display: 'flex',
        alignItems: 'center',
        gap: '0.55rem',
        marginBottom: '0.35rem',
    },
    dividerLine: {
        flex: 1,
        height: '1px',
        background: 'var(--divider-color)',
    },
    dividerLabel: {
        fontSize: '0.7rem',
        fontWeight: '800',
        letterSpacing: '0.07em',
        textTransform: 'uppercase',
        color: '#d97706',
    },
    helperText: {
        textAlign: 'center',
        fontSize: '0.76rem',
        color: 'var(--text-muted)',
        marginBottom: '0.65rem',
    },
    grid: {
        display: 'grid',
        gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
        gap: '0.5rem',
    },
    roleButton: {
        display: 'flex',
        alignItems: 'center',
        gap: '0.5rem',
        padding: '0.48rem 0.6rem',
        borderRadius: '11px',
        border: '1px solid var(--glass-border-subtle)',
        boxShadow: 'var(--glass-highlight)',
        color: 'var(--text-primary)',
        textAlign: 'left',
        cursor: 'pointer',
        transition: 'transform 0.15s ease, border-color 0.15s ease, background 0.15s ease',
    },
    iconBadge: {
        width: '26px',
        height: '26px',
        borderRadius: '8px',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
    },
    textGroup: {
        display: 'flex',
        flexDirection: 'column',
        minWidth: 0,
    },
    roleTitle: {
        fontSize: '0.79rem',
        fontWeight: '700',
        lineHeight: 1.2,
        color: 'var(--text-primary)',
    },
    roleSubtitle: {
        fontSize: '0.69rem',
        color: 'var(--text-muted)',
        lineHeight: 1.2,
        marginTop: '1px',
        whiteSpace: 'nowrap',
        overflow: 'hidden',
        textOverflow: 'ellipsis',
    },
};

export default TempDemoLogin;
