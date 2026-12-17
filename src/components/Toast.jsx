import React, { useEffect } from 'react';
import { CheckCircle, XCircle, Info, AlertTriangle, X } from 'lucide-react';

const Toast = ({ message, type = 'success', onClose, duration = 3000 }) => {
    useEffect(() => {
        if (duration) {
            const timer = setTimeout(() => {
                onClose();
            }, duration);
            return () => clearTimeout(timer);
        }
    }, [duration, onClose]);

    const getIcon = () => {
        switch (type) {
            case 'success': return <CheckCircle size={20} color="#10b981" />;
            case 'error': return <XCircle size={20} color="#ef4444" />;
            case 'warning': return <AlertTriangle size={20} color="#f59e0b" />;
            default: return <Info size={20} color="#3b82f6" />;
        }
    };

    const getColors = () => {
        switch (type) {
            case 'success': return { bg: 'rgba(16, 185, 129, 0.1)', border: 'rgba(16, 185, 129, 0.2)', text: '#10b981' };
            case 'error': return { bg: 'rgba(239, 68, 68, 0.1)', border: 'rgba(239, 68, 68, 0.2)', text: '#ef4444' };
            case 'warning': return { bg: 'rgba(245, 158, 11, 0.1)', border: 'rgba(245, 158, 11, 0.2)', text: '#f59e0b' };
            default: return { bg: 'rgba(59, 130, 246, 0.1)', border: 'rgba(59, 130, 246, 0.2)', text: '#3b82f6' };
        }
    };

    const colors = getColors();

    const styles = {
        toast: {
            position: 'fixed',
            bottom: '24px',
            right: '24px',
            zIndex: 9999,
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            padding: '12px 16px',
            borderRadius: '16px',
            background: 'var(--glass-modal)',
            backdropFilter: 'var(--glass-blur)',
            WebkitBackdropFilter: 'var(--glass-blur)',
            border: `1px solid ${colors.border}`,
            boxShadow: 'var(--glass-highlight), var(--glass-shadow)',
            minWidth: '300px',
            animation: 'toast-in 0.3s ease-out forwards',
        },
        iconBox: {
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: '36px',
            height: '36px',
            borderRadius: '10px',
            background: colors.bg,
        },
        content: {
            flex: 1,
        },
        message: {
            fontSize: '0.95rem',
            fontWeight: '600',
            color: 'var(--text-primary)',
            margin: 0,
        },
        closeBtn: {
            background: 'transparent',
            border: 'none',
            color: 'var(--text-muted)',
            cursor: 'pointer',
            padding: '4px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            borderRadius: '6px',
            transition: 'all 0.2s',
        }
    };

    return (
        <>
            <style>
                {`
                    @keyframes toast-in {
                        from { transform: translateY(100%) scale(0.9); opacity: 0; }
                        to { transform: translateY(0) scale(1); opacity: 1; }
                    }
                `}
            </style>
            <div style={styles.toast}>
                <div style={styles.iconBox}>
                    {getIcon()}
                </div>
                <div style={styles.content}>
                    <p style={styles.message}>{message}</p>
                </div>
                <button style={styles.closeBtn} onClick={onClose}>
                    <X size={16} />
                </button>
            </div>
        </>
    );
};

export default Toast;
