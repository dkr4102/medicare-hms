import React from 'react';
import { appointmentService } from '../services/appointmentService';

const ReceptionAppointments = ({ appointments = [] }) => {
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
                <h1 className="logo-text">Appointment Requests</h1>
                <p style={{ color: '#94a3b8' }}>Approve or reject incoming patient bookings</p>
            </header>

            <div className="table-container">
                <table className="hms-table">
                    <thead>
                        <tr>
                            <th>Patient</th>
                            <th>Doctor</th>
                            <th>Date & Time</th>
                            <th>Status</th>
                            <th>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {appointments.map(apt => (
                            <tr key={apt.id}>
                                <td>{apt.patientName}</td>
                                <td>Dr. {apt.doctorName}</td>
                                <td>{apt.date} | {apt.time}</td>
                                <td>
                                    <span className={`badge badge-${apt.status?.toLowerCase() || 'pending'}`}>
                                        {apt.status || 'Pending'}
                                    </span>
                                </td>
                                <td>
                                    {apt.status === 'Pending' ? (
                                        <div style={{ display: 'flex', gap: '8px' }}>
                                            <button className="btn-action btn-approve" onClick={() => handleAction(apt, 'Approve')}>Approve</button>
                                            <button className="btn-action btn-reject" onClick={() => handleAction(apt, 'Reject')}>Reject</button>
                                        </div>
                                    ) : (
                                        <span style={{ color: '#94a3b8', fontSize: '0.8rem' }}>Processed</span>
                                    )}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
                {appointments.length === 0 && (
                    <div style={{ padding: '4rem', textAlign: 'center', color: '#94a3b8' }}>
                        No pending appointment requests
                    </div>
                )}
            </div>
        </div>
    );
};

export default ReceptionAppointments;
