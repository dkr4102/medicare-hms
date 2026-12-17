import React, { useState } from 'react';
import { Search, User, FileText } from 'lucide-react';

const ReceptionPatients = ({ patients = [] }) => {
    const [searchTerm, setSearchTerm] = useState('');

    const filtered = patients.filter(p =>
        p.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.phone?.includes(searchTerm)
    );

    return (
        <div className="reception-dashboard-container">
            <header className="dashboard-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                    <h1 className="logo-text">Patient Registry</h1>
                    <p style={{ color: '#94a3b8' }}>Search and manage hospital patient database</p>
                </div>
                <div style={{
                    background: 'var(--input-bg)', border: '1px solid var(--input-border)',
                    padding: '10px 16px', borderRadius: '14px', display: 'flex', alignItems: 'center', gap: '8px'
                }}>
                    <Search size={18} color="var(--text-muted)" />
                    <input
                        placeholder="Search by name or phone"
                        style={{ background: 'transparent', border: 'none', color: 'var(--text-primary)', outline: 'none' }}
                        value={searchTerm}
                        onChange={e => setSearchTerm(e.target.value)}
                    />
                </div>
            </header>

            <div className="table-container">
                <table className="hms-table">
                    <thead>
                        <tr>
                            <th>Patient</th>
                            <th>Contact</th>
                            <th>Registered On</th>
                            <th>Action</th>
                        </tr>
                    </thead>
                    <tbody>
                        {filtered.map(p => (
                            <tr key={p.id}>
                                <td>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                        <div className="profile-avatar" style={{ background: 'var(--surface-pill)', color: 'var(--reception-accent)', width: '30px', height: '30px' }}>
                                            <User size={14} />
                                        </div>
                                        {p.name}
                                    </div>
                                </td>
                                <td>{p.phone}</td>
                                <td>{p.createdAt ? (typeof p.createdAt === 'string' ? new Date(p.createdAt).toLocaleDateString() : (p.createdAt?.toDate?.().toLocaleDateString() || 'Recently')) : (p.registeredAt ? new Date(p.registeredAt).toLocaleDateString() : 'Recently')}</td>
                                <td>
                                    <button className="btn-action" style={{ background: 'transparent', border: '1px solid #10b981', color: '#10b981' }}>
                                        <FileText size={14} style={{ marginRight: '4px' }} /> View History
                                    </button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

export default ReceptionPatients;
