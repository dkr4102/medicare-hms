import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { ShieldCheck, Smartphone, CheckCircle2, AlertCircle, KeyRound, ShieldOff } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';

const cardStyles = {
    wrapper: {
        padding: '1.15rem',
        background: 'var(--glass-bg-subtle)',
        border: '1px solid var(--glass-border-subtle)',
        borderRadius: '14px',
        display: 'flex',
        flexDirection: 'column',
        gap: '0.85rem',
    },
    headerRow: {
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '0.75rem',
        flexWrap: 'wrap',
    },
    titleWrap: {
        display: 'flex',
        alignItems: 'center',
        gap: '0.65rem',
    },
    iconBox: {
        width: '36px',
        height: '36px',
        borderRadius: '10px',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
    },
    badge: {
        padding: '4px 10px',
        borderRadius: '9999px',
        fontSize: '0.74rem',
        fontWeight: '700',
    },
    qrLayout: {
        display: 'flex',
        gap: '1rem',
        alignItems: 'center',
        flexWrap: 'wrap',
        padding: '0.85rem',
        borderRadius: '12px',
        background: 'var(--glass-bg)',
        border: '1px solid var(--glass-border-subtle)',
    },
    qrImage: {
        width: '148px',
        height: '148px',
        borderRadius: '10px',
        background: '#ffffff',
        padding: '6px',
        border: '1px solid var(--glass-border-subtle)',
    },
    secretBox: {
        fontFamily: 'monospace',
        fontSize: '0.8rem',
        letterSpacing: '1px',
        padding: '0.45rem 0.65rem',
        borderRadius: '8px',
        background: 'var(--input-bg)',
        border: '1px solid var(--input-border)',
        color: 'var(--text-primary)',
        wordBreak: 'break-all',
    },
    otpInput: {
        width: '160px',
        padding: '0.58rem 0.75rem',
        borderRadius: '10px',
        border: '1px solid var(--input-border)',
        background: 'var(--input-bg)',
        color: 'var(--text-primary)',
        fontSize: '1rem',
        fontWeight: '700',
        letterSpacing: '4px',
        textAlign: 'center',
        outline: 'none',
    },
    primaryBtn: {
        padding: '0.58rem 1rem',
        borderRadius: '10px',
        border: 'none',
        background: 'linear-gradient(135deg, #0284c7, #0d9488)',
        color: '#ffffff',
        fontWeight: '700',
        fontSize: '0.84rem',
        cursor: 'pointer',
        display: 'inline-flex',
        alignItems: 'center',
        gap: '6px',
    },
    dangerBtn: {
        padding: '0.58rem 1rem',
        borderRadius: '10px',
        border: '1px solid rgba(239, 68, 68, 0.35)',
        background: 'rgba(239, 68, 68, 0.12)',
        color: '#ef4444',
        fontWeight: '700',
        fontSize: '0.84rem',
        cursor: 'pointer',
        display: 'inline-flex',
        alignItems: 'center',
        gap: '6px',
    },
    statusBanner: {
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
        padding: '0.55rem 0.75rem',
        borderRadius: '10px',
        fontSize: '0.82rem',
        fontWeight: '600',
    },
};

