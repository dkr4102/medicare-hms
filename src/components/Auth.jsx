import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
    Hospital, User, ArrowLeft, Mail, Lock, Building, Phone,
    ShieldCheck, Eye, EyeOff, CheckCircle2, AlertCircle, KeyRound,
    MailCheck, RefreshCw, Loader2
} from 'lucide-react';
import { api } from '../services/api';
import {
    checkEmailRealness,
    registerPatientWithFirebase,
    registerStaffWithFirebase,
    resendVerificationForCurrentUser,
    sendFirebasePasswordReset,
    signOutFirebase,
} from '../services/firebaseAuthService';
import TempDemoLogin from './TempDemoLogin';
import ThemeToggle from './ThemeToggle';

// Shared Liquid Glass styles for Clinical Auth Portals (theme-aware via CSS variables)
const styles = {
    container: {
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '1rem',
        position: 'relative',
        zIndex: 1,
        gap: '0.85rem',
    },
    topUtilityBar: {
        width: '100%',
        maxWidth: '430px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '0.75rem',
    },
    card: {
        width: '100%',
        maxWidth: '430px',
        padding: '1.5rem',
        background: 'var(--glass-bg)',
        backdropFilter: 'var(--glass-blur)',
        WebkitBackdropFilter: 'var(--glass-blur)',
        borderRadius: '20px',
        border: '1px solid var(--glass-border-subtle)',
        boxShadow: 'var(--glass-highlight), var(--glass-shadow)',
        animation: 'fadeIn 0.4s ease-out',
    },
    header: {
        textAlign: 'center',
        marginBottom: '1.05rem',
    },
    securityBadge: {
        display: 'inline-flex',
        alignItems: 'center',
        gap: '5px',
        padding: '3px 10px',
        borderRadius: '9999px',
        fontSize: '0.72rem',
        fontWeight: '700',
        background: 'rgba(16, 185, 129, 0.10)',
        color: '#059669',
        border: '1px solid rgba(16, 185, 129, 0.24)',
        marginBottom: '0.55rem',
    },
    title: {
        fontSize: '1.45rem',
        fontWeight: '800',
        color: 'var(--text-primary)',
        marginBottom: '0.25rem',
    },
    subtitle: {
        color: 'var(--text-muted)',
        fontSize: '0.84rem',
    },
    form: {
        display: 'flex',
        flexDirection: 'column',
        gap: '0.72rem',
    },
    inputGroup: {
        position: 'relative',
    },
    icon: {
        position: 'absolute',
        left: '0.9rem',
        top: '50%',
        transform: 'translateY(-50%)',
        color: 'var(--text-muted)',
        pointerEvents: 'none',
    },
    input: {
        width: '100%',
        padding: '0.72rem 0.9rem 0.72rem 2.55rem',
        background: 'var(--input-bg)',
        border: '1px solid var(--input-border)',
        borderRadius: '11px',
        color: 'var(--text-primary)',
        fontSize: '0.89rem',
        outline: 'none',
        transition: 'border-color 0.2s, box-shadow 0.2s, background 0.2s',
    },
    eyeBtn: {
        position: 'absolute',
        right: '0.7rem',
        top: '50%',
        transform: 'translateY(-50%)',
        background: 'transparent',
        border: 'none',
        padding: '4px',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: 'var(--text-muted)',
        cursor: 'pointer',
    },
    helperRow: {
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '0.5rem',
        fontSize: '0.76rem',
        color: 'var(--text-muted)',
    },
    textActionBtn: {
        background: 'transparent',
        border: 'none',
        padding: 0,
        color: 'var(--color-primary)',
        fontSize: '0.78rem',
        fontWeight: '700',
        cursor: 'pointer',
    },
    button: {
        marginTop: '0.2rem',
        padding: '0.76rem',
        background: 'linear-gradient(135deg, #0284c7, #0d9488)',
        color: '#ffffff',
        border: 'none',
        borderRadius: '11px',
        fontSize: '0.92rem',
        fontWeight: '700',
        cursor: 'pointer',
        boxShadow: 'inset 0 1px 1px rgba(255, 255, 255, 0.3), 0 8px 18px -6px rgba(2, 132, 199, 0.4)',
        transition: 'transform 0.2s, opacity 0.2s',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '7px',
    },
    secondaryBtn: {
        padding: '0.68rem',
        background: 'var(--glass-bg-subtle)',
        border: '1px solid var(--glass-border-subtle)',
        borderRadius: '11px',
        color: 'var(--text-primary)',
        fontSize: '0.85rem',
        fontWeight: '600',
        cursor: 'pointer',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '7px',
    },
    panelBox: {
        marginTop: '0.15rem',
        padding: '0.95rem',
        borderRadius: '14px',
        background: 'var(--glass-bg-subtle)',
        border: '1px solid var(--glass-border-subtle)',
        display: 'flex',
        flexDirection: 'column',
        gap: '0.7rem',
    },
    alertBase: {
        display: 'flex',
        alignItems: 'flex-start',
        gap: '8px',
        padding: '0.62rem 0.78rem',
        borderRadius: '11px',
        fontSize: '0.8rem',
        fontWeight: '600',
        lineHeight: 1.38,
    },
    domainPill: {
        marginTop: '0.38rem',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '8px',
        padding: '0.45rem 0.7rem',
        borderRadius: '9px',
        fontSize: '0.75rem',
        fontWeight: '600',
        lineHeight: 1.35,
    },
    otpInput: {
        width: '100%',
        padding: '0.78rem',
        background: 'var(--input-bg)',
        border: '1px solid var(--input-border)',
        borderRadius: '11px',
        color: 'var(--text-primary)',
        fontSize: '1.25rem',
        fontWeight: '800',
        letterSpacing: '6px',
        textAlign: 'center',
        outline: 'none',
    },
    footer: {
        marginTop: '1rem',
        textAlign: 'center',
        color: 'var(--text-muted)',
        fontSize: '0.83rem',
    },
    link: {
        color: 'var(--color-primary)',
        textDecoration: 'none',
        fontWeight: '700',
        marginLeft: '0.35rem',
    },
    backLink: {
        display: 'inline-flex',
        alignItems: 'center',
        gap: '6px',
        padding: '6px 12px',
        borderRadius: '9999px',
        background: 'var(--glass-bg)',
        border: '1px solid var(--glass-border-subtle)',
        boxShadow: 'var(--glass-highlight)',
        color: 'var(--text-secondary)',
        textDecoration: 'none',
        fontSize: '0.8rem',
        fontWeight: '600',
        backdropFilter: 'blur(16px)',
    },
};

