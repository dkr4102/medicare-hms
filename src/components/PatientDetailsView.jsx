import React, { useState, useEffect } from 'react';
import { dbService } from '../services/db_service';
import {
    User, Calendar, FileText, Activity, Clock, CheckCircle,
    ChevronLeft, Download, Pill, FileBarChart, Plus, Shield,
    Receipt, AlertCircle, Phone, Heart, X, Printer
} from 'lucide-react';

const PatientDetailsView = ({ patient, onClose }) => {
    const [activeTab, setActiveTab] = useState('Overview');
    const [records, setRecords] = useState([]);
    const [bills, setBills] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!patient?.id) return;

        const unsubRecords = dbService.subscribeToRecords({ patientId: patient.id }, (data) => {
            setRecords(data);
            setLoading(false);
        });

        const unsubBills = dbService.subscribeToBilling({ patientId: patient.id }, (data) => {
            setBills(data);
        });

        return () => {
            unsubRecords();
            unsubBills();
        };
    }, [patient.id]);

    const diagnosisRecords = records.filter(r => r.type === 'Diagnosis');
    const prescriptionRecords = records.filter(r => r.type === 'Prescription');

    return (
        <div style={styles.container}>
            <div style={styles.header}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                    <div style={styles.avatarMini}>{patient.name?.[0]}</div>
                    <div>
                        <h2 style={{ margin: 0 }}>{patient.name}</h2>
                        <span style={{ color: '#64748b', fontSize: '0.8rem' }}>Patient ID: {patient.id}</span>
                    </div>
                </div>
                <div style={styles.headerActions}>
                    <button style={styles.printBtn}><Printer size={18} /> Print History</button>
                    <button onClick={onClose} style={styles.closeBtn}><X size={20} /></button>
                </div>
            </div>

            <div style={styles.contentGrid}>
                {/* Left Col: Vitals & Info */}
                <div style={styles.sideCol}>
                    <div style={styles.infoCard}>
                        <h4 style={styles.cardTitle}>Medical Profile</h4>
                        <div style={styles.vitalsGrid}>
                            <VitalBox label="Age" value={patient.age || 'N/A'} />
                            <VitalBox label="Blood" value={patient.bloodGroup || 'N/A'} />
                            <VitalBox label="Gender" value={patient.gender || 'N/A'} />
                            <VitalBox label="Weight" value={patient.weight ? `${patient.weight}kg` : 'N/A'} />
                        </div>
                        <div style={styles.divider}></div>
                        <div style={styles.contactList}>
                            <ContactItem icon={<Phone size={14} />} label="Mobile" value={patient.phone} />
                            <ContactItem icon={<Shield size={14} />} label="Insurance" value={patient.insurance || 'None'} />
                            <ContactItem icon={<AlertCircle size={14} />} label="Allergies" value={patient.allergies || 'None Reported'} color="#ef4444" />
                        </div>
                    </div>
                </div>

                {/* Right Col: Timeline & Tabs */}
                <div style={styles.mainCol}>
                    <div style={styles.tabsBar}>
                        {['Overview', 'Prescriptions', 'Billing', 'History'].map(tab => (
                            <button
                                key={tab}
                                onClick={() => setActiveTab(tab)}
                                style={{ ...styles.tabItem, ...(activeTab === tab ? styles.tabItemActive : {}) }}
                            >
                                {tab}
                            </button>
                        ))}
                    </div>

                    <div style={styles.tabScroll}>
                        {loading ? (
                            <div style={{ padding: '4rem', textAlign: 'center', color: '#64748b' }}>Loading records...</div>
                        ) : (
                            <>
                                {activeTab === 'Overview' && (
                                    <div style={styles.timeline}>
                                        <h4 style={styles.sectionTitle}>Recent Encounters</h4>
                                        {records.slice(0, 5).map(r => (
                                            <div key={r.id} style={styles.timelineEntry}>
                                                <div style={styles.entryPoint}></div>
                                                <div style={styles.entryContent}>
                                                    <div style={styles.entryHeader}>
                                                        <span style={styles.entryType}>{r.type}</span>
                                                        <span style={styles.entryDate}>{r.date}</span>
                                                    </div>
                                                    <div style={styles.entryBody}>
                                                        {r.type === 'Prescription' ? `${r.data.medicines?.length || 0} Medicines Prescribed` : r.data.diagnosis || 'Observation'}
                                                    </div>
                                                    <div style={styles.entryFooter}>Dr. {r.doctorName}</div>
                                                </div>
                                            </div>
                                        ))}
                                        {records.length === 0 && <p style={styles.emptyText}>No medical records found.</p>}
                                    </div>
                                )}

                                {activeTab === 'Prescriptions' && (
                                    <div style={styles.listStack}>
                                        {prescriptionRecords.map(r => (
                                            <div key={r.id} style={styles.prescriptionCard}>
                                                <div style={styles.cardHead}>
                                                    <strong>Prescription</strong>
                                                    <span>{r.date}</span>
                                                </div>
                                                <div style={styles.medList}>
                                                    {r.data.medicines?.map((m, i) => (
                                                        <div key={i} style={styles.medRow}>
                                                            <Pill size={14} color="#3b82f6" />
                                                            <span>{m.name}</span>
                                                            <span style={{ color: '#64748b' }}>{m.dosage}</span>
                                                            <span style={{ color: '#64748b' }}>{m.frequency}</span>
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        ))}
                                        {prescriptionRecords.length === 0 && <p style={styles.emptyText}>No prescriptions on file.</p>}
                                    </div>
                                )}

                                {activeTab === 'Billing' && (
                                    <div style={styles.listStack}>
                                        {bills.map(b => (
                                            <div key={b.id} style={styles.billItem}>
                                                <div style={styles.billMain}>
                                                    <div style={styles.billIcon}><Receipt size={18} /></div>
                                                    <div>
                                                        <div style={{ fontWeight: 700 }}>{b.type || 'Treatment'} Bill</div>
                                                        <div style={{ color: '#64748b', fontSize: '0.8rem' }}>{b.date || 'Today'}</div>
                                                    </div>
                                                </div>
                                                <div style={styles.billAmount}>
                                                    <div style={{ fontWeight: 800, fontSize: '1.1rem' }}>₹{b.amount}</div>
                                                    <span style={{ color: b.status === 'Paid' ? '#10b981' : '#f59e0b', fontSize: '0.75rem', fontWeight: 700 }}>{b.status}</span>
                                                </div>
                                            </div>
                                        ))}
                                        {bills.length === 0 && <p style={styles.emptyText}>No billing data found.</p>}
                                    </div>
                                )}

                                {activeTab === 'History' && (
                                    <div style={styles.listStack}>
                                        {diagnosisRecords.map(r => (
                                            <div key={r.id} style={styles.historyItem}>
                                                <div style={styles.historyHead}>
                                                    <strong>{r.data.diagnosis}</strong>
                                                    <span>{r.date}</span>
                                                </div>
                                                <p style={styles.historyText}>{r.data.notes}</p>
                                                <div style={styles.historyFoot}>Signed by Dr. {r.doctorName}</div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

const VitalBox = ({ label, value }) => (
    <div style={{ background: 'var(--glass-bg-subtle)', border: '1px solid var(--glass-border-subtle)', padding: '12px', borderRadius: '12px', textAlign: 'center' }}>
        <div style={{ fontSize: '1.2rem', fontWeight: 800, color: '#10b981' }}>{value}</div>
        <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '1px' }}>{label}</div>
    </div>
);

const ContactItem = ({ icon, label, value, color = 'var(--text-primary)' }) => (
    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
        <div style={{ color: 'var(--color-primary)', background: 'var(--surface-pill)', width: '28px', height: '28px', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{icon}</div>
        <div>
            <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{label}</div>
            <div style={{ fontSize: '0.9rem', fontWeight: 600, color }}>{value}</div>
        </div>
    </div>
);

const styles = {
    container: { display: 'flex', flexDirection: 'column', height: '100%', background: 'var(--glass-modal)', color: 'var(--text-primary)' },
    header: { padding: '1.5rem 2rem', borderBottom: '1px solid var(--divider-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--glass-bg-subtle)' },
    avatarMini: { width: '45px', height: '45px', borderRadius: '14px', background: 'linear-gradient(135deg, #10b981, #059669)', color: '#fff', fontSize: '1.2rem', fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center' },
    headerActions: { display: 'flex', alignItems: 'center', gap: '1rem' },
    closeBtn: { background: 'var(--surface-pill)', border: '1px solid var(--glass-border-subtle)', color: 'var(--text-muted)', width: '36px', height: '36px', borderRadius: '10px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' },
    printBtn: { background: 'var(--surface-pill)', border: '1px solid var(--glass-border-subtle)', color: 'var(--color-primary)', padding: '8px 16px', borderRadius: '10px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.85rem', fontWeight: 600 },

    contentGrid: { display: 'grid', gridTemplateColumns: '275px 1fr', flex: 1, minHeight: 0 },
    sideCol: { padding: '1.25rem', borderRight: '1px solid var(--divider-color)', display: 'flex', flexDirection: 'column', gap: '1rem' },
    infoCard: { background: 'var(--glass-bg-subtle)', border: '1px solid var(--glass-border-subtle)', borderRadius: '18px', padding: '1.1rem' },
    cardTitle: { margin: '0 0 0.85rem 0', color: 'var(--text-muted)', fontSize: '0.82rem', textTransform: 'uppercase', letterSpacing: '1px' },
    vitalsGrid: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' },
    divider: { height: '1px', background: 'var(--divider-color)', margin: '1rem 0' },
    contactList: { display: 'flex', flexDirection: 'column', gap: '0.85rem' },

    mainCol: { display: 'flex', flexDirection: 'column', minWidth: 0 },
    tabsBar: { padding: '0.75rem 1.25rem', display: 'flex', gap: '0.75rem', background: 'var(--glass-bg-subtle)', borderBottom: '1px solid var(--divider-color)' },
    tabItem: { background: 'transparent', border: 'none', color: 'var(--text-muted)', padding: '6px 14px', borderRadius: '10px', cursor: 'pointer', fontSize: '0.85rem', fontWeight: 600, transition: '0.2s' },
    tabItemActive: { background: 'rgba(16, 185, 129, 0.14)', color: '#10b981' },
    tabScroll: { flex: 1, overflowY: 'auto', padding: '1.25rem' },

    sectionTitle: { margin: '0 0 2rem 0', fontSize: '1.2rem', fontWeight: 700, color: 'var(--text-primary)' },
    timeline: { position: 'relative', paddingLeft: '2rem', borderLeft: '2px solid var(--divider-color)', marginLeft: '8px' },
    timelineEntry: { position: 'relative', marginBottom: '2rem' },
    entryPoint: { position: 'absolute', left: '-37px', top: '10px', width: '12px', height: '12px', borderRadius: '50%', background: '#10b981', border: '4px solid var(--bg-canvas)' },
    entryContent: { background: 'var(--glass-bg-subtle)', padding: '1.5rem', borderRadius: '20px', border: '1px solid var(--glass-border-subtle)' },
    entryHeader: { display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' },
    entryType: { color: '#10b981', fontWeight: 800, fontSize: '0.75rem', textTransform: 'uppercase' },
    entryDate: { color: 'var(--text-muted)', fontSize: '0.8rem' },
    entryBody: { fontWeight: 600, fontSize: '1rem', color: 'var(--text-primary)' },
    entryFooter: { marginTop: '10px', color: 'var(--text-muted)', fontSize: '0.8rem' },

    listStack: { display: 'flex', flexDirection: 'column', gap: '1rem' },
    prescriptionCard: { background: 'var(--surface-pill)', borderRadius: '20px', padding: '1.5rem', border: '1px solid var(--glass-border-subtle)' },
    cardHead: { display: 'flex', justifyContent: 'space-between', marginBottom: '1rem', borderBottom: '1px solid var(--divider-color)', paddingBottom: '0.75rem' },
    medList: { display: 'flex', flexDirection: 'column', gap: '8px' },
    medRow: { display: 'grid', gridTemplateColumns: '20px 2fr 1fr 1fr', gap: '15px', alignItems: 'center', fontSize: '0.9rem' },

    billItem: { background: 'var(--glass-bg-subtle)', border: '1px solid var(--glass-border-subtle)', padding: '1.25rem', borderRadius: '20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' },
    billMain: { display: 'flex', gap: '1rem', alignItems: 'center' },
    billIcon: { width: '40px', height: '40px', borderRadius: '12px', background: 'var(--surface-pill)', color: 'var(--color-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center' },
    billAmount: { textAlign: 'right' },

    historyItem: { background: 'var(--glass-bg-subtle)', padding: '1.5rem', borderRadius: '20px', border: '1px solid var(--glass-border-subtle)' },
    historyHead: { display: 'flex', justifyContent: 'space-between', marginBottom: '0.75rem' },
    historyText: { fontSize: '0.95rem', color: 'var(--text-secondary)', lineHeight: '1.6' },
    historyFoot: { marginTop: '1rem', color: 'var(--text-muted)', fontSize: '0.75rem' },
    emptyText: { textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }
};

export default PatientDetailsView;
