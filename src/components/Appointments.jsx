import React, { useState } from 'react';
import { Calendar, Clock, CheckCircle, XCircle, PlayCircle, CheckCheck, AlertCircle } from 'lucide-react';
import { dbService } from '../services/db_service';
import { appointmentService } from '../services/appointmentService';
import Toast from './Toast';

const Appointments = ({ appointments = [] }) => {
    const [toast, setToast] = useState(null);

    const today = new Date().toLocaleDateString('en-US', {
        weekday: 'long',
        month: 'long',
        day: 'numeric',
        year: 'numeric'
    });

    const handleStatusUpdate = async (id, newStatus, appointment) => {
        try {
            console.log(`Appointments Component: Updating appointment ${id} to status: ${newStatus}`);

            if (newStatus === 'Approved') {
                // Send notification to patient when approving
                await appointmentService.approveAppointment(
                    id,
                    appointment.doctorId,
                    appointment.doctorName,
                    appointment.time,
                    {
                        patientId: appointment.patientId,
                        date: appointment.date,
                        approvedBy: 'doctor'
                    }
                );
            } else if (newStatus === 'Rejected') {
                // Send notification to patient when rejecting
                await appointmentService.rejectAppointment(
                    id,
                    'Doctor is not available',
                    {
                        patientId: appointment.patientId,
                        doctorName: appointment.doctorName
                    }
                );
            } else {
                // For other status updates, use the regular method
                await dbService.updateAppointmentStatus(id, newStatus);
            }

            console.log(`Appointments Component: Status update successful for ${id}`);
            setToast({ message: `Appointment ${newStatus} successfully`, type: 'success' });
        } catch (error) {
            console.error(`Appointments Component: Status update failed for ${id}:`, error);
            setToast({ message: "Failed to update status", type: 'error' });
        }
    };

    const pendingCount = appointments.filter(a => a.status === 'Pending').length;
    const confirmedCount = appointments.filter(a => ['Approved', 'Confirmed', 'Waiting'].includes(a.status)).length;
    const completedCount = appointments.filter(a => a.status === 'Completed').length;

    return (
        <div className="doctor-dashboard-container">
            <header className="dashboard-header">
                <div>
                    <h1 className="dashboard-title">Clinical Workflow</h1>
                    <p className="dashboard-subtitle">{today}</p>
                </div>
            </header>

            <div className="overview-grid" style={styles.grid}>
                <div className="overview-main" style={{ flex: 2 }}>
                    <section className="panel-card" style={styles.card}>
                        <h2 className="summary-title" style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '10px' }}>
                            <Calendar size={20} color="#3b82f6" /> Queue & Scheduling
                        </h2>

                        <div style={styles.listContainer}>
                            {appointments.length > 0 ? (
                                appointments.map(apt => (
                                    <div key={apt.id} style={styles.appointmentRow}>
                                        <div style={styles.patientInfo}>
                                            <div style={styles.avatarMini}>{apt.patientName[0]}</div>
                                            <div>
                                                <p style={styles.name}>{apt.patientName}</p>
                                                <div style={styles.metaRow}>
                                                    <Clock size={12} /> {apt.time} • {apt.reason}
                                                </div>
                                            </div>
                                        </div>

                                        <div style={styles.statusSection}>
                                            <span style={{
                                                ...styles.badge,
                                                backgroundColor: getStatusColor(apt.status).bg,
                                                color: getStatusColor(apt.status).text
                                            }}>
                                                {apt.status}
                                            </span>

                                            <div style={styles.actions}>
                                                {apt.status === 'Pending' && (
                                                    <>
                                                        <button
                                                            onClick={() => handleStatusUpdate(apt.id, 'Approved', apt)}
                                                            style={{ ...styles.actionBtn, color: '#22c55e' }}
                                                            title="Approve"
                                                        >
                                                            <CheckCircle size={18} />
                                                        </button>
                                                        <button
                                                            onClick={() => handleStatusUpdate(apt.id, 'Rejected', apt)}
                                                            style={{ ...styles.actionBtn, color: '#ef4444' }}
                                                            title="Reject"
                                                        >
                                                            <XCircle size={18} />
                                                        </button>
                                                    </>
                                                )}

                                                {(apt.status === 'Approved' || apt.status === 'Confirmed' || apt.status === 'Waiting') && (
                                                    <button
                                                        onClick={() => handleStatusUpdate(apt.id, 'In Consultation', apt)}
                                                        style={{ ...styles.actionBtn, color: '#3b82f6' }}
                                                        title="Start Consultation"
                                                    >
                                                        <PlayCircle size={18} />
                                                    </button>
                                                )}

                                                {apt.status === 'In Consultation' && (
                                                    <button
                                                        onClick={() => handleStatusUpdate(apt.id, 'Completed', apt)}
                                                        style={{ ...styles.actionBtn, color: '#10b981' }}
                                                        title="Mark Completed"
                                                    >
                                                        <CheckCheck size={18} />
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                ))
                            ) : (
                                <div style={styles.empty}>
                                    <Calendar size={48} color="var(--text-faint)" />
                                    <p>No appointments found for today</p>
                                </div>
                            )}
                        </div>
                    </section>
                </div>

                <div className="overview-side" style={{ flex: 1 }}>
                    <section className="panel-card" style={styles.summaryCard}>
                        <h3 className="summary-title">Process Metrics</h3>
                        <div style={styles.statLine}>
                            <span style={styles.statLabel}>Pending Approval</span>
                            <span style={{ ...styles.statVal, color: '#f59e0b' }}>{pendingCount}</span>
                        </div>
                        <div style={styles.statLine}>
                            <span style={styles.statLabel}>To Be Seen</span>
                            <span style={{ ...styles.statVal, color: '#3b82f6' }}>{confirmedCount}</span>
                        </div>
                        <div style={styles.statLine}>
                            <span style={styles.statLabel}>Finished Sessions</span>
                            <span style={{ ...styles.statVal, color: '#10b981' }}>{completedCount}</span>
                        </div>
                    </section>

                    <div style={styles.guideBox}>
                        <h4><AlertCircle size={16} /> Workflow Guide</h4>
                        <ol style={styles.guideList}>
                            <li>Review <strong>Pending</strong> requests.</li>
                            <li><strong>Approve</strong> to move to schedule.</li>
                            <li>Start <strong>In Consultation</strong> when ready.</li>
                            <li>Mark <strong>Completed</strong> after treatment.</li>
                        </ol>
                    </div>
                </div>
            </div>
            {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
        </div>
    );
};

const getStatusColor = (status) => {
    switch (status) {
        case 'Pending': return { bg: 'rgba(245, 158, 11, 0.1)', text: '#f59e0b' };
        case 'Confirmed': return { bg: 'rgba(34, 197, 94, 0.1)', text: '#22c55e' };
        case 'In Consultation': return { bg: 'rgba(59, 130, 246, 0.1)', text: '#3b82f6' };
        case 'Completed': return { bg: 'rgba(16, 185, 129, 0.15)', text: '#10b981' };
        default: return { bg: 'var(--surface-pill)', text: 'var(--text-muted)' };
    }
}

const styles = {
    grid: { display: 'flex', gap: '1.25rem', marginTop: '1rem' },
    card: { minHeight: '400px', background: 'var(--glass-bg)', backdropFilter: 'var(--glass-blur)', WebkitBackdropFilter: 'var(--glass-blur)', borderRadius: '18px', padding: '1.25rem', border: '1px solid var(--glass-border-subtle)', boxShadow: 'var(--glass-highlight), var(--glass-shadow)' },
    listContainer: { display: 'flex', flexDirection: 'column', gap: '0.75rem' },
    appointmentRow: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: '0.85rem 1rem',
        background: 'var(--glass-bg-subtle)',
        borderRadius: '14px',
        border: '1px solid var(--glass-border-subtle)',
        boxShadow: 'var(--glass-highlight)'
    },
    patientInfo: { display: 'flex', gap: '0.75rem', alignItems: 'center' },
    avatarMini: { width: '34px', height: '34px', background: 'linear-gradient(135deg, #0284c7, #0d9488)', color: '#fff', borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold', fontSize: '0.85rem' },
    name: { margin: 0, fontWeight: 'bold', fontSize: '0.94rem', color: 'var(--text-primary)' },
    metaRow: { fontSize: '0.78rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '5px', marginTop: '2px' },
    statusSection: { display: 'flex', alignItems: 'center', gap: '1rem' },
    badge: { fontSize: '0.7rem', fontWeight: 'bold', padding: '3px 9px', borderRadius: '9999px', textTransform: 'uppercase' },
    actions: { display: 'flex', gap: '0.4rem' },
    actionBtn: { background: 'transparent', border: 'none', cursor: 'pointer', padding: '4px', borderRadius: '6px', transition: '0.2s' },
    summaryCard: { background: 'var(--glass-bg)', backdropFilter: 'var(--glass-blur)', WebkitBackdropFilter: 'var(--glass-blur)', padding: '1.25rem', borderRadius: '18px', border: '1px solid var(--glass-border-subtle)', boxShadow: 'var(--glass-highlight), var(--glass-shadow)' },
    statLine: { display: 'flex', justifyContent: 'space-between', marginBottom: '0.75rem', paddingBottom: '0.4rem', borderBottom: '1px solid var(--divider-color)' },
    statLabel: { color: 'var(--text-muted)', fontSize: '0.85rem' },
    statVal: { fontWeight: 'bold', fontSize: '1rem' },
    guideBox: { background: 'var(--glass-bg)', backdropFilter: 'var(--glass-blur)', border: '1px solid var(--glass-border-subtle)', boxShadow: 'var(--glass-highlight), var(--glass-shadow)', borderRadius: '16px', padding: '1.15rem', marginTop: '1rem', color: 'var(--text-primary)' },
    guideList: { margin: '8px 0 0 14px', color: 'var(--text-muted)', fontSize: '0.82rem', lineHeight: '1.55' },
    empty: { textAlign: 'center', padding: '3rem', color: 'var(--text-muted)', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.75rem' }
}

export default Appointments;