const ALERT_VARIANTS = {
    error: {
        background: 'rgba(239, 68, 68, 0.12)',
        border: '1px solid rgba(239, 68, 68, 0.28)',
        color: '#ef4444',
        Icon: AlertCircle,
    },
    success: {
        background: 'rgba(16, 185, 129, 0.12)',
        border: '1px solid rgba(16, 185, 129, 0.28)',
        color: '#059669',
        Icon: CheckCircle2,
    },
    warning: {
        background: 'rgba(245, 158, 11, 0.12)',
        border: '1px solid rgba(245, 158, 11, 0.30)',
        color: '#d97706',
        Icon: AlertCircle,
    },
};

const AuthAlert = ({ type = 'error', message }) => {
    if (!message) return null;
    const variant = ALERT_VARIANTS[type] || ALERT_VARIANTS.error;
    const Icon = variant.Icon;
    return (
        <div
            role={type === 'error' ? 'alert' : 'status'}
            style={{
                ...styles.alertBase,
                background: variant.background,
                border: variant.border,
                color: variant.color,
            }}
        >
            <Icon size={16} style={{ flexShrink: 0, marginTop: '1px' }} />
            <span>{message}</span>
        </div>
    );
};

const PasswordInput = ({ value, onChange, placeholder = 'Password', minLength, required = true }) => {
    const [visible, setVisible] = useState(false);
    return (
        <div style={styles.inputGroup}>
            <Lock size={18} style={styles.icon} />
            <input
                style={{ ...styles.input, paddingRight: '2.55rem' }}
                type={visible ? 'text' : 'password'}
                placeholder={placeholder}
                value={value}
                minLength={minLength}
                onChange={onChange}
                required={required}
            />
            <button
                type="button"
                onClick={() => setVisible((prev) => !prev)}
                style={styles.eyeBtn}
                aria-label={visible ? 'Hide password' : 'Show password'}
                title={visible ? 'Hide password' : 'Show password'}
            >
                {visible ? <EyeOff size={17} /> : <Eye size={17} />}
            </button>
        </div>
    );
};

