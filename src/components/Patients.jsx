import React, { useState, useMemo } from 'react';
import {
    User, Search, Calendar, Phone, Clock, FileText,
    Eye, Activity, CheckCircle, XCircle, AlertCircle, Droplet
} from 'lucide-react';

const Patients = ({ patients = [], appointments = [], onSelectPatient }) => {
    const [searchTerm, setSearchTerm] = useState('');
    const [filterStatus, setFilterStatus] = useState('All');
    const [sortBy, setSortBy] = useState('recent');

    // Enrich patients with comprehensive appointment statistics
    const enrichedPatients = useMemo(() => {
        return patients.map(p => {
            const patientAppts = appointments.filter(a => a.patientId === p.id);

            // Sort appointments by date
            const sortedAppts = patientAppts.sort((a, b) => new Date(b.date) - new Date(a.date));
            const latest = sortedAppts[0];

            // Find next upcoming appointment
            const today = new Date().toISOString().split('T')[0];
            const upcoming = patientAppts
                .filter(a => a.date >= today && ['Pending', 'Approved', 'Confirmed'].includes(a.status))
                .sort((a, b) => new Date(a.date) - new Date(b.date))[0];

            // Calculate statistics
            const stats = {
                total: patientAppts.length,
                pending: patientAppts.filter(a => a.status === 'Pending').length,
                approved: patientAppts.filter(a => a.status === 'Approved' || a.status === 'Confirmed').length,
                completed: patientAppts.filter(a => a.status === 'Completed').length,
                cancelled: patientAppts.filter(a => a.status === 'Cancelled' || a.status === 'Rejected').length,
                inConsultation: patientAppts.filter(a => a.status === 'In Consultation').length
            };

            return {
                ...p,
                appointments: sortedAppts,
                stats,
                lastVisit: latest?.date || 'Never',
                lastSlot: latest?.time || 'N/A',
                lastReason: latest?.symptoms || latest?.reason || 'N/A',
                lastStatus: latest?.status || 'N/A',
                nextAppointment: upcoming ? `${upcoming.date} @ ${upcoming.time}` : 'None scheduled',
                currentStatus: latest?.status || 'Inactive'
            };
        });
    }, [patients, appointments]);

    const filteredPatients = enrichedPatients.filter(p => {
        const matchesSearch = p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            p.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
            p.phone?.toLowerCase().includes(searchTerm.toLowerCase());
        const matchesStatus = filterStatus === 'All' || p.currentStatus === filterStatus;
        return matchesSearch && matchesStatus;
    }).sort((a, b) => {
        if (sortBy === 'recent') return new Date(b.lastVisit) - new Date(a.lastVisit);
        if (sortBy === 'name') return a.name.localeCompare(b.name);
        if (sortBy === 'visits') return b.stats.total - a.stats.total;
        return 0;
    });

    return (
        <div className="doctor-dashboard-container">
            <header className="dashboard-header" style={{ marginBottom: '2rem' }}>
                <div>
                    <h1 className="dashboard-title">My Patients</h1>
                    <p className="dashboard-subtitle">Complete patient directory with appointment history</p>
                </div>
                <div style={styles.headerStats}>
                    <div style={styles.statBadge}>
                        <User size={16} />
                        <span>{enrichedPatients.length} Total Patients</span>
                    </div>
                </div>
            </header>

            <div style={styles.filterBar}>
                <div style={styles.searchWrapper}>
                    <Search className="search-icon" size={18} />
                    <input
                        type="text"
                        placeholder="Search by Name, Patient ID, or Phone..."
                        style={styles.searchInput}
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>

                <div style={{ display: 'flex', gap: '1rem' }}>
                    <select
                        style={styles.filterSelect}
                        value={filterStatus}
                        onChange={(e) => setFilterStatus(e.target.value)}
                    >
                        <option value="All">All Status</option>
                        <option value="Pending">Pending</option>
                        <option value="Approved">Approved</option>
                        <option value="Confirmed">Confirmed</option>
                        <option value="In Consultation">In Consultation</option>
                        <option value="Completed">Completed</option>
                    </select>

                    <select
                        style={styles.filterSelect}
                        value={sortBy}
                        onChange={(e) => setSortBy(e.target.value)}
                    >
                        <option value="recent">Sort by Recent Visit</option>
                        <option value="name">Sort by Name</option>
                        <option value="visits">Sort by Visit Count</option>
                    </select>
                </div>
            </div>

            <div style={styles.patientGrid}>
                {filteredPatients.length > 0 ? (
                    filteredPatients.map(p => (
                        <div key={p.id} className="panel-card" style={styles.patientCard}>
                            {/* Header with Patient Info */}
                            <div style={styles.cardHeader}>
                                <div style={styles.profileInfo}>
                                    <div style={styles.avatar}>
                                        {p.name?.[0] || 'P'}
                                    </div>
                                    <div>
                                        <h3 style={styles.patientName}>{p.name}</h3>
                                        <div style={styles.idBadge}>ID: {p.id}</div>
                                    </div>
                                </div>
                                <div style={{
                                    ...styles.statusTag,
                                    backgroundColor: getStatusColor(p.currentStatus).bg,
                                    color: getStatusColor(p.currentStatus).text
                                }}>
                                    {p.currentStatus}
                                </div>
                            </div>

                            {/* Basic Information */}
                            <div style={styles.cardBody}>
                                <div style={styles.infoRow}>
                                    <div style={styles.infoItem}>
                                        <User size={14} color="#94a3b8" />
                                        <span>{p.age || '--'} Yrs • {p.gender || 'N/A'}</span>
                                    </div>
                                    <div style={styles.infoItem}>
                                        <Phone size={14} color="#94a3b8" />
                                        <span>{p.phone || 'N/A'}</span>
                                    </div>
                                </div>
                                {p.bloodGroup && (
                                    <div style={styles.infoItem}>
                                        <Droplet size={14} color="#ef4444" />
                                        <span>Blood Group: {p.bloodGroup}</span>
                                    </div>
                                )}
                            </div>

                            {/* Appointment Statistics */}
                            <div style={styles.statsSection}>
                                <div style={styles.statsGrid}>
                                    <div style={styles.statItem}>
                                        <Activity size={16} color="#3b82f6" />
                                        <div>
                                            <div style={styles.statValue}>{p.stats.total}</div>
                                            <div style={styles.statLabel}>Total Visits</div>
                                        </div>
                                    </div>
                                    <div style={styles.statItem}>
                                        <AlertCircle size={16} color="#f59e0b" />
                                        <div>
                                            <div style={styles.statValue}>{p.stats.pending}</div>
                                            <div style={styles.statLabel}>Pending</div>
                                        </div>
                                    </div>
                                    <div style={styles.statItem}>
                                        <CheckCircle size={16} color="#22c55e" />
                                        <div>
                                            <div style={styles.statValue}>{p.stats.completed}</div>
                                            <div style={styles.statLabel}>Completed</div>
                                        </div>
                                    </div>
                                    <div style={styles.statItem}>
                                        <XCircle size={16} color="#ef4444" />
                                        <div>
                                            <div style={styles.statValue}>{p.stats.cancelled}</div>
                                            <div style={styles.statLabel}>Cancelled</div>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Visit Information */}
                            <div style={styles.visitInfo}>
                                <div style={styles.visitItem}>
                                    <Calendar size={14} color="#94a3b8" />
                                    <div>
                                        <div style={styles.visitLabel}>Last Visit</div>
                                        <div style={styles.visitValue}>{p.lastVisit} @ {p.lastSlot}</div>
                                    </div>
                                </div>
                                <div style={styles.visitItem}>
                                    <Clock size={14} color="#94a3b8" />
                                    <div>
                                        <div style={styles.visitLabel}>Next Appointment</div>
                                        <div style={styles.visitValue}>{p.nextAppointment}</div>
                                    </div>
                                </div>
                            </div>

                            {/* Last Reason */}
                            {p.lastReason !== 'N/A' && (
                                <div style={styles.reasonBox}>
                                    <FileText size={14} color="#94a3b8" />
                                    <span style={{ fontSize: '0.8rem', fontStyle: 'italic' }}>
                                        Last Reason: {p.lastReason}
                                    </span>
                                </div>
                            )}

                            {/* Action Buttons */}
                            <div style={styles.cardFooter}>
                                <button style={styles.actionBtn} onClick={() => onSelectPatient(p.id)}>
                                    <Eye size={16} />
                                    <span>View Details</span>
                                </button>
                                <button style={styles.actionBtn} onClick={() => onSelectPatient(p.id)}>
                                    <FileText size={16} />
                                    <span>History</span>
                                </button>
                            </div>
                        </div>
                    ))
                ) : (
                    <div style={styles.emptyState}>
                        <User size={64} color="var(--text-faint)" />
                        <h2>No Patients Found</h2>
                        <p>
                            {searchTerm || filterStatus !== 'All'
                                ? 'No patients match your search criteria.'
                                : 'You haven\'t been assigned any patients yet.'}
                        </p>
                    </div>
                )}
            </div>
        </div>
    );
};

