import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { dbService } from '../services/db_service';
import { appointmentService } from '../services/appointmentService';

import ReceptionOverview from './ReceptionOverview';
import ReceptionAppointments from './ReceptionAppointments';
import ReceptionQueue from './ReceptionQueue';
import ReceptionPatients from './ReceptionPatients';
import ReceptionBilling from './ReceptionBilling';
import PatientDetailsView from './PatientDetailsView';
import Toast from './Toast';
import './ReceptionDashboard.css';

const ReceptionDashboard = ({ activeTab = 'Dashboard' }) => {
    const navigate = useNavigate();
    const { user, token } = useAuth();
    const [appointments, setAppointments] = useState([]);
    const [patients, setPatients] = useState([]);
    const [bills, setBills] = useState([]);
    const [loading, setLoading] = useState(true);
    const [toast, setToast] = useState(null);
    const [selectedPatient, setSelectedPatient] = useState(null);
    const [authChecked, setAuthChecked] = useState(false);

    useEffect(() => {
        // Wait for auth to be checked before redirecting
        if (!token) {
            navigate('/hospital-login');
            return;
        }

        // If we have token but no user yet, wait for user to load
        if (!user) {
            return;
        }

        // Now check role
        if (user.role !== 'reception') {
            navigate('/hospital-login');
            return;
        }

        setAuthChecked(true);
    }, [token, user, navigate]);

    useEffect(() => {
        if (!authChecked || !user) return;

        const hospitalId = user?.hospitalId || 'demo_hospital_id';

        // Listen for all appointments in this hospital
        const unsubApts = appointmentService.subscribeToReceptionAppointments(
            hospitalId,
            (data) => {
                setAppointments(data);
                setLoading(false);
            }
        );

        // Listen for Patients
        const unsubPatients = dbService.subscribeToPatients((data) => {
            setPatients(data);
        });

        return () => {
            unsubApts();
            unsubPatients();
        };
    }, [authChecked, user]);

    if (loading) return (
        <div className="reception-dashboard-container" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '70vh' }}>
            <div className="liquid-glass" style={{ textAlign: 'center', padding: '2rem 2.5rem' }}>
                <div className="logo-icon" style={{ animation: 'pulse 1.5s infinite', background: 'rgba(16, 185, 129, 0.14)', padding: '1.25rem 1.75rem', borderRadius: '18px', marginBottom: '1rem', justifyContent: 'center' }}>
                    <span style={{ color: '#10b981', fontWeight: 800, fontSize: '1.1rem' }}>HMS RECEPTION</span>
                </div>
                <p style={{ color: 'var(--text-muted)' }}>Syncing Real-time Patient Channels...</p>
            </div>
        </div>
    );

    const todayStr = new Date().toISOString().split('T')[0];
    const todayApts = appointments.filter(a => a.date === todayStr);

    const stats = {
        todayAppointments: todayApts.length,
        waitingQueue: todayApts.filter(a => ['Checked-In', 'Waiting', 'Waiting for Dr'].includes(a.status)).length,
        completedVisits: todayApts.filter(a => a.status === 'Completed').length,
        newRegistrations: patients.filter(p => p.registeredAt?.startsWith(todayStr)).length
    };

    // Queue now shows ALL PENDING appointments (not just today's checked-in patients)
    const queue = appointments
        .filter(a => a.status === 'Pending')
        .sort((a, b) => {
            // Sort by date first, then by time
            const dateCompare = a.date.localeCompare(b.date);
            if (dateCompare !== 0) return dateCompare;
            return a.time.localeCompare(b.time);
        });

    const handlePatientSelect = (patientId) => {
        const found = patients.find(p => p.id === patientId);
        if (found) {
            setSelectedPatient(found);
        }
    };

    return (
        <div className="reception-panel-view">
            {activeTab === 'Dashboard' && (
                <ReceptionOverview
                    stats={stats}
                    appointments={todayApts}
                    onSelectPatient={handlePatientSelect}
                />
            )}
            {activeTab === 'Appointments' && (
                <ReceptionAppointments
                    appointments={appointments}
                />
            )}
            {activeTab === 'Queue' && (
                <ReceptionQueue
                    queue={queue}
                />
            )}
            {activeTab === 'Patients' && (
                <ReceptionPatients
                    patients={patients}
                    onSelectPatient={handlePatientSelect}
                />
            )}
            {activeTab === 'Billing' && <ReceptionBilling bills={bills} />}

            {selectedPatient && (
                <div className="patient-detail-overlay" onClick={() => setSelectedPatient(null)}>
                    <div className="patient-detail-modal" onClick={e => e.stopPropagation()}>
                        <PatientDetailsView
                            patient={selectedPatient}
                            onClose={() => setSelectedPatient(null)}
                        />
                    </div>
                </div>
            )}

            {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
        </div>
    );
};
;

export default ReceptionDashboard;