const VerifiedEmailInput = ({ value, onChange, placeholder = 'Email Address', onApplySuggestion }) => {
    const [checking, setChecking] = useState(false);
    const [status, setStatus] = useState(null);

    useEffect(() => {
        const trimmed = String(value || '').trim();
        if (!trimmed || !trimmed.includes('@') || !trimmed.includes('.')) {
            setStatus(null);
            setChecking(false);
            return;
        }

        let cancelled = false;
        setChecking(true);
        const timer = setTimeout(async () => {
            try {
                const res = await checkEmailRealness(trimmed);
                if (!cancelled) setStatus(res);
            } catch {
                if (!cancelled) setStatus(null);
            } finally {
                if (!cancelled) setChecking(false);
            }
        }, 450);

        return () => {
            cancelled = true;
            clearTimeout(timer);
        };
    }, [value]);

    return (
        <div>
            <div style={styles.inputGroup}>
                <Mail size={18} style={styles.icon} />
                <input
                    style={styles.input}
                    type="email"
                    placeholder={placeholder}
                    value={value}
                    onChange={onChange}
                    required
                />
            </div>

            {checking && (
                <div style={{ ...styles.domainPill, background: 'rgba(2, 132, 199, 0.10)', color: '#0284c7' }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                        <Loader2 size={14} /> Verifying real mail server (DNS MX)...
                    </span>
                </div>
            )}

            {!checking && status && (
                <div
                    style={{
                        ...styles.domainPill,
                        background: status.valid ? 'rgba(16, 185, 129, 0.11)' : 'rgba(239, 68, 68, 0.11)',
                        color: status.valid ? '#059669' : '#ef4444',
                        border: `1px solid ${status.valid ? 'rgba(16, 185, 129, 0.25)' : 'rgba(239, 68, 68, 0.25)'}`,
                    }}
                >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                        {status.valid ? <CheckCircle2 size={14} /> : <AlertCircle size={14} />}
                        <span>{status.valid ? status.message : status.reason}</span>
                    </span>
                    {!status.valid && status.suggestion && onApplySuggestion && (
                        <button
                            type="button"
                            onClick={() => onApplySuggestion(status.suggestion)}
                            style={{
                                background: 'rgba(239, 68, 68, 0.16)',
                                border: 'none',
                                borderRadius: '6px',
                                padding: '2px 7px',
                                color: '#ef4444',
                                fontWeight: '700',
                                fontSize: '0.72rem',
                                cursor: 'pointer',
                                flexShrink: 0,
                            }}
                        >
                            Fix
                        </button>
                    )}
                </div>
            )}
        </div>
    );
};

const ForgotPasswordPanel = ({ initialEmail = '', buttonStyle, onClose }) => {
    const [resetEmail, setResetEmail] = useState(initialEmail);
    const [sending, setSending] = useState(false);
    const [resetError, setResetError] = useState('');
    const [resetSuccess, setResetSuccess] = useState('');

    const handleReset = async (e) => {
        e.preventDefault();
        setResetError('');
        setResetSuccess('');
        setSending(true);
        try {
            await sendFirebasePasswordReset(resetEmail);
            setResetSuccess(`Reset link sent to ${resetEmail.trim()}. Check your inbox or spam folder.`);
        } catch (err) {
            setResetError(err.message);
        } finally {
            setSending(false);
        }
    };

    return (
        <form style={styles.panelBox} onSubmit={handleReset}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem' }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '0.82rem', fontWeight: '700', color: 'var(--text-primary)' }}>
                    <KeyRound size={15} color="var(--color-primary)" /> Reset Password via Email
                </span>
                <button type="button" onClick={onClose} style={styles.textActionBtn}>
                    Back to Login
                </button>
            </div>
            <div style={styles.inputGroup}>
                <Mail size={17} style={styles.icon} />
                <input
                    style={styles.input}
                    type="email"
                    placeholder="Enter your registered email"
                    value={resetEmail}
                    onChange={(e) => setResetEmail(e.target.value)}
                    required
                />
            </div>
            <AuthAlert type="error" message={resetError} />
            <AuthAlert type="success" message={resetSuccess} />
            <button
                type="submit"
                disabled={sending}
                style={{ ...styles.button, ...(buttonStyle || {}), marginTop: 0, opacity: sending ? 0.7 : 1 }}
            >
                {sending ? 'Sending Reset Email...' : 'Send Password Reset Link'}
            </button>
        </form>
    );
};

const EmailVerificationPanel = ({ email, buttonStyle, onCheckVerified, onBack, loading }) => {
    const [resending, setResending] = useState(false);
    const [panelError, setPanelError] = useState('');
    const [panelInfo, setPanelInfo] = useState('');

    const handleResend = async () => {
        setPanelError('');
        setPanelInfo('');
        setResending(true);
        try {
            await resendVerificationForCurrentUser();
            setPanelInfo(`Verification email re-sent to ${email}. Check Inbox and Spam.`);
        } catch (err) {
            setPanelError(err.message);
        } finally {
            setResending(false);
        }
    };

    const handleVerifyCheck = async () => {
        setPanelError('');
        const res = await onCheckVerified();
        if (res && !res.success && !res.requiresTwoFactor && res.error) {
            setPanelError(res.error);
        }
    };

    return (
        <div style={styles.panelBox}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: '800', fontSize: '0.92rem', color: 'var(--text-primary)' }}>
                <MailCheck size={18} color="#d97706" /> Verify Your Real Email Address
            </div>
            <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-secondary)', lineHeight: 1.45 }}>
                We require verification for <strong>{email}</strong> to confirm this is a real, active inbox (fake or non-existent Google accounts cannot receive this link).
            </p>
            <AuthAlert type="warning" message="Open the Firebase verification link in your inbox, then click Continue below." />
            <AuthAlert type="error" message={panelError} />
            <AuthAlert type="success" message={panelInfo} />
            <button
                type="button"
                disabled={loading}
                onClick={handleVerifyCheck}
                style={{ ...styles.button, ...(buttonStyle || {}), marginTop: 0, opacity: loading ? 0.7 : 1 }}
            >
                <CheckCircle2 size={16} /> {loading ? 'Checking Verification...' : "I've Verified My Email — Continue"}
            </button>
            <button type="button" disabled={resending} onClick={handleResend} style={styles.secondaryBtn}>
                <RefreshCw size={15} /> {resending ? 'Sending Link...' : 'Resend Verification Email'}
            </button>
            <button type="button" onClick={onBack} style={{ ...styles.textActionBtn, textAlign: 'center', marginTop: '2px' }}>
                Use Different Account
            </button>
        </div>
    );
};