const getStatusColor = (status) => {
    switch (status) {
        case 'Pending': return { bg: 'rgba(245, 158, 11, 0.1)', text: '#f59e0b' };
        case 'Approved':
        case 'Confirmed': return { bg: 'rgba(34, 197, 94, 0.1)', text: '#22c55e' };
        case 'In Consultation': return { bg: 'rgba(59, 130, 246, 0.1)', text: '#3b82f6' };
        case 'Completed': return { bg: 'rgba(16, 185, 129, 0.15)', text: '#10b981' };
        case 'Cancelled':
        case 'Rejected': return { bg: 'rgba(239, 68, 68, 0.1)', text: '#ef4444' };
        default: return { bg: 'rgba(148, 163, 184, 0.1)', text: '#94a3b8' };
    }
};

const styles = {
    filterBar: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: '1.25rem',
        gap: '0.75rem',
        flexWrap: 'wrap'
    },
    searchWrapper: {
        position: 'relative',
        flex: 1,
        minWidth: '240px'
    },
    searchInput: {
        width: '100%',
        background: 'var(--input-bg)',
        border: '1px solid var(--input-border)',
        padding: '9px 12px 9px 38px',
        borderRadius: '11px',
        color: 'var(--text-primary)',
        fontSize: '0.86rem',
        outline: 'none'
    },
    filterSelect: {
        background: 'var(--input-bg)',
        border: '1px solid var(--input-border)',
        padding: '10px 15px',
        borderRadius: '12px',
        color: 'var(--text-primary)',
        fontSize: '0.85rem',
        outline: 'none',
        cursor: 'pointer'
    },
    headerStats: {
        display: 'flex',
        gap: '1rem'
    },
    statBadge: {
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
        background: 'var(--surface-pill)',
        border: '1px solid var(--glass-border-subtle)',
        color: 'var(--color-primary)',
        padding: '8px 16px',
        borderRadius: '9999px',
        fontSize: '0.9rem',
        fontWeight: 'bold'
    },
    patientGrid: {
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(310px, 1fr))',
        gap: '1.1rem'
    },
    patientCard: {
        padding: '1.1rem',
        display: 'flex',
        flexDirection: 'column',
        gap: '0.75rem',
        border: '1px solid var(--glass-border-subtle)',
        background: 'var(--glass-bg)',
        backdropFilter: 'var(--glass-blur)',
        WebkitBackdropFilter: 'var(--glass-blur)',
        boxShadow: 'var(--glass-highlight), var(--glass-shadow)',
        borderRadius: '18px',
        transition: 'transform 0.2s ease, box-shadow 0.2s ease',
        cursor: 'default'
    },
    cardHeader: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'flex-start'
    },
    profileInfo: {
        display: 'flex',
        gap: '1rem',
        alignItems: 'center'
    },
    avatar: {
        width: '38px',
        height: '38px',
        background: '#3b82f6',
        borderRadius: '10px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize: '1rem',
        fontWeight: 'bold',
        color: '#fff'
    },
    patientName: {
        margin: 0,
        fontSize: '1.1rem',
        fontWeight: 'bold',
        color: 'var(--text-primary)'
    },
    idBadge: {
        fontSize: '0.7rem',
        color: 'var(--text-muted)',
        background: 'var(--surface-pill)',
        padding: '2px 8px',
        borderRadius: '6px',
        display: 'inline-block',
        marginTop: '4px'
    },
    statusTag: {
        padding: '4px 10px',
        borderRadius: '20px',
        fontSize: '0.75rem',
        fontWeight: 'bold',
        textTransform: 'uppercase'
    },
    cardBody: {
        display: 'flex',
        flexDirection: 'column',
        gap: '0.5rem'
    },
    infoRow: {
        display: 'flex',
        gap: '1.5rem',
        flexWrap: 'wrap'
    },
    infoItem: {
        display: 'flex',
        alignItems: 'center',
        gap: '6px',
        fontSize: '0.85rem',
        color: 'var(--text-muted)'
    },
    statsSection: {
        background: 'var(--glass-bg-subtle)',
        padding: '1rem',
        borderRadius: '14px',
        border: '1px solid var(--glass-border-subtle)'
    },
    statsGrid: {
        display: 'grid',
        gridTemplateColumns: 'repeat(4, 1fr)',
        gap: '1rem'
    },
    statItem: {
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: '4px',
        textAlign: 'center'
    },
    statValue: {
        fontSize: '1.2rem',
        fontWeight: 'bold',
        color: 'var(--text-primary)',
        marginTop: '2px'
    },
    statLabel: {
        fontSize: '0.7rem',
        color: 'var(--text-muted)',
        textTransform: 'uppercase'
    },
    visitInfo: {
        display: 'grid',
        gridTemplateColumns: '1fr 1fr',
        gap: '1rem',
        padding: '0.75rem',
        background: 'var(--glass-bg-subtle)',
        borderRadius: '12px'
    },
    visitItem: {
        display: 'flex',
        gap: '8px',
        alignItems: 'flex-start'
    },
    visitLabel: {
        fontSize: '0.7rem',
        color: 'var(--text-muted)',
        textTransform: 'uppercase'
    },
    visitValue: {
        fontSize: '0.85rem',
        color: 'var(--text-primary)',
        fontWeight: '600',
        marginTop: '2px'
    },
    reasonBox: {
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
        padding: '0.75rem',
        background: 'var(--glass-bg-subtle)',
        borderRadius: '12px',
        color: 'var(--text-muted)'
    },
    cardFooter: {
        display: 'flex',
        gap: '0.5rem',
        borderTop: '1px solid var(--divider-color)',
        paddingTop: '1rem',
        marginTop: '0.5rem'
    },
    actionBtn: {
        flex: 1,
        background: 'var(--surface-pill)',
        border: '1px solid var(--glass-border-subtle)',
        color: 'var(--text-secondary)',
        padding: '10px',
        borderRadius: '10px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '6px',
        fontSize: '0.8rem',
        fontWeight: '600',
        cursor: 'pointer',
        transition: 'all 0.2s'
    },
    emptyState: {
        gridColumn: '1 / -1',
        padding: '4rem',
        textAlign: 'center',
        background: 'var(--glass-bg)',
        backdropFilter: 'var(--glass-blur)',
        border: '1px solid var(--glass-border-subtle)',
        boxShadow: 'var(--glass-highlight), var(--glass-shadow)',
        borderRadius: '24px',
        color: 'var(--text-muted)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: '1rem'
    }
};

export default Patients;
