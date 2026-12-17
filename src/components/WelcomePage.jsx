import React from 'react';
import { Link } from 'react-router-dom';
import {
    Stethoscope,
    User,
    HeartPulse,
    ShieldCheck,
    Clock,
    Pill,
    ClipboardList,
    FileHeart,
    Building2,
    PhoneCall,
    ArrowRight,
    CheckCircle2,
} from 'lucide-react';
import ThemeToggle from './ThemeToggle';

const WelcomePage = () => {
    const clinicalCapabilities = [
        {
            icon: Stethoscope,
            color: '#0284c7',
            bg: 'rgba(2, 132, 199, 0.12)',
            title: 'OPD & Doctor Rounds',
            desc: 'Digital clinical notes, vitals tracking, and instant consultation workflows.',
        },
        {
            icon: ClipboardList,
            color: '#059669',
            bg: 'rgba(5, 150, 105, 0.12)',
            title: 'Live Triage Queue',
            desc: 'Real-time check-in, appointment approval, and front-desk coordination.',
        },
        {
            icon: Pill,
            color: '#d97706',
            bg: 'rgba(217, 119, 6, 0.12)',
            title: 'Digital Dispensary',
            desc: 'E-prescription fulfillment, medicine stock alerts, and GST counter billing.',
        },
        {
            icon: FileHeart,
            color: '#0d9488',
            bg: 'rgba(13, 148, 136, 0.12)',
            title: 'Unified Patient Vault',
            desc: 'Longitudinal medical history, prescriptions, and instant PDF receipts.',
        },
    ];

    return (
        <div style={styles.pageWrapper}>
            {/* Background Animation Elements */}
            <div className="ecg-line" />
            <div className="ecg-blip" />

            {/* Top Hospital Navigation Bar */}
            <header className="liquid-glass" style={styles.navbar}>
                <div style={styles.brandGroup}>
                    <div style={styles.brandMark}>
                        <HeartPulse size={18} color="#ffffff" />
                    </div>
                    <div>
                        <div style={styles.brandTitle}>HMS Connect</div>
                        <div style={styles.brandSub}>Clinical Care Network</div>
                    </div>
                </div>

                <div style={styles.navActions}>
                    <span className="liquid-pill" style={styles.statusPill}>
                        <span className="clinical-pulse-dot" />
                        24/7 Clinical Systems Active
                    </span>
                    <ThemeToggle />
                    <Link to="/admin-login" className="welcome-admin-btn">
                        <ShieldCheck size={15} />
                        Admin Portal
                    </Link>
                </div>
            </header>

            <main style={styles.mainContent}>
                {/* Hero Header */}
                <section style={styles.hero}>
                    <div className="liquid-pill" style={styles.heroBadge}>
                        <Building2 size={14} color="var(--color-primary)" />
                        <span>Multi-Hospital EHR & Department Coordination</span>
                    </div>

                    <h1 style={styles.title}>
                        Precision Healthcare,{' '}
                        <span style={styles.titleAccent}>Connected in Real Time</span>
                    </h1>

                    <p style={styles.subtitle}>
                        Unified hospital command platform connecting physicians, front-desk triage,
                        pharmacy dispensaries, and patient health records in one serene clinical workspace.
                    </p>

                    <div style={styles.trustRow}>
                        <span style={styles.trustItem}>
                            <CheckCircle2 size={15} color="#10b981" /> Real-Time Clinical Sync
                        </span>
                        <span style={styles.trustItem}>
                            <ShieldCheck size={15} color="#0284c7" /> Multi-Tenant Hospital Isolation
                        </span>
                        <span style={styles.trustItem}>
                            <Clock size={15} color="#0d9488" /> Instant OPD Queue Tracking
                        </span>
                    </div>
                </section>

                {/* Primary Portal Cards */}
                <section style={styles.cardContainer}>
                    {/* Medical Staff Card */}
                    <div className="liquid-glass-card" style={styles.card}>
                        <div style={styles.cardTopRow}>
                            <div style={{ ...styles.iconWrapper, background: 'rgba(2, 132, 199, 0.14)', borderColor: 'rgba(2, 132, 199, 0.28)' }}>
                                <Stethoscope size={24} color="var(--color-primary)" />
                            </div>
                            <span style={{ ...styles.portalTag, color: 'var(--color-primary)', background: 'rgba(2, 132, 199, 0.10)' }}>
                                Clinical Operations
                            </span>
                        </div>

                        <h2 style={styles.cardTitle}>Medical Staff & Hospital</h2>
                        <p style={styles.cardText}>
                            Access physician consultations, patient vitals, reception queue triage, pharmacy dispensing, and facility administration.
                        </p>

                        <div style={styles.featureChecklist}>
                            <span style={styles.featureChip}>Doctors & Specialists</span>
                            <span style={styles.featureChip}>Reception Desk</span>
                            <span style={styles.featureChip}>Pharmacy</span>
                            <span style={styles.featureChip}>Hospital Admin</span>
                        </div>

                        <div style={styles.buttonGroup}>
                            <Link to="/hospital-login" className="btn-primary" style={styles.primaryAction}>
                                Staff Login <ArrowRight size={16} />
                            </Link>
                            <Link to="/hospital-register" className="btn-outline" style={styles.secondaryAction}>
                                Staff Registration
                            </Link>
                        </div>
                    </div>

                    {/* Patient Care Card */}
                    <div className="liquid-glass-card" style={styles.card}>
                        <div style={styles.cardTopRow}>
                            <div style={{ ...styles.iconWrapper, background: 'rgba(13, 148, 136, 0.14)', borderColor: 'rgba(13, 148, 136, 0.28)' }}>
                                <User size={24} color="var(--color-accent)" />
                            </div>
                            <span style={{ ...styles.portalTag, color: 'var(--color-accent)', background: 'rgba(13, 148, 136, 0.10)' }}>
                                Patient Care Portal
                            </span>
                        </div>

                        <h2 style={styles.cardTitle}>Patient Health Portal</h2>
                        <p style={styles.cardText}>
                            Schedule specialist visits, monitor live appointment approvals, review lab & clinical notes, and download billing receipts.
                        </p>

                        <div style={styles.featureChecklist}>
                            <span style={styles.featureChip}>Book Specialist Visit</span>
                            <span style={styles.featureChip}>Medical History</span>
                            <span style={styles.featureChip}>Digital Prescriptions</span>
                            <span style={styles.featureChip}>PDF Bills</span>
                        </div>

                        <div style={styles.buttonGroup}>
                            <Link
                                to="/patient-login"
                                className="btn-primary"
                                style={{ ...styles.primaryAction, background: 'linear-gradient(135deg, #0d9488 0%, #0284c7 100%)' }}
                            >
                                Patient Login <ArrowRight size={16} />
                            </Link>
                            <Link to="/patient-register" className="btn-outline" style={styles.secondaryAction}>
                                Create Account
                            </Link>
                        </div>
                    </div>
                </section>

                {/* Clinical Department Capabilities Strip */}
                <section style={styles.capabilitiesSection}>
                    <div style={styles.capabilitiesGrid}>
                        {clinicalCapabilities.map((item) => {
                            const IconComp = item.icon;
                            return (
                                <div key={item.title} className="liquid-glass" style={styles.capabilityCard}>
                                    <div style={{ ...styles.capIcon, background: item.bg, color: item.color }}>
                                        <IconComp size={20} />
                                    </div>
                                    <h3 style={styles.capTitle}>{item.title}</h3>
                                    <p style={styles.capDesc}>{item.desc}</p>
                                </div>
                            );
                        })}
                    </div>
                </section>
            </main>

            {/* Hospital Info Footer */}
            <footer className="liquid-glass" style={styles.footerBar}>
                <div style={styles.footerItem}>
                    <PhoneCall size={15} color="#ef4444" />
                    <span>Emergency Triage Desk: <strong>24x7 Priority Line</strong></span>
                </div>
                <div style={styles.footerItem}>
                    <ShieldCheck size={15} color="#10b981" />
                    <span>Encrypted Clinical Telemetry • HMS Connect Network</span>
                </div>
            </footer>
        </div>
    );
};