const TwoFactorChallengePanel = ({ challenge, buttonStyle, onVerifyCode, onBack, loading }) => {
    const [code, setCode] = useState('');
    const [error, setError] = useState('');

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        const res = await onVerifyCode(challenge.challengeToken, code);
        if (!res?.success) {
            setError(res?.error || 'Invalid 2FA code');
        }
    };

    return (
        <form style={styles.panelBox} onSubmit={handleSubmit}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem' }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '0.88rem', fontWeight: '800', color: 'var(--text-primary)' }}>
                    <ShieldCheck size={17} color="#059669" /> 2-Factor Authentication
                </span>
                <button type="button" onClick={onBack} style={styles.textActionBtn}>
                    Cancel
                </button>
            </div>
            <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-secondary)', lineHeight: 1.4 }}>
                Enter the 6-digit code from Google Authenticator or Authy for <strong>{challenge.email}</strong>.
            </p>
            <input
                style={styles.otpInput}
                type="text"
                inputMode="numeric"
                maxLength={6}
                placeholder="000000"
                autoFocus
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
                required
            />
            <AuthAlert type="error" message={error} />
            <button
                type="submit"
                disabled={loading}
                style={{ ...styles.button, ...(buttonStyle || {}), marginTop: 0, opacity: loading ? 0.7 : 1 }}
            >
                <KeyRound size={16} /> {loading ? 'Verifying 2FA...' : 'Verify & Open Dashboard'}
            </button>
        </form>
    );
};

const AuthTopBar = () => (
    <div style={styles.topUtilityBar}>
        <Link to="/" style={styles.backLink}>
            <ArrowLeft size={15} /> Back to Home
        </Link>
        <ThemeToggle />
    </div>
);

function usePortalLoginFlow(portal, onAuthenticated) {
    const {
        loginWithPortal,
        completeVerifiedEmailLogin,
        completeTwoFactorLogin,
        loading,
    } = useAuth();

    const [error, setError] = useState('');
    const [pendingVerificationEmail, setPendingVerificationEmail] = useState('');
    const [twoFactorChallenge, setTwoFactorChallenge] = useState(null);

    const handleAuthResult = (res) => {
        if (res?.success) {
            setPendingVerificationEmail('');
            setTwoFactorChallenge(null);
            onAuthenticated(res.user, setError);
            return res;
        }
        if (res?.requiresEmailVerification) {
            setPendingVerificationEmail(res.email || '');
            setTwoFactorChallenge(null);
            return res;
        }
        if (res?.requiresTwoFactor) {
            setPendingVerificationEmail('');
            setTwoFactorChallenge(res);
            return res;
        }
        setError(res?.error || 'Login failed');
        return res;
    };

    const submitPasswordLogin = async (email, password) => {
        setError('');
        const res = await loginWithPortal(email, password, portal);
        return handleAuthResult(res);
    };

    const retryAfterVerification = async () => {
        setError('');
        const res = await completeVerifiedEmailLogin(portal);
        return handleAuthResult(res);
    };

    const submitTwoFactorCode = async (challengeToken, code) => {
        setError('');
        const res = await completeTwoFactorLogin(challengeToken, code, portal);
        return handleAuthResult(res);
    };

    const resetChallengeState = () => {
        signOutFirebase();
        setPendingVerificationEmail('');
        setTwoFactorChallenge(null);
        setError('');
    };

    return {
        loading,
        error,
        pendingVerificationEmail,
        twoFactorChallenge,
        submitPasswordLogin,
        retryAfterVerification,
        submitTwoFactorCode,
        resetChallengeState,
        setError,
    };
}

const STAFF_ROUTES = {
    doctor: '/doctor-dashboard',
    reception: '/reception-dashboard',
    pharmacy: '/pharmacy-dashboard',
    lab: '/lab-dashboard',
    hospital_admin: '/hospital-admin-dashboard',
    admin: '/hospital-admin-dashboard',
};

// --- COMPONENTS ---

