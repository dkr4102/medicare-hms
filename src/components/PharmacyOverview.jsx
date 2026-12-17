import React from 'react';
import { Pill, AlertTriangle, TrendingUp } from 'lucide-react';

const PharmacyOverview = ({ stats = {} }) => {
    return (
        <div className="pharmacy-dashboard-container">
            <header className="dashboard-header">
                <h1 className="logo-text">Pharmacy Analytics</h1>
                <p style={{ color: '#94a3b8' }}>Monitor inventory and prescription fulfillment</p>
            </header>

            <div className="stats-grid">
                <div className="stat-card">
                    <div className="stat-icon-box" style={{ background: 'rgba(245, 158, 11, 0.1)', color: '#f59e0b' }}>
                        <Pill size={24} />
                    </div>
                    <div className="stat-info">
                        <span className="label">Prescriptions Pending</span>
                        <span className="value">{stats.pendingPrescriptions || 0}</span>
                    </div>
                </div>

                <div className="stat-card">
                    <div className="stat-icon-box" style={{ background: 'rgba(239, 68, 68, 0.1)', color: '#ef4444' }}>
                        <AlertTriangle size={24} />
                    </div>
                    <div className="stat-info">
                        <span className="label">Low Stock Items</span>
                        <span className="value" style={{ color: (stats.lowStockItems > 0 ? '#ef4444' : 'inherit') }}>
                            {stats.lowStockItems ?? 0}
                        </span>
                    </div>
                </div>

                <div className="stat-card">
                    <div className="stat-icon-box" style={{ background: 'rgba(16, 185, 129, 0.1)', color: '#10b981' }}>
                        <TrendingUp size={24} />
                    </div>
                    <div className="stat-info">
                        <span className="label">Today's Sales</span>
                        <span className="value">₹{stats.todaySales || '0'}</span>
                    </div>
                </div>
            </div>

            <div className="table-container">
                <div className="table-header">
                    <h3 style={{ margin: 0 }}>Fulfillment Overview</h3>
                </div>
                <div style={{ padding: stats.lowStockItems > 0 || stats.pendingPrescriptions > 0 ? '2rem' : '4rem', textAlign: 'center', color: '#94a3b8' }}>
                    {stats.pendingPrescriptions > 0 ? (
                        <div style={{ color: '#f59e0b' }}>
                            <Pill size={32} style={{ marginBottom: '1rem', opacity: 0.5 }} />
                            <p>You have {stats.pendingPrescriptions} prescriptions awaiting fulfillment.</p>
                        </div>
                    ) : stats.lowStockItems > 0 ? (
                        <div style={{ color: '#ef4444' }}>
                            <AlertTriangle size={32} style={{ marginBottom: '1rem', opacity: 0.5 }} />
                            <p>Alert: {stats.lowStockItems} medicine(s) are below critical stock levels.</p>
                        </div>
                    ) : (
                        <p>No immediate actions required. System operating normally.</p>
                    )}
                </div>
            </div>
        </div>
    );
};

export default PharmacyOverview;
