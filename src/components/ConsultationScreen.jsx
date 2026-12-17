import React, { useState, useEffect } from 'react';
import {
    X, Save, CheckCircle, Plus, Trash2, Clock, AlertCircle, FileText,
    Calendar, User, Activity, Pill, FlaskConical, Search
} from 'lucide-react';
import { dbService } from '../services/db_service';

const ConsultationScreen = ({ appointment, onComplete, onCancel }) => {
    const [user] = useState(JSON.parse(localStorage.getItem('user') || '{}'));

    // Form State
    const [symptoms, setSymptoms] = useState(appointment.reason || '');
    const [diagnosis, setDiagnosis] = useState('');
    const [medicines, setMedicines] = useState([]);
    const [labTests, setLabTests] = useState([]);
    const [notes, setNotes] = useState('');
    const [followUp, setFollowUp] = useState('');

    // UI States
    const [activeSection, setActiveSection] = useState('Assessment');
    const [patient, setPatient] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchPatient = async () => {
            try {
                const data = await dbService.getUserProfile(appointment.patientId, 'patients');
                if (data) setPatient(data);
            } catch (err) {
                console.error(err);
            } finally {
                setLoading(false);
            }
        };
        if (appointment.patientId) fetchPatient();
    }, [appointment.patientId]);

    const handleAddMedicine = () => {
        setMedicines([...medicines, { id: Date.now(), name: '', dosage: '', frequency: '1-0-1', duration: '5 Days' }]);
    };

    const handleAddTest = (test) => {
        if (!labTests.includes(test)) {
            setLabTests([...labTests, test]);
        }
    };

    const handleFinish = async () => {
        if (!diagnosis || !symptoms) {
            alert('Please fill in Symptoms and Diagnosis.');
            return;
        }

        try {
            // 1. Create Consultation Bill
            await dbService.createBill({
                patientId: appointment.patientId,
                patientName: appointment.patientName,
                appointmentId: appointment.id,
                type: 'Consultation',
                amount: user.consultationFee || 500, // Pull from profile or default
                status: 'Unpaid'
            });

            // 2. Create Record
            await dbService.createRecord({
                patientId: appointment.patientId,
                patientName: appointment.patientName,
                doctorId: user.id,
                doctorName: user.name,
                appointmentId: appointment.id,
                type: 'Consultation',
                diagnosis,
                symptoms,
                notes,
                followUp
            });

            // 3. Create Prescription if medicines exist
            if (medicines.filter(m => m.name).length > 0) {
                await dbService.addPrescription({
                    patientId: appointment.patientId,
                    patientName: appointment.patientName,
                    doctorId: user.id,
                    doctorName: user.name,
                    appointmentId: appointment.id,
                    medicines: medicines.filter(m => m.name),
                    status: 'Pending'
                });
            }

            // 4. Create Lab Requests if tests exist
            for (const test of labTests) {
                await dbService.createLabRequest({
                    patientId: appointment.patientId,
                    patientName: appointment.patientName,
                    doctorId: user.id,
                    doctorName: user.name,
                    appointmentId: appointment.id,
                    testName: test,
                    status: 'Pending'
                });
            }

            // 5. Update Appointment Status
            await dbService.updateAppointmentStatus(appointment.id, 'Completed');

            // 6. Notify Patient
            await dbService.sendNotification({
                recipientId: appointment.patientId,
                title: 'Consultation Completed',
                message: `Dr. ${user.name} has finalized your report and prescription.`,
                type: 'clinical'
            });

            onComplete();
        } catch (error) {
            alert("Failed to save consultation records. Please try again.");
        }
    };

    const commonTests = ['Complete Blood Count (CBC)', 'Lipid Profile', 'Blood Sugar (F/PP)', 'Liver Function Test', 'Kidney Function Test', 'Thyroid Profile', 'X-Ray Chest', 'ECG'];

    if (loading) return <div style={styles.loader}>Initialising Clinical Session...</div>;

    return (
        <div style={styles.container}>
            <header style={styles.header}>
                <div style={styles.headerLeft}>
                    <div style={styles.pulseDot}></div>
                    <span style={styles.statusText}>Live Consultation: {patient?.name}</span>
                </div>
                <div style={styles.headerRight}>
                    <button style={styles.btnSecondary} onClick={onCancel}>Exit Session</button>
                    <button style={styles.btnPrimary} onClick={handleFinish}>
                        <CheckCircle size={18} /> Finish & Sync Records
                    </button>
                </div>
            </header>

            <div style={styles.mainGrid}>
                <aside style={styles.leftPanel}>
                    <div style={styles.patientBrief}>
                        <div style={styles.avatar}>{patient?.name?.[0] || 'P'}</div>
                        <div>
                            <div style={{ fontWeight: 'bold', fontSize: '1.2rem' }}>{patient?.name}</div>
                            <div style={{ fontSize: '0.85rem', color: '#94a3b8' }}>{patient?.age} yrs • {patient?.gender || 'N/A'} • {patient?.bloodGroup || 'O+'}</div>
                        </div>
                    </div>

                    <div style={styles.contextBlock}>
                        <label style={styles.label}>Chief Complaint</label>
                        <p style={{ margin: '8px 0', fontSize: '0.95rem', color: 'var(--text-secondary)' }}>{appointment.reason || 'N/A'}</p>
                    </div>

                    <div style={{ ...styles.contextBlock, borderLeftColor: '#ef4444' }}>
                        <label style={{ ...styles.label, color: '#ef4444' }}>Allergies</label>
                        <p style={{ fontSize: '0.9rem', marginTop: '5px' }}>{patient?.allergies || 'No allergies reported'}</p>
                    </div>
                </aside>

                <main style={styles.rightPanel}>
                    <div style={styles.tabNav}>
                        <button style={activeSection === 'Assessment' ? styles.tabActive : styles.tab} onClick={() => setActiveSection('Assessment')}>
                            <Activity size={18} /> Assessment
                        </button>
                        <button style={activeSection === 'Prescription' ? styles.tabActive : styles.tab} onClick={() => setActiveSection('Prescription')}>
                            <Pill size={18} /> Prescription ({medicines.length})
                        </button>
                        <button style={activeSection === 'Lab' ? styles.tabActive : styles.tab} onClick={() => setActiveSection('Lab')}>
                            <FlaskConical size={18} /> Lab Tests ({labTests.length})
                        </button>
                    </div>

                    <div style={styles.formContent}>
                        {activeSection === 'Assessment' && (
                            <div style={styles.sectionAnim}>
                                <div style={styles.inputGroupFull}>
                                    <label style={styles.label}>Symptoms</label>
                                    <textarea style={styles.textarea} rows="4" placeholder="Note down patient's symptoms..." value={symptoms} onChange={e => setSymptoms(e.target.value)} />
                                </div>
                                <div style={{ ...styles.inputGroupFull, marginTop: '1.5rem' }}>
                                    <label style={styles.label}>Final Diagnosis</label>
                                    <input style={styles.input} placeholder="Primary diagnosis..." value={diagnosis} onChange={e => setDiagnosis(e.target.value)} />
                                </div>
                                <div style={{ ...styles.inputGroupFull, marginTop: '1.5rem' }}>
                                    <label style={styles.label}>Internal Notes</label>
                                    <textarea style={styles.textarea} rows="3" placeholder="Additional clinical notes..." value={notes} onChange={e => setNotes(e.target.value)} />
                                </div>
                            </div>
                        )}

                        {activeSection === 'Prescription' && (
                            <div style={styles.sectionAnim}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                                    <h4 style={{ margin: 0 }}>Medications</h4>
                                    <button style={styles.btnAdd} onClick={handleAddMedicine}>+ Add Drug</button>
                                </div>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                                    {medicines.map(m => (
                                        <div key={m.id} style={styles.medRow}>
                                            <input style={{ ...styles.input, flex: 2 }} placeholder="Med Name" value={m.name} onChange={e => setMedicines(medicines.map(med => med.id === m.id ? { ...med, name: e.target.value } : med))} />
                                            <input style={{ ...styles.input, flex: 1 }} placeholder="Dosage" value={m.dosage} onChange={e => setMedicines(medicines.map(med => med.id === m.id ? { ...med, dosage: e.target.value } : med))} />
                                            <button style={styles.btnTrash} onClick={() => setMedicines(medicines.filter(med => med.id !== m.id))}><Trash2 size={18} /></button>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {activeSection === 'Lab' && (
                            <div style={styles.sectionAnim}>
                                <div style={styles.testGrid}>
                                    {commonTests.map(t => (
                                        <button key={t} style={{ ...styles.testSelectBtn, ...(labTests.includes(t) ? styles.testSelectBtnActive : {}) }} onClick={() => handleAddTest(t)}>
                                            {t}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                </main>
            </div>
        </div>
    );
};

const styles = {
    container: { height: '100vh', display: 'flex', flexDirection: 'column', background: 'var(--bg-canvas)', backgroundImage: 'var(--bg-gradient)', color: 'var(--text-primary)', position: 'fixed', top: 0, left: 0, width: '100%', zIndex: 100 },
    loader: { height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg-canvas)', color: 'var(--color-primary)', fontSize: '1.2rem' },
    header: { height: '60px', background: 'var(--glass-header)', backdropFilter: 'var(--glass-blur)', WebkitBackdropFilter: 'var(--glass-blur)', borderBottom: '1px solid var(--glass-border-subtle)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 1.5rem' },
    headerLeft: { display: 'flex', alignItems: 'center', gap: '10px' },
    pulseDot: { width: '9px', height: '9px', background: '#10b981', borderRadius: '50%', boxShadow: '0 0 10px #10b981' },
    statusText: { fontWeight: '700', fontSize: '0.95rem', color: 'var(--text-primary)' },
    headerRight: { display: 'flex', gap: '0.75rem' },
    btnPrimary: { background: 'linear-gradient(135deg, #10b981, #059669)', color: '#fff', border: 'none', padding: '8px 16px', borderRadius: '10px', fontWeight: 'bold', fontSize: '0.86rem', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px' },
    btnSecondary: { background: 'var(--surface-pill)', color: 'var(--text-muted)', border: '1px solid var(--glass-border-subtle)', padding: '8px 16px', borderRadius: '10px', fontSize: '0.86rem', cursor: 'pointer' },
    mainGrid: { flex: 1, display: 'flex', overflow: 'hidden' },
    leftPanel: { width: '275px', background: 'var(--glass-sidebar)', backdropFilter: 'var(--glass-blur)', borderRight: '1px solid var(--glass-border-subtle)', padding: '1.25rem', display: 'flex', flexDirection: 'column', gap: '1.25rem' },
    rightPanel: { flex: 1, display: 'flex', flexDirection: 'column' },
    patientBrief: { display: 'flex', gap: '0.8rem', alignItems: 'center' },
    avatar: { width: '40px', height: '40px', background: 'linear-gradient(135deg, #0284c7, #0d9488)', color: '#fff', borderRadius: '11px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: '800' },
    contextBlock: { padding: '1rem', background: 'var(--glass-bg)', borderRadius: '14px', borderLeft: '4px solid var(--color-primary)', border: '1px solid var(--glass-border-subtle)' },
    label: { fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 'bold', textTransform: 'uppercase' },
    tabNav: { display: 'flex', gap: '20px', padding: '0 1.75rem', background: 'var(--glass-header)', borderBottom: '1px solid var(--glass-border-subtle)' },
    tab: { background: 'transparent', border: 'none', color: 'var(--text-muted)', fontSize: '0.88rem', fontWeight: '600', cursor: 'pointer', padding: '0.9rem 0' },
    tabActive: { background: 'transparent', border: 'none', color: 'var(--color-primary)', fontSize: '0.88rem', fontWeight: '700', padding: '0.9rem 0', borderBottom: '3px solid var(--color-primary)' },
    formContent: { flex: 1, padding: '1.5rem 1.75rem', overflowY: 'auto' },
    sectionAnim: { animation: 'fadeIn 0.2s' },
    inputGroupFull: { display: 'flex', flexDirection: 'column', gap: '10px' },
    input: { background: 'var(--input-bg)', border: '1px solid var(--input-border)', padding: '14px', borderRadius: '12px', color: 'var(--text-primary)', outline: 'none' },
    textarea: { background: 'var(--input-bg)', border: '1px solid var(--input-border)', padding: '14px', borderRadius: '12px', color: 'var(--text-primary)', outline: 'none', resize: 'none' },
    btnAdd: { background: 'var(--surface-pill)', color: 'var(--color-primary)', border: '1px solid var(--glass-border-subtle)', padding: '8px 16px', borderRadius: '10px', fontWeight: 'bold' },
    medRow: { display: 'flex', gap: '12px', alignItems: 'center' },
    btnTrash: { background: 'rgba(239,68,68,0.12)', color: '#ef4444', border: 'none', padding: '12px', borderRadius: '10px' },
    testGrid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '12px' },
    testSelectBtn: { background: 'var(--glass-bg)', border: '1px solid var(--glass-border-subtle)', color: 'var(--text-muted)', padding: '15px', borderRadius: '12px', textAlign: 'left', cursor: 'pointer' },
    testSelectBtnActive: { background: 'var(--surface-pill)', borderColor: 'var(--color-primary)', color: 'var(--color-primary)' }
};

export default ConsultationScreen;