export const HospitalLogin = () => {
    const location = useLocation();
    const navigate = useNavigate();

    const [formData, setFormData] = useState({
        email: location.state?.registeredEmail || '',
        password: '',
    });
    const [notice] = useState(location.state?.notice || '');
    const [showReset, setShowReset] = useState(false);

    const flow = usePortalLoginFlow('hospital', (loggedInUser, setFlowError) => {
        const role = String(loggedInUser?.role || '').toLowerCase();
        const targetRoute = STAFF_ROUTES[role];
        if (targetRoute) {
            navigate(targetRoute);
        } else {
            setFlowError(`Signed in as ${loggedInUser.role}, but no dashboard route is configured.`);
        }
    });

    const handleSubmit = async (e) => {
        e.preventDefault();
        await flow.submitPasswordLogin(formData.email, formData.password);
    };

    return (
        <div style={styles.container}>
            <div className="ecg-line" />
            <div className="ecg-blip" />
            <AuthTopBar />

            <div style={styles.card}>
                <div style={styles.header}>
                    <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '0.6rem' }}>
                        <div style={{ background: 'rgba(2, 132, 199, 0.14)', border: '1px solid rgba(2, 132, 199, 0.25)', padding: '0.7rem', borderRadius: '14px' }}>
                            <Hospital size={24} color="var(--color-primary)" />
                        </div>
                    </div>
                    <div style={styles.securityBadge}>
                        <ShieldCheck size={14} /> Firebase Email + 2FA • Staff Portal
                    </div>
                    <h2 style={styles.title}>Hospital Portal</h2>
                    <p style={styles.subtitle}>Secure Access for Medical & Front-Desk Staff</p>
                </div>

                {flow.twoFactorChallenge ? (
                    <TwoFactorChallengePanel
                        challenge={flow.twoFactorChallenge}
                        loading={flow.loading}
                        onVerifyCode={flow.submitTwoFactorCode}
                        onBack={flow.resetChallengeState}
                    />
                ) : flow.pendingVerificationEmail ? (
                    <EmailVerificationPanel
                        email={flow.pendingVerificationEmail}
                        loading={flow.loading}
                        onCheckVerified={flow.retryAfterVerification}
                        onBack={flow.resetChallengeState}
                    />
                ) : showReset ? (
                    <ForgotPasswordPanel
                        initialEmail={formData.email}
                        onClose={() => setShowReset(false)}
                    />
                ) : (
                    <form style={styles.form} onSubmit={handleSubmit}>
                        <AuthAlert type="success" message={notice} />
                        <div style={styles.inputGroup}>
                            <Mail size={18} style={styles.icon} />
                            <input
                                style={styles.input}
                                type="email"
                                placeholder="Hospital Email ID"
                                value={formData.email}
                                required
                                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                            />
                        </div>
                        <PasswordInput
                            value={formData.password}
                            onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                        />
                        <div style={styles.helperRow}>
                            <span>Firebase Verified &amp; 2FA Ready</span>
                            <button type="button" onClick={() => setShowReset(true)} style={styles.textActionBtn}>
                                Forgot password?
                            </button>
                        </div>
                        <AuthAlert type="error" message={flow.error} />
                        <button type="submit" disabled={flow.loading} style={{ ...styles.button, opacity: flow.loading ? 0.7 : 1 }}>
                            {flow.loading ? 'Signing in...' : 'Login to Dashboard'}
                        </button>
                    </form>
                )}

                <TempDemoLogin highlightRole="doctor" />

                <div style={styles.footer}>
                    New Hospital Staff? <Link to="/hospital-register" style={styles.link}>Register Here</Link>
                </div>
            </div>
        </div>
    );
};

