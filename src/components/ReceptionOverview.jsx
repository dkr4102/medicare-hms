import React from 'react';
import { Calendar, Clock, UserPlus, CheckCircle, ArrowRight, XCircle, Search, User } from 'lucide-react';
import { dbService } from '../services/db_service';

const ReceptionOverview = ({ stats = {}, appointments = [], onSelectPatient }) => {

    const handleStatusUpdate = async (id, status) => {
        try {
            await dbService.updateAppointmentStatus(id, status);
        } catch (e) {
            console.error("Status update failed:", e);
        }
    };

    const getStatusStyle = (status) => {
        switch (status) {
            case 'Pending': return { bg: 'rgba(245, 158, 11, 0.1)', color: '#f59e0b', label: 'Requested' };
            case 'Approved': return { bg: 'rgba(59, 130, 246, 0.1)', color: '#3b82f6', label: 'Confirmed' };
            case 'Checked-In': return { bg: 'rgba(16, 185, 129, 0.1)', color: '#10b981', label: 'In Queue' };
            case 'In Consultation': return { bg: 'rgba(139, 92, 246, 0.1)', color: '#8b5cf6', label: 'With Doctor' };
            case 'Completed': return { bg: 'var(--surface-pill)', color: 'var(--text-muted)', label: 'Finished' };
            default: return { bg: 'var(--surface-pill)', color: 'var(--text-muted)', label: status };
        }
    };

    return (
        <div className="reception-dashboard-container">
            <header className="dashboard-header">
                <h1 className="logo-text">Live Command Center</h1>
                <p style={{ color: '#94a3b8' }}>Real-time coordination of today's clinical workflow</p>
            </header>

            <div className="stats-grid">
                <div className="stat-card">
                    <div className="stat-icon-box" style={{ background: 'rgba(59, 130, 246, 0.1)', color: '#3b82f6' }}>
                        <Calendar size={20} />
                    </div>
                    <div className="stat-info">
                        <span className="label">Today's Visits</span>
                        <span className="value">{stats.todayAppointments || 0}</span>
                    </div>
                </div>

                <div className="stat-card">
                    <div className="stat-icon-box" style={{ background: 'rgba(245, 158, 11, 0.1)', color: '#f59e0b' }}>
                        <Clock size={20} />
                    </div>
                    <div className="stat-info">
                        <span className="label">Waiting Queue</span>
                        <span className="value">{stats.waitingQueue || 0}</span>
                    </div>
                </div>

                <div className="stat-card">
                    <div className="stat-icon-box" style={{ background: 'rgba(16, 185, 129, 0.1)', color: '#10b981' }}>
                        <CheckCircle size={20} />
                    </div>
                    <div className="stat-info">
                        <span className="label">Completed</span>
                        <span className="value">{stats.completedVisits || 0}</span>
                    </div>
                </div>

                <div className="stat-card">
                    <div className="stat-icon-box" style={{ background: 'rgba(139, 92, 246, 0.1)', color: '#8b5cf6' }}>
                        <UserPlus size={20} />
                    </div>
                    <div className="stat-info">
                        <span className="label">New Registrations</span>
                        <span className="value">{stats.newRegistrations || 0}</span>
                    </div>
                </div>
            </div>

            <div className="table-container">
                <div className="table-header">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
                        <h3 style={{ margin: 0 }}>Today's Patient Flow</h3>
                        <div style={{ background: 'rgba(16, 185, 129, 0.1)', color: '#10b981', padding: '4px 12px', borderRadius: '20px', fontSize: '0.75rem', fontWeight: 700 }}>LIVE</div>
                    </div>
                </div>
                <table className="hms-table">
                    <thead>
                        <tr>
                            <th>Patient / Mobile</th>
                            <th>Doctor & Time</th>
                            <th>Current Status</th>
                            <th>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {appointments.map(apt => {
                            const style = getStatusStyle(apt.status);
                            return (
                                <tr key={apt.id}>
                                    <td>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', cursor: 'pointer' }} onClick={() => onSelectPatient(apt.patientId)}>
                                            <div className="profile-avatar" style={{ background: 'var(--surface-pill)', color: 'var(--color-primary)', width: '36px', height: '36px' }}>
                                                <User size={16} />
                                            </div>
                                            <div>
                                                <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>{apt.patientName}</div>
                                                <div style={{ color: '#64748b', fontSize: '0.75rem' }}>{apt.patientPhone || 'No Mobile'}</div>
                                            </div>
                                        </div>
                                    </td>
                                    <td>
                                        <div style={{ display: 'flex', flexDirection: 'column' }}>
                                            <span style={{ fontWeight: 600 }}>Dr. {apt.doctorName}</span>
                                            <span style={{ color: '#64748b', fontSize: '0.8rem' }}>{apt.time}</span>
                                        </div>
                                    </td>
                                    <td>
                                        <span className="badge" style={{ background: style.bg, color: style.color }}>
                                            {style.label}
                                        </span>
                                    </td>
                                    <td>
                                        <div style={{ display: 'flex', gap: '8px' }}>
                                            {apt.status === 'Approved' && (
                                                <button className="btn-action" style={{ background: '#10b981', color: '#fff' }} onClick={() => handleStatusUpdate(apt.id, 'Checked-In')}>
                                                    Check-In
                                                </button>
                                            )}
                                            {apt.status === 'Checked-In' && (
                                                <button className="btn-action" style={{ background: '#8b5cf6', color: '#fff' }} onClick={() => handleStatusUpdate(apt.id, 'In Consultation')}>
                                                    Send to Dr
                                                </button>
                                            )}
                                            {(apt.status === 'Pending' || apt.status === 'Approved') && (
                                                <button title="Cancel" style={{ background: 'transparent', border: 'none', color: '#ef4444', padding: '0 5px' }} onClick={() => handleStatusUpdate(apt.id, 'Cancelled')}>
                                                    <XCircle size={18} />
                                                </button>
                                            )}
                                            {apt.status === 'Completed' && <span style={{ color: '#64748b', fontSize: '0.8rem' }}>Session Over</span>}
                                        </div>
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
                {appointments.length === 0 && (
                    <div style={{ padding: '5rem', textAlign: 'center', color: '#64748b' }}>
                        <div style={{ marginBottom: '1rem', opacity: 0.2 }}>
                            <Calendar size={64} />
                        </div>
                        <p>No appointments scheduled for today</p>
                    </div>
                )}
            </div>
        </div>
    );
};

export default ReceptionOverview;
