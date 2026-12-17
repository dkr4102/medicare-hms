import React from 'react';
import { Pill } from 'lucide-react';

const PharmacyPrescriptions = ({ prescriptions = [] }) => {
    return (
        <div className="pharmacy-dashboard-container">
            <header className="dashboard-header">
                <h1 className="logo-text">Active Prescriptions</h1>
                <p style={{ color: '#94a3b8' }}>Review and dispense medications to patients</p>
            </header>

            <div className="table-container">
                <table className="hms-table">
                    <thead>
                        <tr>
                            <th>Patient</th>
                            <th>Prescribed By</th>
                            <th>Medicines</th>
                            <th>Status</th>
                            <th>Action</th>
                        </tr>
                    </thead>
                    <tbody>
                        {prescriptions.map(p => (
                            <tr key={p.id}>
                                <td>{p.patientName}</td>
                                <td>Dr. {p.doctorName}</td>
                                <td>
                                    {p.medicines?.map((m, i) => (
                                        <span key={i} className="medicine-tag">{typeof m === 'object' ? `${m.name} (${m.dosage || ''})` : m}</span>
                                    )) || 'N/A'}
                                </td>
                                <td>
                                    <span className={`badge ${p.status === 'Dispensed' ? 'badge-approved' : 'badge-pending'}`}>
                                        {p.status}
                                    </span>
                                </td>
                                <td>
                                    {p.status !== 'Dispensed' && (
                                        <button className="btn-action btn-approve" style={{ background: '#f59e0b' }}>
                                            DISPENSE
                                        </button>
                                    )}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
                {prescriptions.length === 0 && (
                    <div style={{ padding: '5rem', textAlign: 'center', color: '#94a3b8' }}>
                        <Pill size={48} style={{ marginBottom: '1rem', opacity: 0.2 }} />
                        <p>No active prescriptions to fulfill</p>
                    </div>
                )}
            </div>
        </div>
    );
};

export default PharmacyPrescriptions;