export const HospitalRegister = () => {
    const [step, setStep] = useState(1);
    const [hospitalContext, setHospitalContext] = useState(null);
    const [verificationError, setVerificationError] = useState('');
    const [registerError, setRegisterError] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [accessCode, setAccessCode] = useState('');

    const [formData, setFormData] = useState({ name: '', email: '', role: '', password: '' });
    const navigate = useNavigate();

    const handleVerify = async (e) => {
        e.preventDefault();
        setVerificationError('');
        try {
            const data = await api.verifyHospitalAccess(accessCode);
            if (data.success) {
                setHospitalContext(data.hospital);
                setStep(2);
                const availableRoles = Object.keys(data.hospital.roles).filter((r) => data.hospital.roles[r]);
                if (availableRoles.length > 0) {
                    setFormData((prev) => ({ ...prev, role: availableRoles[0] }));
                }
            } else {
                setVerificationError(data.error || 'Invalid Code');
            }
        } catch {
            setVerificationError('Invalid Access Code. Please check and try again.');
        }
    };

    const handleRegister = async (e) => {
        e.preventDefault();
        setRegisterError('');
        setSubmitting(true);
        try {
            const res = await registerStaffWithFirebase({
                hospitalId: hospitalContext.id,
                ...formData,
            });
            navigate('/hospital-login', {
                state: {
                    registeredEmail: formData.email.trim(),
                    notice: res.verificationSent
                        ? `Verification link sent to ${formData.email.trim()}. Open it in your real inbox before signing in.`
                        : 'Account registered in Firebase Auth. Verify your email before signing in.',
                },
            });
        } catch (err) {
            setRegisterError(err.message || 'Registration failed');
        } finally {
            setSubmitting(false);
        }
    };

    const applySuggestedDomain = (suggestedDomain) => {
        const localPart = (formData.email || '').split('@')[0];
        if (localPart) {
            setFormData((prev) => ({ ...prev, email: `${localPart}@${suggestedDomain}` }));
        }
    };

    return (
        <div style={styles.container}>
            <div className="ecg-line" />
            <div className="ecg-blip" />
            <AuthTopBar />

            <div style={styles.card}>
                {step === 1 ? (
                    <>
                        <div style={styles.header}>
                            <div style={styles.securityBadge}>
                                <ShieldCheck size={14} /> Facility Verification
                            </div>
                            <h2 style={styles.title}>Staff Verification</h2>
                            <p style={styles.subtitle}>Enter the 8-digit access code provided by your hospital administrator.</p>
                        </div>

                        <form style={styles.form} onSubmit={handleVerify}>
                            <div style={styles.inputGroup}>
                                <Lock size={18} style={styles.icon} />
                                <input
                                    style={{ ...styles.input, textAlign: 'center', letterSpacing: '4px', fontWeight: '700', fontSize: '1.15rem' }}
                                    type="text"
                                    placeholder="Access Code"
                                    maxLength={8}
                                    value={accessCode}
                                    onChange={(e) => setAccessCode(e.target.value)}
                                    required
                                />
                            </div>
                            <AuthAlert type="error" message={verificationError} />
                            <button type="submit" style={styles.button}>Verify Access Code</button>
                        </form>
                    </>
                ) : (
                    <>
                        <div style={styles.header}>
                            <div style={styles.securityBadge}>
                                <ShieldCheck size={14} /> Verified Email + Firebase Enrollment
                            </div>
                            <h2 style={styles.title}>Join Hospital</h2>
                            <p style={styles.subtitle}><Building size={14} style={{ display: 'inline', marginRight: '4px' }} /> {hospitalContext.name}</p>
                        </div>

                        <form style={styles.form} onSubmit={handleRegister}>
                            <div style={styles.inputGroup}>
                                <User size={18} style={styles.icon} />
                                <input
                                    style={styles.input}
                                    type="text"
                                    placeholder="Full Name"
                                    value={formData.name}
                                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                    required
                                />
                            </div>

                            <VerifiedEmailInput
                                placeholder="Official or Google Email"
                                value={formData.email}
                                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                onApplySuggestion={applySuggestedDomain}
                            />

                            <div style={{ background: 'var(--input-bg)', padding: '0.9rem', borderRadius: '14px', border: '1px solid var(--input-border)' }}>
                                <label style={{ display: 'block', color: 'var(--text-muted)', fontSize: '0.78rem', fontWeight: '700', marginBottom: '0.65rem' }}>SELECT CLINICAL ROLE</label>
                                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                                    {Object.keys(hospitalContext.roles).filter((r) => hospitalContext.roles[r]).map((role) => (
                                        <label key={role} style={{
                                            display: 'flex', alignItems: 'center', gap: '6px',
                                            padding: '6px 14px',
                                            background: formData.role === role ? 'var(--color-primary)' : 'var(--glass-bg-subtle)',
                                            border: '1px solid var(--glass-border-subtle)',
                                            borderRadius: '9999px', fontSize: '0.85rem', fontWeight: '600', cursor: 'pointer', transition: 'all 0.2s',
                                            color: formData.role === role ? '#ffffff' : 'var(--text-secondary)',
                                            textTransform: 'capitalize',
                                        }}>
                                            <input
                                                type="radio"
                                                name="role"
                                                value={role}
                                                checked={formData.role === role}
                                                onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                                                style={{ display: 'none' }}
                                            />
                                            {role}
                                        </label>
                                    ))}
                                </div>
                            </div>

                            <PasswordInput
                                placeholder="Create Password (min 6 chars)"
                                minLength={6}
                                value={formData.password}
                                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                            />
                            <AuthAlert type="error" message={registerError} />
                            <button type="submit" disabled={submitting} style={{ ...styles.button, opacity: submitting ? 0.7 : 1 }}>
                                {submitting ? 'Creating & Verifying...' : 'Complete Registration'}
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    setRegisterError('');
                                    setStep(1);
                                }}
                                className="btn-outline"
                                style={{ marginTop: '0.2rem' }}
                            >
                                Back
                            </button>
                        </form>
                    </>
                )}

                <div style={styles.footer}>
                    Already registered? <Link to="/hospital-login" style={styles.link}>Login Here</Link>
                </div>
            </div>
        </div>
    );
};

