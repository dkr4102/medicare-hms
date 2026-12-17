import React from 'react';
import { FileText } from 'lucide-react';

const Records = () => {
    return (
        <div className="doctor-dashboard-container">
            <header className="dashboard-header">
                <h1 className="dashboard-title">Medical Records</h1>
                <p className="dashboard-subtitle">Clinical history and diagnostic reports</p>
            </header>

            <section className="panel-card" style={{ height: '60vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <div className="empty-state">
                    <FileText className="empty-icon" size={64} color="#3b82f6" />
                    <h3 style={{ margin: '1rem 0' }}>Medical Records</h3>
                    <p className="empty-text">Select a patient to view history and reports</p>
                </div>
            </section>
        </div>
    );
};

export default Records;
