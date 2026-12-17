import React from 'react';
import { CreditCard, DollarSign } from 'lucide-react';

const ReceptionBilling = ({ bills = [] }) => {
    return (
        <div className="reception-dashboard-container">
            <header className="dashboard-header">
                <h1 className="logo-text">Hospital Billing</h1>
                <p style={{ color: '#94a3b8' }}>Generate and manage invoices for consultations and services</p>
            </header>

            <div className="table-container">
                <div className="table-header">
                    <h3 style={{ margin: 0 }}>Pending Payments</h3>
                </div>
                {bills.length > 0 ? (
                    <table className="hms-table">
                        <thead>
                            <tr>
                                <th>Invoice #</th>
                                <th>Patient</th>
                                <th>Category</th>
                                <th>Amount</th>
                                <th>Status</th>
                                <th>Action</th>
                            </tr>
                        </thead>
                        <tbody>
                            {bills.map(bill => (
                                <tr key={bill.id}>
                                    <td>IN-{bill.id.substring(0, 6).toUpperCase()}</td>
                                    <td>{bill.patientName}</td>
                                    <td>{bill.type}</td>
                                    <td style={{ fontWeight: 700 }}>${bill.amount}</td>
                                    <td>
                                        <span className={`badge badge-${bill.status?.toLowerCase()}`}>
                                            {bill.status}
                                        </span>
                                    </td>
                                    <td>
                                        <button className="btn-action btn-approve">Collect Payment</button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                ) : (
                    <div style={{ padding: '5rem', textAlign: 'center', color: '#94a3b8' }}>
                        <CreditCard size={64} style={{ marginBottom: '1.5rem', opacity: 0.1 }} />
                        <h3>No Pending Invoices</h3>
                        <p>All hospital bills are currently settled</p>
                    </div>
                )}
            </div>
        </div>
    );
};

export default ReceptionBilling;