export const PatientLogin = () => {
    const location = useLocation();
    const navigate = useNavigate();

    const [email, setEmail] = useState(location.state?.registeredEmail || '');
    const [password, setPassword] = useState('');
    const [notice] = useState(location.state?.notice || '');
    const [showReset, setShowReset] = useState(false);

    const flow = usePortalLoginFlow('patient', () => {
        navigate('/patient-dashboard');
    });

    const handleLogin = async (e) => {
        e.preventDefault();
        await flow.submitPasswordLogin(email, password);
    };

    const portalBtnStyle = { background: 'linear-gradient(135deg, #0d9488, #0284c7)' };

    return (
        <div style={styles.container}>
            <div className="ecg-line" />
            <div className="ecg-blip" />
            <AuthTopBar />

            <div style={styles.card}>
                <div style={styles.header}>
                    <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '0.6rem' }}>
                        <div style={{ background: 'rgba(13, 148, 136, 0.14)', border: '1px solid rgba(13, 148, 136, 0.25)', padding: '0.7rem', borderRadius: '14px' }}>
                            <User size={24} color="var(--color-accent)" />
                        </div>
                    </div>
                    <div style={styles.securityBadge}>
                        <ShieldCheck size={14} /> Firebase Email + 2FA • Patient Portal
                    </div>
                    <h2 style={styles.title}>Patient Login</h2>
                    <p style={styles.subtitle}>Access your personal health records & visits</p>
                </div>

                {flow.twoFactorChallenge ? (
                    <TwoFactorChallengePanel
                        challenge={flow.twoFactorChallenge}
                        buttonStyle={portalBtnStyle}
                        loading={flow.loading}
                        onVerifyCode={flow.submitTwoFactorCode}
                        onBack={flow.resetChallengeState}
                    />
                ) : flow.pendingVerificationEmail ? (
                    <EmailVerificationPanel
                        email={flow.pendingVerificationEmail}
                        buttonStyle={portalBtnStyle}
                        loading={flow.loading}
                        onCheckVerified={flow.retryAfterVerification}
                        onBack={flow.resetChallengeState}
                    />
                ) : showReset ? (
                    <ForgotPasswordPanel
                        initialEmail={email}
                        buttonStyle={portalBtnStyle}
                        onClose={() => setShowReset(false)}
                    />
                ) : (
                    <form style={styles.form} onSubmit={handleLogin}>
                        <AuthAlert type="success" message={notice} />
                        <div style={styles.inputGroup}>
                            <Mail size={18} style={styles.icon} />
                            <input
                                style={styles.input}
                                type="email"
                                placeholder="Email Address"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                required
                            />
                        </div>
                        <PasswordInput
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                        />
                        <div style={styles.helperRow}>
                            <span>Verified Inbox &amp; 2FA Protected</span>
                            <button
                                type="button"
                                onClick={() => setShowReset(true)}
                                style={{ ...styles.textActionBtn, color: 'var(--color-accent)' }}
                            >
                                Forgot password?
                            </button>
                        </div>

                        <AuthAlert type="error" message={flow.error} />

                        <button
                            type="submit"
                            style={{ ...styles.button, ...portalBtnStyle, opacity: flow.loading ? 0.7 : 1 }}
                            disabled={flow.loading}
                        >
                            {flow.loading ? 'Signing in...' : 'Secure Login'}
                        </button>
                    </form>
                )}

                <TempDemoLogin highlightRole="patient" />

                <div style={styles.footer}>
                    New Patient? <Link to="/patient-register" style={{ ...styles.link, color: 'var(--color-accent)' }}>Create Account</Link>
                </div>
            </div>
        </div>
    );
};

export const PatientRegister = () => {
    const navigate = useNavigate();
    const [formData, setFormData] = useState({ name: '', email: '', phone: '', password: '' });
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const handleRegister = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        try {
            const res = await registerPatientWithFirebase(formData);
            navigate('/patient-login', {
                state: {
                    registeredEmail: formData.email.trim(),
                    notice: res.verificationSent
                        ? `Verification link sent to ${formData.email.trim()}. Open it in your real inbox to verify before signing in.`
                        : 'Account created in Firebase Auth. Please verify your email before signing in.',
                },
            });
        } catch (err) {
            setError(err.message || 'Failed to create account');
        } finally {
            setLoading(false);
        }
    };

    const applySuggestedDomain = (suggestedDomain) => {
        const localPart = (formData.email || '').split('@')[0];
        if (localPart) {
            setFormData((prev) => ({ ...prev, email: `${localPart}@${suggestedDomain}` }));
        }
    };

    return (
        <div style={styles.container}>
            <div className="ecg-line" />
            <div className="ecg-blip" />
            <AuthTopBar />

            <div style={styles.card}>
                <div style={styles.header}>
                    <div style={styles.securityBadge}>
                        <ShieldCheck size={14} /> Real Email Verification + 2FA Ready
                    </div>
                    <h2 style={styles.title}>Patient Registration</h2>
                    <p style={styles.subtitle}>Create your unified hospital care profile</p>
                </div>

                <form style={styles.form} onSubmit={handleRegister}>
                    <div style={styles.inputGroup}>
                        <User size={18} style={styles.icon} />
                        <input
                            style={styles.input}
                            type="text"
                            placeholder="Full Name"
                            required
                            value={formData.name}
                            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        />
                    </div>

                    <VerifiedEmailInput
                        placeholder="Real Gmail / Email Address"
                        value={formData.email}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        onApplySuggestion={applySuggestedDomain}
                    />

                    <div style={styles.inputGroup}>
                        <Phone size={18} style={styles.icon} />
                        <input
                            style={styles.input}
                            type="tel"
                            placeholder="Mobile Number"
                            required
                            value={formData.phone}
                            onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                        />
                    </div>
                    <PasswordInput
                        placeholder="Create Password (min 6 chars)"
                        minLength={6}
                        value={formData.password}
                        onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    />

                    <AuthAlert type="error" message={error} />

                    <button
                        type="submit"
                        style={{ ...styles.button, background: 'linear-gradient(135deg, #0d9488, #0284c7)', opacity: loading ? 0.7 : 1 }}
                        disabled={loading}
                    >
                        {loading ? 'Verifying & Creating...' : 'Create Patient Account'}
                    </button>
                </form>

                <div style={styles.footer}>
                    Already have an account? <Link to="/patient-login" style={{ ...styles.link, color: 'var(--color-accent)' }}>Login Here</Link>
                </div>
            </div>
        </div>
    );
};

