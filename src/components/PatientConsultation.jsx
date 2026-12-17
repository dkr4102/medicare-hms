import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    Video, Mic, MessageSquare, Paperclip, Send, Activity,
    ArrowLeft, Calendar, Clock, User, FileText, Download,
    Upload, Stethoscope, Phone
} from 'lucide-react';

const PatientConsultation = () => {
    const navigate = useNavigate();
    const [messages, setMessages] = useState([
        { id: 1, sender: 'doctor', text: 'Hello! I am Dr. Sarah Wilson. How can I help you today?', time: '10:30 AM' }
    ]);
    const [input, setInput] = useState('');
    const chatEndRef = useRef(null);

    const scrollToBottom = () => {
        chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    const handleSend = () => {
        if (!input.trim()) return;
        const newMsg = { id: Date.now(), sender: 'patient', text: input, time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) };
        setMessages([...messages, newMsg]);
        setInput('');

        // Mock Doctor Reply
        setTimeout(() => {
            setMessages(prev => [...prev, {
                id: Date.now() + 1,
                sender: 'doctor',
                text: 'I see. Please describe your symptoms in more detail.',
                time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
            }]);
        }, 1500);
    };

    return (
        <div style={styles.container}>
            {/* Header */}
            <header style={styles.header}>
                <div style={styles.headerLeft} onClick={() => navigate(-1)}>
                    <button style={styles.backBtn}><ArrowLeft size={20} /></button>
                    <div style={styles.logoBox}><Activity size={24} color="#06b6d4" /></div>
                    <span style={styles.headerTitle}>Patient Consultation</span>
                </div>
                <div style={styles.headerRight}>
                    <div style={styles.statusBadge}>
                        <span style={styles.statusDot}></span> Live Session
                    </div>
                </div>
            </header>

            {/* Main Glass Card */}
            <div style={styles.glassCard}>
                <div style={styles.grid}>

                    {/* Left Panel: Info & Tools */}
                    <div style={styles.leftPanel}>

                        {/* Patient & Doctor Strip */}
                        <div style={styles.infoStrip}>
                            <div style={styles.profileGroup}>
                                <div style={styles.avatar}>JD</div>
                                <div>
                                    <h3 style={styles.profileName}>John Doe</h3>
                                    <span style={styles.profileMeta}>ID: #PT-1002 • 34 Yrs</span>
                                </div>
                            </div>
                            <div style={styles.dividerVertical}></div>
                            <div style={styles.profileGroup}>
                                <div style={styles.avatarDoc}><Stethoscope size={20} /></div>
                                <div>
                                    <h3 style={styles.profileName}>Dr. Sarah Wilson</h3>
                                    <span style={styles.profileMeta}>Cardiology Dept.</span>
                                </div>
                            </div>
                        </div>

                        {/* Appointment Card with Video Action */}
                        <div style={styles.apptCard}>
                            <div style={styles.apptDetails}>
                                <div style={styles.apptRow}><Calendar size={16} color="#06b6d4" /> <span>Today, Feb 10, 2026</span></div>
                                <div style={styles.apptRow}><Clock size={16} color="#06b6d4" /> <span>10:30 AM - 11:00 AM</span></div>
                            </div>
                            <button style={styles.videoBtn} onClick={() => alert('Starting secure video connection...')}>
                                <Video size={20} /> Start Video Call
                            </button>
                        </div>

                        {/* Symptoms Input */}
                        <div style={styles.section}>
                            <h4 style={styles.sectionTitle}>Current Symptoms</h4>
                            <textarea style={styles.textarea} placeholder="Describe what you are feeling..." rows="4"></textarea>
                        </div>

                        {/* Prescriptions & Reports */}
                        <div style={styles.bottomGrid}>
                            <div style={styles.miniCard}>
                                <div style={styles.miniCardHeader}>
                                    <FileText size={18} color="#06b6d4" />
                                    <span>Prescriptions</span>
                                </div>
                                <div style={styles.downloadBox}>
                                    <div style={{ fontSize: '0.85rem' }}>Rx_Feb10.pdf</div>
                                    <button style={styles.iconBtn}><Download size={16} /></button>
                                </div>
                            </div>

                            <div style={styles.miniCard}>
                                <div style={styles.miniCardHeader}>
                                    <Upload size={18} color="#06b6d4" />
                                    <span>Upload Reports</span>
                                </div>
                                <label style={styles.uploadBox}>
                                    <input type="file" style={{ display: 'none' }} onChange={() => alert('File uploaded!')} />
                                    <span style={{ fontSize: '0.85rem', color: '#94a3b8' }}>Click to upload</span>
                                    <Paperclip size={16} color="#64748b" />
                                </label>
                            </div>
                        </div>

                    </div>

                    {/* Right Panel: Chat */}
                    <div style={styles.rightPanel}>
                        <div style={styles.chatHeader}>
                            <span style={{ fontWeight: '600' }}>Chat with Doctor</span>
                            <Phone size={18} color="#94a3b8" style={{ cursor: 'pointer' }} />
                        </div>

                        <div style={styles.chatBody}>
                            {messages.map(msg => (
                                <div key={msg.id} style={msg.sender === 'patient' ? styles.msgRowSelf : styles.msgRowOther}>
                                    <div style={msg.sender === 'patient' ? styles.msgBubbleSelf : styles.msgBubbleOther}>
                                        {msg.text}
                                    </div>
                                    <span style={styles.msgTime}>{msg.time}</span>
                                </div>
                            ))}
                            <div ref={chatEndRef}></div>
                        </div>

                        <div style={styles.chatInputArea}>
                            <button style={styles.attachBtn}><Paperclip size={20} /></button>
                            <input
                                style={styles.chatInput}
                                placeholder="Type a message..."
                                value={input}
                                onChange={e => setInput(e.target.value)}
                                onKeyPress={e => e.key === 'Enter' && handleSend()}
                            />
                            <button style={styles.sendBtn} onClick={handleSend}><Send size={20} /></button>
                        </div>
                    </div>

                </div>
            </div>
        </div>
    );
};