const styles = {
    pageWrapper: {
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        padding: '0.85rem 1.5rem 1.25rem 1.5rem',
        position: 'relative',
        zIndex: 1,
        maxWidth: '1100px',
        margin: '0 auto',
        gap: '1.35rem',
    },
    navbar: {
        padding: '0.65rem 1.1rem',
        borderRadius: '16px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '0.75rem',
    },
    brandGroup: {
        display: 'flex',
        alignItems: 'center',
        gap: '0.65rem',
    },
    brandMark: {
        width: '34px',
        height: '34px',
        borderRadius: '10px',
        background: 'linear-gradient(135deg, #0284c7, #0d9488)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        boxShadow: '0 6px 14px -4px rgba(2, 132, 199, 0.4)',
    },
    brandTitle: {
        fontSize: '1rem',
        fontWeight: '800',
        color: 'var(--text-primary)',
        lineHeight: 1.1,
    },
    brandSub: {
        fontSize: '0.68rem',
        fontWeight: '700',
        letterSpacing: '0.06em',
        textTransform: 'uppercase',
        color: 'var(--color-accent)',
    },
    navActions: {
        display: 'flex',
        alignItems: 'center',
        gap: '0.6rem',
        flexWrap: 'wrap',
    },
    statusPill: {
        fontSize: '0.74rem',
    },
    mainContent: {
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: '1.5rem',
    },
    hero: {
        textAlign: 'center',
        maxWidth: '680px',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: '0.65rem',
        paddingTop: '0.15rem',
    },
    heroBadge: {
        marginBottom: '0.1rem',
    },
    title: {
        fontSize: 'clamp(1.7rem, 3vw, 2.45rem)',
        fontWeight: '800',
        lineHeight: 1.15,
        letterSpacing: '-0.025em',
        color: 'var(--text-primary)',
    },
    titleAccent: {
        background: 'linear-gradient(135deg, #0284c7 0%, #0d9488 100%)',
        WebkitBackgroundClip: 'text',
        WebkitTextFillColor: 'transparent',
    },
    subtitle: {
        fontSize: '0.96rem',
        color: 'var(--text-muted)',
        maxWidth: '580px',
        lineHeight: 1.55,
    },
    trustRow: {
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '1.15rem',
        flexWrap: 'wrap',
        marginTop: '0.15rem',
    },
    trustItem: {
        display: 'inline-flex',
        alignItems: 'center',
        gap: '5px',
        fontSize: '0.8rem',
        fontWeight: '600',
        color: 'var(--text-secondary)',
    },
    cardContainer: {
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))',
        gap: '1.25rem',
        width: '100%',
        maxWidth: '940px',
    },
    card: {
        padding: '1.45rem',
        display: 'flex',
        flexDirection: 'column',
        gap: '0.8rem',
        textAlign: 'left',
    },
    cardTopRow: {
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '0.75rem',
    },
    iconWrapper: {
        width: '48px',
        height: '48px',
        borderRadius: '14px',
        border: '1px solid',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
    },
    portalTag: {
        padding: '4px 10px',
        borderRadius: '9999px',
        fontSize: '0.7rem',
        fontWeight: '700',
        textTransform: 'uppercase',
        letterSpacing: '0.05em',
    },
    cardTitle: {
        fontSize: '1.25rem',
        fontWeight: '800',
        color: 'var(--text-primary)',
    },
    cardText: {
        color: 'var(--text-muted)',
        fontSize: '0.88rem',
        lineHeight: 1.55,
    },
    featureChecklist: {
        display: 'flex',
        flexWrap: 'wrap',
        gap: '0.4rem',
        marginTop: '0.1rem',
    },
    featureChip: {
        padding: '3px 9px',
        borderRadius: '9999px',
        fontSize: '0.74rem',
        fontWeight: '600',
        background: 'var(--surface-pill)',
        color: 'var(--text-secondary)',
        border: '1px solid var(--glass-border-subtle)',
    },
    buttonGroup: {
        display: 'flex',
        gap: '0.7rem',
        marginTop: 'auto',
        paddingTop: '0.45rem',
        flexWrap: 'wrap',
    },
    primaryAction: {
        flex: 1,
        minWidth: '130px',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '6px',
        textDecoration: 'none',
    },
    secondaryAction: {
        flex: 1,
        minWidth: '130px',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        textDecoration: 'none',
    },
    capabilitiesSection: {
        width: '100%',
        maxWidth: '940px',
    },
    capabilitiesGrid: {
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
        gap: '0.9rem',
    },
    capabilityCard: {
        padding: '1rem',
        borderRadius: '16px',
        display: 'flex',
        flexDirection: 'column',
        gap: '0.4rem',
    },
    capIcon: {
        width: '34px',
        height: '34px',
        borderRadius: '10px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: '0.1rem',
    },
    capTitle: {
        fontSize: '0.92rem',
        fontWeight: '700',
        color: 'var(--text-primary)',
    },
    capDesc: {
        fontSize: '0.79rem',
        color: 'var(--text-muted)',
        lineHeight: 1.45,
    },
    footerBar: {
        padding: '0.7rem 1.15rem',
        borderRadius: '14px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '0.6rem',
        fontSize: '0.78rem',
        color: 'var(--text-muted)',
    },
    footerItem: {
        display: 'inline-flex',
        alignItems: 'center',
        gap: '6px',
    },
};

export default WelcomePage;
