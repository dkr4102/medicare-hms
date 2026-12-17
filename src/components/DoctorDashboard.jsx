import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { dbService } from '../services/db_service';
import { appointmentService } from '../services/appointmentService';
import Appointments from './Appointments';
import Patients from './Patients';
import Records from './Records';
import Settings from './Settings';
import Toast from './Toast';
import PatientDetails from './PatientDetails';

const DoctorDashboard = ({ activeTab = 'Appointments' }) => {
    const navigate = useNavigate();
    const { user, token } = useAuth();
    const [appointments, setAppointments] = useState([]);
    const [patients, setPatients] = useState([]);
    const [selectedPatient, setSelectedPatient] = useState(null);
    const [toast, setToast] = useState(null);
    const [loading, setLoading] = useState(true);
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
        if (user.role !== 'doctor') {
            navigate('/hospital-login');
            return;
        }

        setAuthChecked(true);
    }, [token, user, navigate]);

    useEffect(() => {
        if (!authChecked || !user) return;

        // Reset selected patient when tab changes
        setSelectedPatient(null);

        // 1. Listen for APPROVED/RELEVANT appointments
        // 1. Listen for APPROVED/RELEVANT appointments via Appointment Service
        const unsubApts = appointmentService.subscribeToDoctorAppointments(
            user?.hospitalId,
            user?.id,
            (data) => {
                setAppointments(data);
                setLoading(false);
            }
        );

        return () => unsubApts();
    }, [authChecked, user, activeTab]);

    useEffect(() => {
        if (!authChecked || appointments.length === 0) {
            setPatients([]);
            return;
        }

        // 2. Listen for Patients linked to this doctor via appointments
        const unsubPatients = dbService.subscribeToPatients((allPatients) => {
            const myPatientIds = new Set(appointments.map(a => a.patientId));
            const filtered = allPatients.filter(p => myPatientIds.has(p.id));
            setPatients(filtered);
        });

        return () => unsubPatients();
    }, [appointments]);

    if (loading) return (
        <div className="doctor-dashboard-container" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
            <div className="liquid-glass" style={{ padding: '1.5rem 2.25rem', animation: 'pulse 1.5s infinite' }}>
                <span style={{ color: 'var(--text-primary)', fontWeight: '700' }}>Loading Clinical Systems...</span>
            </div>
        </div>
    );

    // If a patient is selected, show details instead of the grid
    if (selectedPatient) {
        return (
            <div className="doctor-panel-view">
                <PatientDetails
                    patient={selectedPatient}
                    onBack={() => setSelectedPatient(null)}
                    onStartConsultation={() => navigate('/patient-consultation', { state: { patient: selectedPatient } })}
                />
            </div>
        );
    }

    return (
        <div className="doctor-panel-view">
            {activeTab === 'Appointments' && <Appointments appointments={appointments} />}
            {activeTab === 'My Patients' && (
                <Patients
                    patients={patients}
                    appointments={appointments}
                    onSelectPatient={(p) => setSelectedPatient(p)}
                />
            )}
            {activeTab === 'Records' && <Records />}
            {activeTab === 'Settings' && <Settings />}

            {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
        </div>
    );
};

export default DoctorDashboard;