export const AdminLogin = () => {
    const [credentials, setCredentials] = useState({ email: 'admin@hms.com', key: 'Admin@123' });
    const [showReset, setShowReset] = useState(false);
    const navigate = useNavigate();

    const flow = usePortalLoginFlow('admin', (loggedInUser, setFlowError) => {
        if (String(loggedInUser?.role || '').toLowerCase() === 'admin') {
            navigate('/admin-dashboard');
        } else {
            setFlowError('Access Denied: You are not an Admin');
        }
    });

    const handleLogin = async (e) => {
        e.preventDefault();
        await flow.submitPasswordLogin(credentials.email, credentials.key);
    };

    const adminBtnStyle = { background: 'linear-gradient(135deg, #ef4444, #dc2626)' };

    return (
        <div style={styles.container}>
            <div className="ecg-line" />
            <div className="ecg-blip" />
            <AuthTopBar />

            <div style={styles.card}>
                <div style={styles.header}>
                    <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '0.6rem' }}>
                        <div style={{ background: 'rgba(239, 68, 68, 0.14)', border: '1px solid rgba(239, 68, 68, 0.25)', padding: '0.7rem', borderRadius: '14px' }}>
                            <Lock size={24} color="#ef4444" />
                        </div>
                    </div>
                    <div style={{ ...styles.securityBadge, background: 'rgba(239, 68, 68, 0.10)', color: '#ef4444', borderColor: 'rgba(239, 68, 68, 0.24)' }}>
                        <ShieldCheck size={14} /> Firebase Email + 2FA • Restricted Admin
                    </div>
                    <h2 style={styles.title}>Admin Access</h2>
                    <p style={styles.subtitle}>Developer & System Administrator</p>
                </div>

                {flow.twoFactorChallenge ? (
                    <TwoFactorChallengePanel
                        challenge={flow.twoFactorChallenge}
                        buttonStyle={adminBtnStyle}
                        loading={flow.loading}
                        onVerifyCode={flow.submitTwoFactorCode}
                        onBack={flow.resetChallengeState}
                    />
                ) : flow.pendingVerificationEmail ? (
                    <EmailVerificationPanel
                        email={flow.pendingVerificationEmail}
                        buttonStyle={adminBtnStyle}
                        loading={flow.loading}
                        onCheckVerified={flow.retryAfterVerification}
                        onBack={flow.resetChallengeState}
                    />
                ) : showReset ? (
                    <ForgotPasswordPanel
                        initialEmail={credentials.email}
                        buttonStyle={adminBtnStyle}
                        onClose={() => setShowReset(false)}
                    />
                ) : (
                    <form style={styles.form} onSubmit={handleLogin}>
                        <div style={styles.inputGroup}>
                            <Mail size={18} style={styles.icon} />
                            <input
                                style={styles.input}
                                type="email"
                                placeholder="Admin Email"
                                value={credentials.email}
                                onChange={(e) => setCredentials({ ...credentials, email: e.target.value })}
                                required
                            />
                        </div>
                        <PasswordInput
                            placeholder="Secure Key"
                            value={credentials.key}
                            onChange={(e) => setCredentials({ ...credentials, key: e.target.value })}
                        />
                        <div style={styles.helperRow}>
                            <span>Demo: admin@hms.com / Admin@123</span>
                            <button
                                type="button"
                                onClick={() => setShowReset(true)}
                                style={{ ...styles.textActionBtn, color: '#ef4444' }}
                            >
                                Forgot password?
                            </button>
                        </div>
                        <AuthAlert type="error" message={flow.error} />
                        <button
                            type="submit"
                            style={{ ...styles.button, ...adminBtnStyle, opacity: flow.loading ? 0.7 : 1 }}
                            disabled={flow.loading}
                            id="access-system-btn"
                        >
                            {flow.loading ? 'Accessing...' : 'Access System'}
                        </button>
                    </form>
                )}

                <TempDemoLogin highlightRole="admin" />
            </div>
        </div>
    );
};
