import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { dbService } from '../services/db_service';
import { appointmentService } from '../services/appointmentService';

import { useAuth } from '../context/AuthContext';
import {
    Search, MapPin, Stethoscope, User, Star, Calendar, Clock,
    CheckCircle, AlertCircle, FileText, Video, ArrowLeft, RefreshCw
} from 'lucide-react';
import Toast from './Toast';

const TIME_SLOTS = [
    '09:00 AM', '09:30 AM', '10:00 AM', '10:30 AM', '11:00 AM', '11:30 AM',
    '02:00 PM', '02:30 PM', '03:00 PM', '03:30 PM', '04:00 PM', '04:30 PM'
];

const BookAppointment = () => {
    const navigate = useNavigate();
    const { token } = useAuth();
    const [patient, setPatient] = useState(JSON.parse(localStorage.getItem('user') || '{}'));

    // Data State
    const [doctors, setDoctors] = useState([]);
    const [departments, setDepartments] = useState([]);
    const [loading, setLoading] = useState(true);

    // Form State
    const [dept, setDept] = useState('');
    const [doctor, setDoctor] = useState(null);
    const [date, setDate] = useState('');
    const [timeSlot, setTimeSlot] = useState('');
    const [duration, setDuration] = useState(30);
    const [symptoms, setSymptoms] = useState('');
    const [toast, setToast] = useState(null);

    useEffect(() => {
        if (!token) {
            navigate('/patient-login');
            return;
        }

        const loadData = async () => {
            try {
                // Fetch Patient Profile to get Phone/etc
                const profile = await dbService.getUserProfile(token, 'patients');
                if (profile) setPatient(profile);

                console.log("BookAppointment: Loading doctors...");
                const docData = await appointmentService.getDoctors();
                console.log("BookAppointment: Received", docData.length, "doctors from service");

                const enhancedDoctors = docData.map(doc => ({
                    ...doc,
                    dept: doc.specialization || doc.dept || 'General Physician',
                    exp: doc.experience || 5,
                    rating: '4.9',
                    image: doc.name?.[0] || 'D'
                }));

                console.log("BookAppointment: Enhanced doctors:", enhancedDoctors);
                setDoctors(enhancedDoctors);

                const depts = [...new Set(enhancedDoctors.map(d => d.dept))];
                console.log("BookAppointment: Departments:", depts);
                setDepartments(depts);
            } catch (err) {
                console.error("BookAppointment: Error loading doctors:", err);
            } finally {
                setLoading(false);
            }
        };

        loadData();
    }, [token, navigate]);

    const filteredDoctors = doctors.filter(doc => !dept || doc.dept === dept);
    console.log("BookAppointment: Filtering doctors by dept:", dept);
    console.log("BookAppointment: Total doctors:", doctors.length);
    console.log("BookAppointment: Filtered doctors:", filteredDoctors.length);

    const handleConfirm = async () => {
        if (!doctor || !date || !timeSlot) {
            setToast({ message: 'Please select doctor, date, and time.', type: 'warning' });
            return;
        }

        try {
            const appointmentData = {
                patientId: patient.id,
                patientName: patient.name,
                patientPhone: patient.phone,
                doctorId: doctor.id,
                doctorName: doctor.name,
                doctorSpecialization: doctor.dept,
                hospitalId: doctor.hospitalId,
                date,
                time: timeSlot,
                duration,
                reason: symptoms,
                symptoms,
                status: 'Pending'
            };

            await appointmentService.createAppointmentFromPatient(appointmentData, patient);

            // Notify Doctor
            await dbService.sendNotification({
                recipientId: doctor.id,
                title: "New Booking Request",
                message: `${patient.name} has requested an appointment on ${date} at ${timeSlot}.`,
                type: 'info'
            });

            setToast({ message: `Request sent to Dr. ${doctor.name}!`, type: 'success' });
            setTimeout(() => navigate('/patient-dashboard'), 2000);
        } catch (error) {
            setToast({ message: "Booking failed", type: 'error' });
        }
    };

    if (loading) return <div style={styles.loader}>Synchronizing Medical Database...</div>;

    return (
        <div style={styles.bookWrapper}>
            <div style={styles.header}>
                <button onClick={() => navigate(-1)} style={styles.backBtn}><ArrowLeft size={20} /></button>
                <div>
                    <h1 style={styles.title}>Book Appointment</h1>
                    <p style={styles.subtitle}>Select a specialist and preferred slot</p>
                </div>
            </div>

            <div style={styles.gridContainer}>
                <div style={styles.col}>
                    <div style={styles.card}>
                        <h3>Find a Specialist</h3>
                        <div style={styles.inputGroup}>
                            <label style={styles.label}><Stethoscope size={16} /> Department</label>
                            <select style={styles.select} value={dept} onChange={e => { setDept(e.target.value); setDoctor(null); }}>
                                <option value="">All Specializations</option>
                                {departments.map(d => <option key={d} value={d}>{d}</option>)}
                            </select>
                        </div>

                        <div style={styles.inputGroup}>
                            <label style={styles.label}><User size={16} /> Select Doctor</label>
                            <select
                                style={styles.select}
                                value={doctor?.id || ''}
                                onChange={e => {
                                    const selected = doctors.find(d => d.id === e.target.value);
                                    setDoctor(selected);
                                }}
                            >
                                <option value="">Choose a Doctor...</option>
                                {filteredDoctors.map(doc => (
                                    <option key={doc.id} value={doc.id}>
                                        Dr. {doc.name} ({doc.dept})
                                    </option>
                                ))}
                            </select>
                        </div>

                        {doctor && (
                            <div style={styles.selectedDocInfo}>
                                <div style={styles.docAvatar}>{doctor.name?.[0]}</div>
                                <div style={{ flex: 1 }}>
                                    <h4 style={{ margin: 0 }}>Dr. {doctor.name}</h4>
                                    <p style={{ margin: '4px 0', fontSize: '0.8rem', color: '#94a3b8' }}>
                                        {doctor.qualification || 'MBBS'} • {doctor.exp} Years Exp.
                                    </p>
                                    <div style={styles.liveBadge}><CheckCircle size={12} /> Available Today</div>
                                </div>
                            </div>
                        )}
                    </div>
                </div>

                <div style={styles.col}>
                    <div style={styles.card}>
                        <h3>Schedule Selection</h3>
                        <div style={styles.inputGroup}>
                            <label style={styles.label}><Calendar size={16} /> Date</label>
                            <input type="date" style={styles.input} value={date} onChange={e => setDate(e.target.value)} min={new Date().toISOString().split('T')[0]} />
                        </div>
                        <div style={styles.inputGroup}>
                            <label style={styles.label}><Clock size={16} /> Available Slots</label>
                            <div style={styles.slotGrid}>
                                {TIME_SLOTS.map((time, idx) => (
                                    <button
                                        key={idx}
                                        style={{
                                            ...styles.timeBtn,
                                            background: timeSlot === time ? 'var(--color-accent)' : 'var(--glass-bg-subtle)',
                                            color: timeSlot === time ? '#ffffff' : 'var(--text-secondary)',
                                            border: timeSlot === time ? '1px solid var(--color-accent)' : '1px solid var(--glass-border-subtle)'
                                        }}
                                        onClick={() => setTimeSlot(time)}
                                    >
                                        {time}
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>

                <div style={styles.col}>
                    <div style={styles.card}>
                        <h3>Reason for Visit</h3>
                        <textarea style={styles.textarea} placeholder="Describe your symptoms or reason for visit..." rows="4" value={symptoms} onChange={e => setSymptoms(e.target.value)} />

                        <div style={styles.summaryBox}>
                            <div style={styles.summaryRow}><span>Specialist:</span> <span style={{ color: 'var(--text-primary)', fontWeight: '600' }}>Dr. {doctor?.name || 'N/A'}</span></div>
                            <div style={styles.summaryRow}><span>Schedule:</span> <span style={{ color: 'var(--text-primary)', fontWeight: '600' }}>{date} {timeSlot}</span></div>
                            <div style={styles.summaryRow}><span>Reason:</span> <span style={{ color: 'var(--text-primary)', fontSize: '0.8rem' }}>{symptoms || 'Not specified'}</span></div>
                        </div>

                        <button style={styles.confirmBtn} onClick={handleConfirm}>Confirm Booking Request</button>
                    </div>
                </div>
            </div>
            {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
        </div>
    );
};

const styles = {
    bookWrapper: { padding: '1.25rem 1.5rem', color: 'var(--text-primary)' },
    header: { display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1.5rem' },
    backBtn: { background: 'var(--glass-bg)', border: '1px solid var(--glass-border-subtle)', color: 'var(--text-primary)', padding: '9px', borderRadius: '50%', cursor: 'pointer', boxShadow: 'var(--glass-highlight)' },
    title: { fontSize: '1.5rem', fontWeight: '800', margin: 0, color: 'var(--text-primary)' },
    subtitle: { color: 'var(--text-muted)', fontSize: '0.88rem' },
    gridContainer: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.25rem', maxWidth: '1200px', margin: '0 auto' },
    col: { display: 'flex', flexDirection: 'column', gap: '1.25rem' },
    card: { background: 'var(--glass-bg)', backdropFilter: 'var(--glass-blur)', WebkitBackdropFilter: 'var(--glass-blur)', padding: '1.25rem', borderRadius: '18px', border: '1px solid var(--glass-border-subtle)', boxShadow: 'var(--glass-highlight), var(--glass-shadow)' },
    inputGroup: { display: 'flex', flexDirection: 'column', gap: '6px', marginBottom: '1rem' },
    label: { display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.84rem', color: 'var(--text-muted)', fontWeight: '600' },
    select: { background: 'var(--input-bg)', border: '1px solid var(--input-border)', borderRadius: '10px', padding: '9px 11px', color: 'var(--text-primary)', outline: 'none', fontSize: '0.9rem' },
    input: { background: 'var(--input-bg)', border: '1px solid var(--input-border)', borderRadius: '10px', padding: '9px 11px', color: 'var(--text-primary)', outline: 'none', fontSize: '0.9rem' },
    textarea: { background: 'var(--input-bg)', border: '1px solid var(--input-border)', borderRadius: '12px', padding: '11px', color: 'var(--text-primary)', outline: 'none', resize: 'none', fontSize: '0.9rem' },
    doctorList: { display: 'flex', flexDirection: 'column', gap: '10px', marginTop: '8px' },
    doctorCard: { display: 'flex', alignItems: 'center', gap: '12px', background: 'var(--glass-bg-subtle)', padding: '12px', borderRadius: '14px', border: '1px solid var(--glass-border-subtle)', cursor: 'pointer', transition: '0.2s' },
    docAvatar: { width: '38px', height: '38px', background: 'var(--surface-pill)', color: 'var(--color-accent)', borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold' },
    docName: { fontWeight: '700', color: 'var(--text-primary)' },
    docSpec: { fontSize: '0.78rem', color: 'var(--text-muted)' },
    slotGrid: { display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' },
    timeBtn: { padding: '8px', borderRadius: '9px', border: 'none', fontSize: '0.78rem', fontWeight: '600', cursor: 'pointer', transition: '0.2s' },
    confirmBtn: { width: '100%', background: 'linear-gradient(135deg, #0d9488, #0284c7)', color: '#ffffff', padding: '12px', borderRadius: '12px', border: 'none', fontWeight: '800', cursor: 'pointer', marginTop: '1rem', fontSize: '0.92rem', boxShadow: '0 8px 20px -6px rgba(13, 148, 136, 0.45)' },
    summaryBox: { background: 'var(--glass-bg-subtle)', border: '1px solid var(--glass-border-subtle)', padding: '1rem', borderRadius: '13px', marginTop: '1rem' },
    summaryRow: { display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', color: 'var(--text-muted)', marginBottom: '6px' },
    selectedDocInfo: { marginTop: '0.75rem', padding: '0.9rem', background: 'var(--surface-pill)', borderRadius: '13px', border: '1px solid var(--glass-border-subtle)', display: 'flex', gap: '0.75rem', alignItems: 'center' },
    liveBadge: { display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '0.7rem', color: '#10b981', fontWeight: 'bold', background: 'rgba(16, 185, 129, 0.12)', padding: '2px 8px', borderRadius: '6px', marginTop: '4px' },
    loader: { height: '70vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'transparent', color: 'var(--color-primary)', fontSize: '1.05rem' }
};

export default BookAppointment;
