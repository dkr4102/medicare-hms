import React from 'react';
import { appointmentService } from '../services/appointmentService';
import { CheckCircle, XCircle, Calendar } from 'lucide-react';

const ReceptionQueue = ({ queue = [] }) => {
    const handleAction = async (apt, action) => {
        try {
            if (action === 'Approve') {
                await appointmentService.approveAppointment(
                    apt.id,
                    apt.doctorId,
                    apt.doctorName,
                    apt.time,
                    {
                        patientId: apt.patientId,
                        date: apt.date,
                        approvedBy: 'reception'
                    }
                );
            } else if (action === 'Reject') {
                await appointmentService.rejectAppointment(
                    apt.id,
                    'Reception Rejection',
                    {
                        patientId: apt.patientId,
                        doctorName: apt.doctorName
                    }
                );
            }
        } catch (e) {
            console.error("Action failed:", e);
        }
    };

    return (
        <div className="reception-dashboard-container">
            <header className="dashboard-header">
                <h1 className="logo-text">Pending Appointments Queue</h1>
                <p style={{ color: '#94a3b8' }}>All pending appointment requests from patients and doctors</p>
            </header>

            <div className="table-container">
                <table className="hms-table">
                    <thead>
                        <tr>
                            <th>Patient Name</th>
                            <th>Doctor Name</th>
                            <th>Date & Time</th>
                            <th>Reason</th>
                            <th>Status</th>
                            <th>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {queue.map((item) => (
                            <tr key={item.id}>
                                <td>{item.patientName}</td>
                                <td>Dr. {item.doctorName}</td>
                                <td>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                        <Calendar size={14} />
                                        {item.date} | {item.time}
                                    </div>
                                </td>
                                <td style={{ maxWidth: '200px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                    {item.reason || item.symptoms || 'General Consultation'}
                                </td>
                                <td>
                                    <span className="badge badge-pending">
                                        {item.status}
                                    </span>
                                </td>
                                <td>
                                    <div style={{ display: 'flex', gap: '8px' }}>
                                        <button
                                            className="btn-action btn-approve"
                                            onClick={() => handleAction(item, 'Approve')}
                                            title="Approve Appointment"
                                        >
                                            <CheckCircle size={16} /> Approve
                                        </button>
                                        <button
                                            className="btn-action btn-reject"
                                            onClick={() => handleAction(item, 'Reject')}
                                            title="Reject Appointment"
                                        >
                                            <XCircle size={16} /> Reject
                                        </button>
                                    </div>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
                {queue.length === 0 && (
                    <div style={{ padding: '4rem', textAlign: 'center', color: '#94a3b8' }}>
                        No pending appointments in the queue
                    </div>
                )}
            </div>
        </div>
    );
};

export default ReceptionQueue;