const styles = {
    container: {
        minHeight: 'calc(100vh - 90px)',
        background: 'transparent',
        color: 'var(--text-primary)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        padding: '1.5rem 2rem'
    },
    header: {
        width: '100%',
        maxWidth: '1200px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: '1.5rem',
        padding: '0 0.5rem'
    },
    headerLeft: { display: 'flex', alignItems: 'center', gap: '1rem', cursor: 'pointer' },
    backBtn: { background: 'var(--glass-bg)', border: '1px solid var(--glass-border-subtle)', color: 'var(--text-primary)', padding: '8px', borderRadius: '50%', cursor: 'pointer', display: 'flex' },
    logoBox: { background: 'var(--surface-pill)', padding: '6px', borderRadius: '8px' },
    headerTitle: { fontSize: '1.25rem', fontWeight: 'bold', letterSpacing: '0.5px', color: 'var(--text-primary)' },
    statusBadge: { background: 'rgba(16, 185, 129, 0.14)', color: '#10b981', padding: '6px 16px', borderRadius: '20px', fontSize: '0.85rem', fontWeight: '600', display: 'flex', alignItems: 'center', gap: '8px' },
    statusDot: { width: '8px', height: '8px', background: '#10b981', borderRadius: '50%', boxShadow: '0 0 8px #10b981' },

    glassCard: {
        width: '100%',
        maxWidth: '1200px',
        flex: 1,
        background: 'var(--glass-bg)',
        backdropFilter: 'var(--glass-blur)',
        WebkitBackdropFilter: 'var(--glass-blur)',
        border: '1px solid var(--glass-border-subtle)',
        borderRadius: '26px',
        display: 'flex',
        overflow: 'hidden',
        boxShadow: 'var(--glass-highlight), var(--glass-shadow)'
    },
    grid: { display: 'flex', width: '100%', flexWrap: 'wrap' },

    leftPanel: { flex: 2, borderRight: '1px solid var(--divider-color)', padding: '1.25rem', display: 'flex', flexDirection: 'column', gap: '1rem', minWidth: '280px' },

    infoStrip: { display: 'flex', gap: '1.25rem', alignItems: 'center', paddingBottom: '1rem', borderBottom: '1px solid var(--divider-color)' },
    profileGroup: { display: 'flex', alignItems: 'center', gap: '0.75rem' },
    avatar: { width: '38px', height: '38px', background: 'linear-gradient(135deg, #0d9488 0%, #0284c7 100%)', borderRadius: '11px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: '700', fontSize: '0.95rem', color: '#fff' },
    avatarDoc: { width: '38px', height: '38px', background: 'var(--surface-pill)', borderRadius: '11px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--color-primary)' },
    profileName: { fontSize: '0.98rem', fontWeight: '600', marginBottom: '2px', color: 'var(--text-primary)' },
    profileMeta: { fontSize: '0.78rem', color: 'var(--text-muted)' },
    dividerVertical: { width: '1px', height: '32px', background: 'var(--divider-color)' },

    apptCard: { background: 'var(--surface-pill)', border: '1px solid var(--glass-border-subtle)', borderRadius: '14px', padding: '1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' },
    apptDetails: { display: 'flex', flexDirection: 'column', gap: '6px' },
    apptRow: { display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.88rem', color: 'var(--text-secondary)' },
    videoBtn: { background: 'linear-gradient(135deg, #0d9488, #0284c7)', color: '#fff', border: 'none', padding: '9px 16px', borderRadius: '10px', fontWeight: '600', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.88rem', transition: 'all 0.2s', boxShadow: '0 8px 20px -6px rgba(13, 148, 136, 0.45)' },

    section: { marginBottom: '1rem' },
    sectionTitle: { fontSize: '1rem', fontWeight: '600', marginBottom: '1rem', color: 'var(--text-muted)' },
    textarea: { width: '100%', background: 'var(--input-bg)', border: '1px solid var(--input-border)', borderRadius: '12px', padding: '1rem', color: 'var(--text-primary)', fontSize: '0.95rem', outline: 'none', resize: 'vertical' },

    bottomGrid: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' },
    miniCard: { background: 'var(--glass-bg-subtle)', borderRadius: '16px', padding: '1.25rem', border: '1px solid var(--glass-border-subtle)' },
    miniCardHeader: { display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '1rem', fontWeight: '600', color: 'var(--text-secondary)' },
    downloadBox: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--input-bg)', padding: '10px 14px', borderRadius: '10px', border: '1px solid var(--glass-border-subtle)' },
    uploadBox: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--input-bg)', padding: '10px 14px', borderRadius: '10px', border: '1px dashed var(--input-border)', cursor: 'pointer', transition: 'background 0.2s' },
    iconBtn: { background: 'var(--surface-pill)', border: 'none', color: 'var(--color-primary)', padding: '6px', borderRadius: '6px', cursor: 'pointer' },

    rightPanel: { flex: 1, display: 'flex', flexDirection: 'column', minWidth: '320px', background: 'var(--glass-bg-subtle)' },
    chatHeader: { padding: '1.5rem', borderBottom: '1px solid var(--divider-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' },
    chatBody: { flex: 1, padding: '1.5rem', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '1rem' },
    msgRowSelf: { display: 'flex', flexDirection: 'column', alignItems: 'flex-end' },
    msgRowOther: { display: 'flex', flexDirection: 'column', alignItems: 'flex-start' },
    msgBubbleSelf: { background: 'linear-gradient(135deg, #0d9488, #0284c7)', color: '#fff', padding: '12px 18px', borderRadius: '18px 18px 0 18px', maxWidth: '85%', fontSize: '0.95rem', fontWeight: '500' },
    msgBubbleOther: { background: 'var(--glass-bg)', border: '1px solid var(--glass-border-subtle)', color: 'var(--text-primary)', padding: '12px 18px', borderRadius: '18px 18px 18px 0', maxWidth: '85%', fontSize: '0.95rem' },
    msgTime: { fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: '6px' },

    chatInputArea: { padding: '1.25rem 1.5rem', borderTop: '1px solid var(--divider-color)', display: 'flex', gap: '10px', alignItems: 'center' },
    chatInput: { flex: 1, background: 'var(--input-bg)', border: '1px solid var(--input-border)', padding: '12px 16px', borderRadius: '24px', color: 'var(--text-primary)', outline: 'none' },
    attachBtn: { background: 'transparent', border: 'none', color: 'var(--text-muted)', padding: '8px', cursor: 'pointer' },
    sendBtn: { background: 'linear-gradient(135deg, #0d9488, #0284c7)', color: '#fff', border: 'none', padding: '10px', borderRadius: '50%', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }
};

export default PatientConsultation;