const TwoFactorSettingsCard = () => {
    const { user, setUser } = useAuth();
    const [enabled, setEnabled] = useState(Boolean(user?.twoFactorEnabled));
    const [loadingStatus, setLoadingStatus] = useState(false);
    const [setupData, setSetupData] = useState(null);
    const [qrDataUrl, setQrDataUrl] = useState('');
    const [code, setCode] = useState('');
    const [disablingMode, setDisablingMode] = useState(false);
    const [busy, setBusy] = useState(false);
    const [feedback, setFeedback] = useState({ type: '', text: '' });

    useEffect(() => {
        if (!user?.id || user?.isDemo) return;
        let mounted = true;
        setLoadingStatus(true);
        api.getTwoFactorStatus({ userId: user.id, role: user.role })
            .then((res) => {
                if (mounted && res && typeof res.enabled === 'boolean') {
                    setEnabled(res.enabled);
                }
            })
            .catch(() => {})
            .finally(() => {
                if (mounted) setLoadingStatus(false);
            });
        return () => {
            mounted = false;
        };
    }, [user?.id, user?.role, user?.isDemo]);

    const syncUserTwoFactorFlag = (isTwoFactorActive) => {
        if (!user) return;
        const updatedUser = { ...user, twoFactorEnabled: isTwoFactorActive };
        setUser(updatedUser);
        localStorage.setItem('user', JSON.stringify(updatedUser));
        if (localStorage.getItem('patientUser')) {
            localStorage.setItem('patientUser', JSON.stringify(updatedUser));
        }
    };

    const handleStartSetup = async () => {
        setFeedback({ type: '', text: '' });
        setBusy(true);
        try {
            const res = await api.setupTwoFactor({ userId: user.id, role: user.role });
            const qrUrl = await QRCode.toDataURL(res.otpauthUri, { width: 180, margin: 1 });
            setQrDataUrl(qrUrl);
            setSetupData(res);
            setCode('');
        } catch (err) {
            setFeedback({ type: 'error', text: err.message || 'Unable to start 2FA setup' });
        } finally {
            setBusy(false);
        }
    };

    const handleActivate = async (e) => {
        e.preventDefault();
        setFeedback({ type: '', text: '' });
        setBusy(true);
        try {
            await api.enableTwoFactor({ userId: user.id, role: user.role, code });
            setEnabled(true);
            setSetupData(null);
            setQrDataUrl('');
            setCode('');
            syncUserTwoFactorFlag(true);
            setFeedback({ type: 'success', text: 'Two-Factor Authentication is now active on your account.' });
        } catch (err) {
            setFeedback({ type: 'error', text: err.message || 'Invalid 6-digit code' });
        } finally {
            setBusy(false);
        }
    };

    const handleDisable = async (e) => {
        e.preventDefault();
        setFeedback({ type: '', text: '' });
        setBusy(true);
        try {
            await api.disableTwoFactor({ userId: user.id, role: user.role, code });
            setEnabled(false);
            setDisablingMode(false);
            setCode('');
            syncUserTwoFactorFlag(false);
            setFeedback({ type: 'success', text: 'Two-Factor Authentication has been disabled.' });
        } catch (err) {
            setFeedback({ type: 'error', text: err.message || 'Invalid verification code' });
        } finally {
            setBusy(false);
        }
    };

    if (!user) return null;

    return (
        <div style={cardStyles.wrapper} data-testid="two-factor-settings-card">
            <div style={cardStyles.headerRow}>
                <div style={cardStyles.titleWrap}>
                    <span
                        style={{
                            ...cardStyles.iconBox,
                            background: enabled ? 'rgba(16, 185, 129, 0.14)' : 'rgba(2, 132, 199, 0.14)',
                            color: enabled ? '#059669' : '#0284c7',
                        }}
                    >
                        <ShieldCheck size={19} />
                    </span>
                    <div>
                        <div style={{ fontWeight: '700', fontSize: '0.94rem', color: 'var(--text-primary)' }}>
                            Two-Factor Authentication (2FA)
                        </div>
                        <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                            Protect sign-ins with a 6-digit code from Google Authenticator or Authy
                        </div>
                    </div>
                </div>

                <span
                    style={{
                        ...cardStyles.badge,
                        background: enabled ? 'rgba(16, 185, 129, 0.14)' : 'rgba(148, 163, 184, 0.15)',
                        color: enabled ? '#059669' : 'var(--text-muted)',
                    }}
                >
                    {loadingStatus ? 'Checking...' : enabled ? '2FA Enabled' : 'Not Enabled'}
                </span>
            </div>

            {feedback.text && (
                <div
                    style={{
                        ...cardStyles.statusBanner,
                        background: feedback.type === 'error' ? 'rgba(239, 68, 68, 0.12)' : 'rgba(16, 185, 129, 0.12)',
                        color: feedback.type === 'error' ? '#ef4444' : '#059669',
                    }}
                >
                    {feedback.type === 'error' ? <AlertCircle size={16} /> : <CheckCircle2 size={16} />}
                    <span>{feedback.text}</span>
                </div>
            )}

            {user.isDemo ? (
                <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                    Temporary Demo accounts skip password &amp; 2FA checks. Sign in with your registered email account to enroll 2FA.
                </p>
            ) : !enabled && !setupData ? (
                <div>
                    <button type="button" onClick={handleStartSetup} disabled={busy} style={cardStyles.primaryBtn}>
                        <Smartphone size={15} /> {busy ? 'Preparing QR...' : 'Enable 2-Factor Authentication'}
                    </button>
                </div>
            ) : setupData ? (
                <div style={cardStyles.qrLayout}>
                    {qrDataUrl && <img src={qrDataUrl} alt="2FA Authenticator QR Code" style={cardStyles.qrImage} />}
                    <div style={{ flex: 1, minWidth: '210px', display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
                        <div style={{ fontSize: '0.82rem', fontWeight: '700', color: 'var(--text-primary)' }}>
                            1. Scan this QR code in Google Authenticator / Authy
                        </div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                            Or enter this secret key manually:
                        </div>
                        <div style={cardStyles.secretBox}>{setupData.secret}</div>
                        <div style={{ fontSize: '0.82rem', fontWeight: '700', color: 'var(--text-primary)', marginTop: '0.25rem' }}>
                            2. Enter the 6-digit code shown in your app
                        </div>
                        <form onSubmit={handleActivate} style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap', alignItems: 'center' }}>
                            <input
                                style={cardStyles.otpInput}
                                type="text"
                                inputMode="numeric"
                                maxLength={6}
                                placeholder="000000"
                                value={code}
                                onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
                                required
                            />
                            <button type="submit" disabled={busy} style={cardStyles.primaryBtn}>
                                <KeyRound size={15} /> {busy ? 'Verifying...' : 'Verify & Activate'}
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    setSetupData(null);
                                    setQrDataUrl('');
                                    setCode('');
                                }}
                                style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: '0.8rem', fontWeight: '600' }}
                            >
                                Cancel
                            </button>
                        </form>
                    </div>
                </div>
            ) : enablingOrDisableSection(enabled, disablingMode, setDisablingMode, handleDisable, code, setCode, busy)}
        </div>
    );
};

function enablingOrDisableSection(enabled, disablingMode, setDisablingMode, handleDisable, code, setCode, busy) {
    if (!enabled) return null;
    if (!disablingMode) {
        return (
            <div>
                <button type="button" onClick={() => setDisablingMode(true)} style={cardStyles.dangerBtn}>
                    <ShieldOff size={15} /> Disable 2FA
                </button>
            </div>
        );
    }
    return (
        <form onSubmit={handleDisable} style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap', alignItems: 'center' }}>
            <input
                style={cardStyles.otpInput}
                type="text"
                inputMode="numeric"
                maxLength={6}
                placeholder="6-digit code"
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
                required
            />
            <button type="submit" disabled={busy} style={cardStyles.dangerBtn}>
                {busy ? 'Disabling...' : 'Confirm Disable 2FA'}
            </button>
            <button
                type="button"
                onClick={() => {
                    setDisablingMode(false);
                    setCode('');
                }}
                style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: '0.8rem', fontWeight: '600' }}
            >
                Cancel
            </button>
        </form>
    );
}

export default TwoFactorSettingsCard;
