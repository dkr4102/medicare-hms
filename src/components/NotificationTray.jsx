import React, { useState, useEffect } from 'react';
import { Bell, X, Check, Info, AlertTriangle } from 'lucide-react';
import { dbService } from '../services/db_service';

const NotificationTray = ({ user }) => {
    const [isOpen, setIsOpen] = useState(false);
    const [notifications, setNotifications] = useState([]);
    const [unreadCount, setUnreadCount] = useState(0);

    useEffect(() => {
        if (!user || !user.id) return;

        const unsubscribe = dbService.subscribeToNotifications(user.id, (data) => {
            setNotifications(data);
            setUnreadCount(data.filter(n => n.unread === true).length);
        });
        return () => unsubscribe();
    }, [user]);

    const toggleTray = () => setIsOpen(!isOpen);

    return (
        <div style={styles.container}>
            <div style={styles.iconBtn} onClick={toggleTray}>
                <Bell size={20} />
                {unreadCount > 0 && <span style={styles.badge}>{unreadCount}</span>}
            </div>

            {isOpen && (
                <div style={styles.tray}>
                    <div style={styles.trayHeader}>
                        <h4 style={{ margin: 0 }}>System Notifications</h4>
                        <X size={18} style={{ cursor: 'pointer' }} onClick={() => setIsOpen(false)} />
                    </div>
                    <div style={styles.list}>
                        {notifications.length > 0 ? notifications.map(n => (
                            <div key={n.id} style={{ ...styles.item, opacity: n.unread ? 1 : 0.5 }}>
                                <div style={styles.itemIcon(n.type)}>{getIcon(n.type)}</div>
                                <div style={{ flex: 1 }}>
                                    <div style={styles.itemTitle}>{n.title}</div>
                                    <div style={styles.itemMessage}>{n.message}</div>
                                    <div style={styles.itemTime}>{n.createdAt ? (typeof n.createdAt === 'string' ? new Date(n.createdAt).toLocaleTimeString() : n.createdAt.toDate?.().toLocaleTimeString()) : 'Just now'}</div>
                                </div>
                            </div>
                        )) : (
                            <div style={styles.empty}>No notifications found</div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};

const getIcon = (type) => {
    switch (type) {
        case 'success': return <Check size={14} />;
        case 'error': return <AlertTriangle size={14} />;
        default: return <Info size={14} />;
    }
};

const styles = {
    container: { position: 'relative' },
    iconBtn: { padding: '10px', background: 'var(--glass-bg)', border: '1px solid var(--glass-border-subtle)', boxShadow: 'var(--glass-highlight)', borderRadius: '12px', color: 'var(--text-muted)', cursor: 'pointer', position: 'relative', transition: '0.2s', display: 'flex', alignItems: 'center', justifyContent: 'center' },
    badge: { position: 'absolute', top: '-5px', right: '-5px', background: '#ef4444', color: '#fff', fontSize: '10px', padding: '2px 6px', borderRadius: '10px', border: '2px solid var(--bg-canvas)', fontWeight: 'bold' },
    tray: { position: 'absolute', top: '55px', right: 0, width: '340px', background: 'var(--glass-modal)', backdropFilter: 'var(--glass-blur)', WebkitBackdropFilter: 'var(--glass-blur)', borderRadius: '22px', border: '1px solid var(--glass-border-subtle)', boxShadow: 'var(--glass-highlight), var(--glass-shadow)', zIndex: 1000, overflow: 'hidden' },
    trayHeader: { padding: '1.25rem', borderBottom: '1px solid var(--divider-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--glass-bg-subtle)' },
    list: { maxHeight: '420px', overflowY: 'auto' },
    item: { padding: '1.25rem', display: 'flex', gap: '15px', borderBottom: '1px solid var(--divider-color)', transition: '0.2s' },
    itemIcon: (type) => ({ width: '32px', height: '32px', borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center', background: type === 'success' ? 'rgba(34,197,94,0.12)' : type === 'error' ? 'rgba(239,68,68,0.12)' : 'rgba(59,130,246,0.12)', color: type === 'success' ? '#10b981' : type === 'error' ? '#ef4444' : '#0284c7' }),
    itemTitle: { fontWeight: '700', fontSize: '0.9rem', color: 'var(--text-primary)' },
    itemMessage: { fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '3px', lineHeight: '1.4' },
    itemTime: { fontSize: '0.7rem', color: 'var(--text-faint)', marginTop: '6px' },
    empty: { padding: '3rem', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.9rem' }
};

export default NotificationTray;
