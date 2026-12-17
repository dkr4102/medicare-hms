import React, { useState, useEffect } from 'react';
import { dbService } from '../services/db_service';
import { useAuth } from '../context/AuthContext';
import {
    User, Calendar, FileText, Activity, Clock, CheckCircle,
    ChevronLeft, Download, Pill, FileBarChart, Plus, Shield,
    Receipt, AlertCircle, Save, X, Phone, Heart
} from 'lucide-react';

const PatientDetails = ({ patient: initialPatient, onBack }) => {
    const { user: doctor } = useAuth();
    const [activeTab, setActiveTab] = useState('Overview');
    const [patient, setPatient] = useState(initialPatient);
    const [records, setRecords] = useState([]);
    const [bills, setBills] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showAddModal, setShowAddModal] = useState(false);
    const [recordType, setRecordType] = useState('clinical'); // 'clinical' or 'prescription'

    // Form states for adding records
    const [clinicalNote, setClinicalNote] = useState('');
    const [diagnosis, setDiagnosis] = useState('');
    const [medicines, setMedicines] = useState([{ name: '', dosage: '', frequency: '' }]);

    useEffect(() => {
        const pId = initialPatient.id;
        if (!pId) return;

        let unsubProfile = dbService.subscribeToProfile(pId, 'patients', (data) => {
            if (data) setPatient(data);
        });

        let unsubRecords = dbService.subscribeToRecords({ patientId: pId }, (data) => {
            setRecords(data);
            setLoading(false);
        });

        let unsubBills = dbService.subscribeToBilling({ patientId: pId }, (data) => {
            setBills(data);
        });

        return () => {
            unsubProfile();
            unsubRecords();
            unsubBills();
        };
    }, [initialPatient.id]);

    const handleAddRecord = async () => {
        if (recordType === 'clinical' && (!clinicalNote || !diagnosis)) {
            alert('Please fill note and diagnosis');
            return;
        }

        try {
            const data = {
                patientId: patient.id,
                patientName: patient.name,
                patientPhone: patient.phone,
                doctorId: doctor.id || doctor.uid,
                doctorName: doctor.name,
                date: new Date().toLocaleDateString(),
                timestamp: new Date().getTime(),
                type: recordType === 'clinical' ? 'Diagnosis' : 'Prescription',
                data: recordType === 'clinical' ? {
                    diagnosis,
                    notes: clinicalNote
                } : {
                    medicines: medicines.filter(m => m.name)
                }
            };

            await dbService.createRecord(data);
            setShowAddModal(false);
            setClinicalNote('');
            setDiagnosis('');
            setMedicines([{ name: '', dosage: '', frequency: '' }]);
            alert('Record added successfully!');
        } catch (err) {
            console.error(err);
            alert('Failed to save record');
        }
    };

    const addMedRow = () => setMedicines([...medicines, { name: '', dosage: '', frequency: '' }]);
    const updateMed = (index, field, value) => {
        const newMeds = [...medicines];
        newMeds[index][field] = value;
        setMedicines(newMeds);
    };

    const diagnosisRecords = records.filter(r => r.type === 'Diagnosis');
    const prescriptionRecords = records.filter(r => r.type === 'Prescription');
    const labRecords = records.filter(r => r.type === 'Lab Report');

    return (
        <div style={styles.container}>
            <div style={styles.header}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                    <button onClick={onBack} style={styles.backBtn}><ChevronLeft size={20} /> Patients</button>
                    <div style={styles.dividerVertical}></div>
                    <h2 style={{ margin: 0 }}>Clinical Review</h2>
                </div>
                <div style={styles.actions}>
                    <button style={styles.actionBtnSecondary} onClick={() => { setRecordType('clinical'); setShowAddModal(true); }}>
                        <Plus size={18} /> Clinical Note
                    </button>
                    <button style={styles.actionBtnPrimary} onClick={() => { setRecordType('prescription'); setShowAddModal(true); }}>
                        <Pill size={18} /> New Prescription
                    </button>
                </div>
            </div>

            <div style={styles.grid}>
                {/* Left Col: Demographic Summary */}
                <div style={styles.leftCol}>
                    <div style={styles.profileCard}>
                        <div style={styles.avatarLarge}>{patient.name?.[0]}</div>
                        <h2 style={{ margin: '1rem 0 0.25rem 0' }}>{patient.name}</h2>
                        <span style={styles.patientId}>UHID: {patient.id?.substring(0, 8)}</span>

                        <div style={styles.statsRow}>
                            <Stat label="Age" value={patient.age || '--'} />
                            <Stat label="Blood" value={patient.bloodGroup || '--'} />
                            <Stat label="Gender" value={patient.gender?.[0] || '--'} />
                        </div>

                        <div style={styles.divider}></div>

                        <div style={styles.contactInfo}>
                            <div style={styles.infoBox}>
                                <Phone size={14} color="#3b82f6" />
                                <span>{patient.phone || 'No Phone'}</span>
                            </div>
                            <div style={styles.infoBox}>
                                <Activity size={14} color="#ef4444" />
                                <span>{patient.allergies || 'No Allergies'}</span>
                            </div>
                        </div>
                    </div>

                    <div style={styles.summaryCard}>
                        <h4 style={{ margin: '0 0 1rem 0', display: 'flex', alignItems: 'center', gap: '8px', color: '#94a3b8' }}>
                            <Heart size={16} /> Physical Vitals
                        </h4>
                        <div style={styles.vitalsList}>
                            <VitalRow label="Weight" value={patient.weight ? `${patient.weight} kg` : '--'} />
                            <VitalRow label="Height" value={patient.height ? `${patient.height} cm` : '--'} />
                            <VitalRow label="Conditions" value={patient.conditions || 'Healthy'} />
                        </div>
                    </div>
                </div>

                {/* Right Col: Timeline & Details */}
                <div style={styles.rightCol}>
                    <div style={styles.tabs}>
                        {['Overview', 'History', 'Medicine', 'Lab', 'Bills'].map(t => (
                            <button
                                key={t}
                                onClick={() => setActiveTab(t)}
                                style={{ ...styles.tabBtn, ...(activeTab === t ? styles.tabBtnActive : {}) }}
                            >
                                {t}
                            </button>
                        ))}
                    </div>

                    <div style={styles.tabContent}>
                        {activeTab === 'Overview' && (
                            <div style={styles.contentSection}>
                                <h3 style={styles.sectionTitle}>Recent Activity</h3>
                                <div style={styles.timeline}>
                                    {records.length > 0 ? records.slice(0, 8).map(r => (
                                        <div key={r.id} style={styles.timelineItem}>
                                            <div style={styles.timelineDot}></div>
                                            <div style={styles.timelineBox}>
                                                <div style={styles.timelineHeader}>
                                                    <span style={styles.timelineType}>{r.type}</span>
                                                    <span style={styles.timelineDate}>{r.date}</span>
                                                </div>
                                                <div style={styles.timelineBody}>
                                                    {r.type === 'Prescription' ?
                                                        `${r.data.medicines?.length || 0} Medicines Prescribed` :
                                                        r.data.diagnosis || 'General Observation'}
                                                </div>
                                                <div style={styles.timelineFooter}>By Dr. {r.doctorName}</div>
                                            </div>
                                        </div>
                                    )) : <p style={styles.emptyText}>No clinical records found.</p>}
                                </div>
                            </div>
                        )}

                        {activeTab === 'History' && (
                            <div style={styles.contentSection}>
                                <h3 style={styles.sectionTitle}>Consultation Notes</h3>
                                <div style={styles.listStack}>
                                    {diagnosisRecords.map(r => (
                                        <div key={r.id} style={styles.listItem}>
                                            <div style={styles.itemHeader}>
                                                <strong>{r.data.diagnosis}</strong>
                                                <span style={styles.itemDate}>{r.date}</span>
                                            </div>
                                            <p style={styles.itemNotes}>{r.data.notes}</p>
                                            <div style={styles.itemFooter}>Signed by: Dr. {r.doctorName}</div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {activeTab === 'Medicine' && (
                            <div style={styles.contentSection}>
                                <h3 style={styles.sectionTitle}>Treatment Plan</h3>
                                <div style={styles.medGrid}>
                                    {prescriptionRecords.flatMap(r => r.data.medicines || []).map((m, i) => (
                                        <div key={i} style={styles.medCard}>
                                            <div style={styles.medIcon}><Pill size={18} /></div>
                                            <div style={styles.medInfo}>
                                                <strong>{m.name}</strong>
                                                <span>{m.dosage} • {m.frequency}</span>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {activeTab === 'Bills' && (
                            <div style={styles.contentSection}>
                                <h3 style={styles.sectionTitle}>Invoices & Pharmacy Bills</h3>
                                <div style={styles.listStack}>
                                    {bills.map(b => (
                                        <div key={b.id} style={styles.listItem}>
                                            <div style={styles.itemHeader}>
                                                <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                    <Receipt size={16} color="#3b82f6" />
                                                    <strong>{b.type || 'Service'} Bill</strong>
                                                </span>
                                                <span style={{
                                                    color: b.status === 'Paid' ? '#22c55e' : '#f59e0b',
                                                    fontWeight: 'bold', fontSize: '0.8rem'
                                                }}>
                                                    {b.status}
                                                </span>
                                            </div>
                                            <div style={styles.billDetails}>
                                                <span>Total Amount: ₹{b.amount}</span>
                                                <span>Date: {b.date || (b.createdAt ? new Date(typeof b.createdAt === 'string' ? b.createdAt : (b.createdAt?.toMillis?.() || 0)).toLocaleDateString() : '--')}</span>
                                            </div>
                                        </div>
                                    ))}
                                    {bills.length === 0 && <p style={styles.emptyText}>No billing records available.</p>}
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Add Record Modal */}
            {showAddModal && (
                <div style={styles.modalOverlay}>
                    <div style={styles.modalContent}>
                        <div style={styles.modalHeader}>
                            <h3>{recordType === 'clinical' ? 'Add Clinical Note' : 'New Prescription'}</h3>
                            <button onClick={() => setShowAddModal(false)} style={styles.closeBtn}><X size={20} /></button>
                        </div>

                        <div style={styles.modalBody}>
                            {recordType === 'clinical' ? (
                                <>
                                    <div style={styles.inputGroup}>
                                        <label>Diagnosis</label>
                                        <input
                                            style={styles.input}
                                            placeholder="e.g. Chronic Hypertension"
                                            value={diagnosis}
                                            onChange={e => setDiagnosis(e.target.value)}
                                        />
                                    </div>
                                    <div style={styles.inputGroup}>
                                        <label>Observation Notes</label>
                                        <textarea
                                            style={styles.textarea}
                                            placeholder="Detailed clinical findings..."
                                            value={clinicalNote}
                                            onChange={e => setClinicalNote(e.target.value)}
                                            rows={6}
                                        />
                                    </div>
                                </>
                            ) : (
                                <div style={styles.medForm}>
                                    <div style={styles.medHeader}>
                                        <span>Medicine Name</span>
                                        <span>Dosage</span>
                                        <span>Frequency</span>
                                    </div>
                                    {medicines.map((m, i) => (
                                        <div key={i} style={styles.medRow}>
                                            <input style={styles.medInput} value={m.name} onChange={e => updateMed(i, 'name', e.target.value)} placeholder="Name" />
                                            <input style={styles.medInput} value={m.dosage} onChange={e => updateMed(i, 'dosage', e.target.value)} placeholder="500mg" />
                                            <input style={styles.medInput} value={m.frequency} onChange={e => updateMed(i, 'frequency', e.target.value)} placeholder="1-0-1" />
                                        </div>
                                    ))}
                                    <button onClick={addMedRow} style={styles.addBtn}><Plus size={14} /> Add Medicine</button>
                                </div>
                            )}
                        </div>

                        <div style={styles.modalFooter}>
                            <button onClick={() => setShowAddModal(false)} style={styles.cancelBtn}>Cancel</button>
                            <button onClick={handleAddRecord} style={styles.saveBtn}><Save size={18} /> Save Record</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

const Stat = ({ label, value }) => (
    <div style={{ textAlign: 'center' }}>
        <div style={{ fontSize: '1rem', fontWeight: 'bold' }}>{value}</div>
        <div style={{ fontSize: '0.65rem', color: '#64748b', textTransform: 'uppercase' }}>{label}</div>
    </div>
);

const VitalRow = ({ label, value }) => (
    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', marginBottom: '8px' }}>
        <span style={{ color: '#64748b' }}>{label}</span>
        <span style={{ fontWeight: '600' }}>{value}</span>
    </div>
);

const styles = {
    container: { background: 'var(--glass-bg)', backdropFilter: 'var(--glass-blur)', WebkitBackdropFilter: 'var(--glass-blur)', borderRadius: '20px', padding: '1.35rem', height: '100%', display: 'flex', flexDirection: 'column', gap: '1.1rem', border: '1px solid var(--glass-border-subtle)', boxShadow: 'var(--glass-highlight), var(--glass-shadow)', color: 'var(--text-primary)' },
    header: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' },
    backBtn: { background: 'transparent', border: 'none', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer', fontSize: '0.92rem', fontWeight: '600' },
    dividerVertical: { width: '1px', height: '20px', background: 'var(--divider-color)' },
    actions: { display: 'flex', gap: '0.75rem' },
    actionBtnPrimary: { background: 'linear-gradient(135deg, #0284c7, #0d9488)', color: '#fff', border: 'none', padding: '8px 15px', borderRadius: '10px', fontWeight: 'bold', fontSize: '0.85rem', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px' },
    actionBtnSecondary: { background: 'var(--surface-pill)', color: 'var(--color-primary)', border: '1px solid var(--glass-border-subtle)', padding: '8px 15px', borderRadius: '10px', fontWeight: 'bold', fontSize: '0.85rem', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px' },
    grid: { display: 'grid', gridTemplateColumns: 'minmax(240px, 280px) 1fr', gap: '1.25rem', flex: 1, minHeight: 0 },
    leftCol: { display: 'flex', flexDirection: 'column', gap: '1rem' },
    profileCard: { background: 'var(--glass-bg-subtle)', padding: '1.25rem', borderRadius: '18px', textAlign: 'center', border: '1px solid var(--glass-border-subtle)', boxShadow: 'var(--glass-highlight)' },
    avatarLarge: { width: '54px', height: '54px', background: 'linear-gradient(135deg, #0284c7, #0d9488)', color: '#fff', borderRadius: '15px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.5rem', fontWeight: 'bold', margin: '0 auto' },
    patientId: { fontSize: '0.72rem', color: 'var(--text-muted)', background: 'var(--surface-pill)', padding: '2px 9px', borderRadius: '9999px' },
    statsRow: { display: 'flex', justifyContent: 'space-around', marginTop: '1rem' },
    divider: { height: '1px', background: 'var(--divider-color)', margin: '1rem 0' },
    contactInfo: { display: 'flex', flexDirection: 'column', gap: '8px', textAlign: 'left' },
    infoBox: { display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.84rem', color: 'var(--text-muted)' },
    summaryCard: { background: 'var(--glass-bg-subtle)', padding: '1.1rem', borderRadius: '18px', border: '1px solid var(--glass-border-subtle)', boxShadow: 'var(--glass-highlight)' },
    vitalsList: { display: 'flex', flexDirection: 'column' },

    rightCol: { display: 'flex', flexDirection: 'column', gap: '1rem', minWidth: 0 },
    tabs: { display: 'flex', gap: '6px', background: 'var(--glass-bg-subtle)', border: '1px solid var(--glass-border-subtle)', padding: '5px', borderRadius: '12px', width: 'fit-content' },
    tabBtn: { background: 'transparent', border: 'none', color: 'var(--text-muted)', padding: '6px 14px', borderRadius: '9px', cursor: 'pointer', fontSize: '0.84rem', fontWeight: '600', transition: '0.2s' },
    tabBtnActive: { background: 'var(--color-primary)', color: '#fff', fontWeight: 'bold' },
    tabContent: { flex: 1, overflowY: 'auto', paddingRight: '6px' },
    contentSection: { display: 'flex', flexDirection: 'column', gap: '1rem' },
    sectionTitle: { fontSize: '1rem', margin: 0, color: 'var(--text-primary)' },

    timeline: { position: 'relative', paddingLeft: '1.5rem', borderLeft: '2px solid var(--divider-color)', marginLeft: '6px' },
    timelineItem: { position: 'relative', marginBottom: '1rem' },
    timelineDot: { position: 'absolute', left: '-29px', top: '12px', width: '10px', height: '10px', borderRadius: '50%', background: 'var(--color-primary)', border: '3px solid var(--bg-canvas)' },
    timelineBox: { background: 'var(--glass-bg-subtle)', padding: '0.95rem 1.1rem', borderRadius: '14px', border: '1px solid var(--glass-border-subtle)' },
    timelineHeader: { display: 'flex', justifyContent: 'space-between', marginBottom: '4px' },
    timelineType: { fontSize: '0.72rem', fontWeight: 'bold', color: 'var(--color-primary)', textTransform: 'uppercase' },
    timelineDate: { fontSize: '0.72rem', color: 'var(--text-muted)' },
    timelineBody: { fontSize: '0.9rem', fontWeight: '600', color: 'var(--text-primary)' },
    timelineFooter: { fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '6px' },

    listStack: { display: 'flex', flexDirection: 'column', gap: '0.9rem' },
    listItem: { background: 'var(--glass-bg-subtle)', padding: '1.1rem', borderRadius: '16px', border: '1px solid var(--glass-border-subtle)' },
    itemHeader: { display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' },
    itemDate: { fontSize: '0.78rem', color: 'var(--text-muted)' },
    itemNotes: { fontSize: '0.88rem', color: 'var(--text-secondary)', lineHeight: '1.5', margin: '0 0 0.75rem 0' },
    itemFooter: { fontSize: '0.74rem', color: 'var(--text-muted)', borderTop: '1px solid var(--divider-color)', paddingTop: '0.5rem' },

    medGrid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(190px, 1fr))', gap: '0.75rem' },
    medCard: { display: 'flex', gap: '0.75rem', alignItems: 'center', background: 'var(--surface-pill)', padding: '0.95rem', borderRadius: '14px', border: '1px solid var(--glass-border-subtle)' },
    medIcon: { color: 'var(--color-primary)' },
    medInfo: { display: 'flex', flexDirection: 'column' },

    billDetails: { display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', color: 'var(--text-muted)' },
    emptyText: { textAlign: 'center', padding: '2.5rem', color: 'var(--text-muted)' },

    // Modal
    modalOverlay: { position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'var(--glass-overlay)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, backdropFilter: 'blur(8px)' },
    modalContent: { background: 'var(--glass-modal)', backdropFilter: 'var(--glass-blur)', WebkitBackdropFilter: 'var(--glass-blur)', width: '520px', maxWidth: '92%', borderRadius: '20px', padding: '1.5rem', boxShadow: 'var(--glass-highlight), 0 25px 50px -12px rgba(0,0,0,0.35)', border: '1px solid var(--glass-border-subtle)' },
    modalHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' },
    closeBtn: { background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' },
    modalBody: { display: 'flex', flexDirection: 'column', gap: '1rem' },
    inputGroup: { display: 'flex', flexDirection: 'column', gap: '6px' },
    input: { background: 'var(--input-bg)', border: '1px solid var(--input-border)', padding: '9px 11px', borderRadius: '10px', color: 'var(--text-primary)', outline: 'none', fontSize: '0.9rem' },
    textarea: { background: 'var(--input-bg)', border: '1px solid var(--input-border)', padding: '9px 11px', borderRadius: '10px', color: 'var(--text-primary)', outline: 'none', fontSize: '0.9rem' },
    modalFooter: { display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1.5rem' },
    saveBtn: { background: 'linear-gradient(135deg, #0284c7, #0d9488)', color: '#fff', border: 'none', padding: '9px 18px', borderRadius: '10px', fontWeight: 'bold', fontSize: '0.88rem', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px' },
    cancelBtn: { background: 'var(--surface-pill)', color: 'var(--text-muted)', border: '1px solid var(--glass-border-subtle)', padding: '9px 18px', borderRadius: '10px', fontWeight: 'bold', fontSize: '0.88rem', cursor: 'pointer' },

    medForm: { display: 'flex', flexDirection: 'column', gap: '8px' },
    medHeader: { display: 'grid', gridTemplateColumns: '2fr 1fr 1fr', gap: '8px', fontSize: '0.78rem', color: 'var(--text-muted)', padding: '0 8px' },
    medRow: { display: 'grid', gridTemplateColumns: '2fr 1fr 1fr', gap: '8px' },
    medInput: { background: 'var(--input-bg)', border: '1px solid var(--input-border)', padding: '8px', borderRadius: '8px', color: 'var(--text-primary)', fontSize: '0.82rem', outline: 'none' },
    addBtn: { background: 'transparent', border: '1px dashed #10b981', color: '#10b981', padding: '7px', borderRadius: '8px', cursor: 'pointer', marginTop: '6px' }
};

export default PatientDetails;
