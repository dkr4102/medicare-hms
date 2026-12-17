import React, { useState, useEffect } from 'react';
import { CreditCard, Receipt, Plus, Search, Trash2, Printer, Save, X } from 'lucide-react';
import { dbService } from '../services/db_service';
import Toast from './Toast';
import { generatePharmacyInvoicePdf } from '../utils/invoicePdf';

const PharmacyBilling = ({ bills = [], inventory = [] }) => {
    const [view, setView] = useState('list'); // 'list' or 'create'
    const [toast, setToast] = useState(null);
    const [billItems, setBillItems] = useState([]);
    const [patientInfo, setPatientInfo] = useState({
        name: '',
        mobile: '',
        doctor: '',
        prescriptionId: ''
    });
    const [searchQuery, setSearchQuery] = useState('');
    const [foundPatientId, setFoundPatientId] = useState(null);

    // Calculations
    const subTotal = billItems.reduce((acc, item) => acc + (item.qty * item.price), 0);
    const totalDiscount = billItems.reduce((acc, item) => acc + (item.qty * item.price * (item.discount / 100)), 0);
    const totalGST = billItems.reduce((acc, item) => acc + (item.qty * item.price * (item.gst / 100)), 0);
    const grandTotal = subTotal - totalDiscount + totalGST;

    useEffect(() => {
        const lookupPatient = async () => {
            const mobile = patientInfo.mobile.trim();
            // Trigger lookup for 10 digits OR 11 digits with leading 0
            if (mobile.length === 10 || (mobile.length === 11 && mobile.startsWith('0'))) {
                const patient = await dbService.findPatientByMobile(mobile);
                if (patient) {
                    setPatientInfo(prev => ({ ...prev, name: patient.name }));
                    setFoundPatientId(patient.id);
                    setToast({ message: `Patient Linked: ${patient.name}`, type: 'success' });
                } else {
                    setFoundPatientId(null);
                }
            } else {
                setFoundPatientId(null);
            }
        };
        lookupPatient();
    }, [patientInfo.mobile]);



    const addItem = (medicine) => {
        if (!medicine) return;
        const exists = billItems.find(i => i.id === medicine.id);
        if (exists) {
            setToast({ message: 'Item already added. Adjust quantity in table.', type: 'info' });
            return;
        }

        setBillItems([...billItems, {
            id: medicine.id,
            name: medicine.name,
            price: medicine.price,
            stock: medicine.stock,
            qty: 1,
            discount: 0,
            gst: 5
        }]);
        setSearchQuery('');
    };

    const updateItem = (id, field, value) => {
        setBillItems(billItems.map(item => {
            if (item.id === id) {
                const updated = { ...item, [field]: value };
                if (field === 'qty' && value > item.stock) {
                    setToast({ message: `Only ${item.stock} units available for ${item.name}`, type: 'error' });
                    return item;
                }
                return updated;
            }
            return item;
        }));
    };

    const removeItem = (id) => {
        setBillItems(billItems.filter(item => item.id !== id));
    };

    const handlePrint = (bill) => {
        generatePharmacyInvoicePdf(bill, { copyLabel: 'Official Pharmacy Receipt' });
    };

    const handleGenerateBill = async () => {
        if (!patientInfo.name || billItems.length === 0) {
            setToast({ message: 'Patient name and at least one item required', type: 'error' });
            return;
        }

        try {
            // STRICT VALIDATION: Bill MUST be linked to a registered patient for Portal Sync
            if (!foundPatientId) {
                setToast({ message: 'Select valid patient before billing (Must be registered in system)', type: 'error' });
                return;
            }

            const linkedPatientId = foundPatientId;

            const billData = {
                patientId: linkedPatientId,
                patientName: patientInfo.name,
                patientMobile: patientInfo.mobile,
                doctorName: patientInfo.doctor,
                prescriptionId: patientInfo.prescriptionId,
                items: billItems,
                subTotal,
                totalDiscount,
                totalGST,
                totalAmount: grandTotal,
                paymentMode: 'Cash',
                status: 'Paid',
                itemCount: billItems.length,
                billingDate: new Date().toLocaleDateString()
            };

            const docRef = await dbService.createPharmacyBill(billData);
            setToast({ message: linkedPatientId ? 'Bill Generated & Synced to Patient Portal!' : 'Bill Generated Successfully!', type: 'success' });

            // Trigger PDF Download with the new ID
            handlePrint({ ...billData, id: docRef.id });

            setTimeout(() => {
                resetBill();
                setView('list');
            }, 1000);
        } catch (err) {
            setToast({ message: 'Error generating bill: ' + err.message, type: 'error' });
        }
    };

    const resetBill = () => {
        setBillItems([]);
        setPatientInfo({ name: '', mobile: '', doctor: '', prescriptionId: '' });
    };

    const filteredInventory = inventory.filter(i =>
        i.name.toLowerCase().includes(searchQuery.toLowerCase()) && i.stock > 0
    );

    return (
        <div className="pharmacy-dashboard-container">
            <header className="dashboard-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '20px', flexWrap: 'wrap', marginBottom: '2.5rem' }}>
                <div style={{ flex: 1, minWidth: '300px' }}>
                    <h1 className="logo-text">Pharmacy Billing</h1>
                    <p style={{ color: '#94a3b8' }}>Professional counter-style billing unit</p>
                </div>
                {view === 'list' ? (
                    <button onClick={() => setView('create')} className="btn-action btn-approve" style={{ background: '#3b82f6', padding: '12px 20px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <Plus size={18} /> Create New Bill
                    </button>
                ) : (
                    <button onClick={() => setView('list')} className="btn-secondary" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <X size={18} /> Cancel Billing
                    </button>
                )}
            </header>

            {view === 'list' ? (
                <div className="table-container">
                    <div className="table-header">
                        <h3 style={{ margin: 0 }}>Recent Billing Records</h3>
                    </div>
                    {bills.length > 0 ? (
                        <table className="hms-table">
                            <thead>
                                <tr>
                                    <th>Bill ID</th>
                                    <th>Date</th>
                                    <th>Patient</th>
                                    <th>Total Amount</th>
                                    <th>Method</th>
                                    <th>Invoice</th>
                                </tr>
                            </thead>
                            <tbody>
                                {bills.map(bill => (
                                    <tr key={bill.id}>
                                        <td>#RX-{bill.id.substring(0, 6).toUpperCase()}</td>
                                        <td>{bill.createdAt ? (typeof bill.createdAt === 'string' ? new Date(bill.createdAt).toLocaleDateString() : (bill.createdAt?.toDate?.().toLocaleDateString() || '--')) : '--'}</td>
                                        <td>
                                            <div style={{ fontWeight: 600 }}>{bill.patientName}</div>
                                            <div style={{ fontSize: '0.8rem', color: '#94a3b8' }}>{bill.patientMobile}</div>
                                        </td>
                                        <td style={{ fontWeight: 700, color: '#10b981' }}>Rs.{bill.totalAmount?.toLocaleString()}</td>
                                        <td><span className="badge badge-approved">Cash</span></td>
                                        <td>
                                            <button onClick={() => handlePrint(bill)} className="btn-action" style={{ background: 'rgba(245, 158, 11, 0.1)', border: '1px solid #f59e0b', color: '#f59e0b', padding: '6px 12px' }}>
                                                <Printer size={14} style={{ marginRight: '4px' }} /> PDF
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    ) : (
                        <div style={{ padding: '5rem', textAlign: 'center', color: '#94a3b8' }}>
                            <CreditCard size={64} style={{ marginBottom: '1.5rem', opacity: 0.1 }} />
                            <p>No billing records found</p>
                        </div>
                    )}
                </div>
            ) : (
                <div className="billing-counter-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: '2rem' }}>
                    <div className="billing-main-panel">
                        <div className="panel-card" style={{ marginBottom: '1.5rem' }}>
                            <h3 style={{ marginBottom: '1.2rem', display: 'flex', alignItems: 'center', gap: '10px' }}>
                                <Receipt size={20} color="#3b82f6" /> Patient Information
                            </h3>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.2rem' }}>
                                <div className="form-group">
                                    <label style={{ display: 'block', color: '#94a3b8', fontSize: '0.85rem', marginBottom: '6px' }}>Patient Name *</label>
                                    <input
                                        type="text" className="hms-input" placeholder="Full Name"
                                        value={patientInfo.name} onChange={e => setPatientInfo({ ...patientInfo, name: e.target.value })}
                                    />
                                </div>
                                <div className="form-group">
                                    <label style={{ display: 'block', color: '#94a3b8', fontSize: '0.85rem', marginBottom: '6px' }}>Mobile No</label>
                                    <input
                                        type="text" className="hms-input" placeholder="10 Digit Mobile"
                                        value={patientInfo.mobile} onChange={e => setPatientInfo({ ...patientInfo, mobile: e.target.value })}
                                    />
                                </div>
                                <div className="form-group">
                                    <label style={{ display: 'block', color: '#94a3b8', fontSize: '0.85rem', marginBottom: '6px' }}>Referrer Doctor</label>
                                    <input
                                        type="text" className="hms-input" placeholder="Dr. Name"
                                        value={patientInfo.doctor} onChange={e => setPatientInfo({ ...patientInfo, doctor: e.target.value })}
                                    />
                                </div>
                                <div className="form-group">
                                    <label style={{ display: 'block', color: '#94a3b8', fontSize: '0.85rem', marginBottom: '6px' }}>Prescription ID</label>
                                    <input
                                        type="text" className="hms-input" placeholder="Optional"
                                        value={patientInfo.prescriptionId} onChange={e => setPatientInfo({ ...patientInfo, prescriptionId: e.target.value })}
                                    />
                                </div>
                            </div>
                        </div>

                        <div className="panel-card">
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                                <h3 style={{ margin: 0 }}>Medicine Search</h3>
                                <div style={{ position: 'relative', width: '300px' }}>
                                    <Search size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
                                    <input
                                        type="text" className="hms-input" style={{ paddingLeft: '35px' }} placeholder="Type medicine name..."
                                        value={searchQuery} onChange={e => setSearchQuery(e.target.value)}
                                    />
                                    {searchQuery && (
                                        <div style={{ position: 'absolute', top: '100%', left: 0, right: 0, background: 'var(--glass-dropdown)', backdropFilter: 'var(--glass-blur)', border: '1px solid var(--glass-border-subtle)', borderRadius: '14px', marginTop: '6px', zIndex: 10, maxHeight: '200px', overflowY: 'auto', boxShadow: 'var(--glass-shadow)' }}>
                                            {filteredInventory.map(med => (
                                                <div
                                                    key={med.id}
                                                    onClick={() => addItem(med)}
                                                    style={{ padding: '10px 15px', cursor: 'pointer', borderBottom: '1px solid var(--divider-color)' }}
                                                >
                                                    <div style={{ fontWeight: 600 }}>{med.name}</div>
                                                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', color: '#94a3b8' }}>
                                                        <span>{med.category}</span>
                                                        <span>Stock: {med.stock} | Rs.{med.price}</span>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            </div>

                            <table className="hms-table">
                                <thead>
                                    <tr>
                                        <th>Medicine</th>
                                        <th>Price</th>
                                        <th width="80">Qty</th>
                                        <th width="80">Disc%</th>
                                        <th width="80">GST%</th>
                                        <th>Total</th>
                                        <th></th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {billItems.map(item => (
                                        <tr key={item.id}>
                                            <td>
                                                <div style={{ fontWeight: 600 }}>{item.name}</div>
                                                <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>Stock: {item.stock}</div>
                                            </td>
                                            <td>Rs.{item.price}</td>
                                            <td><input type="number" className="hms-input" style={{ padding: '5px' }} value={item.qty} onChange={e => updateItem(item.id, 'qty', parseInt(e.target.value) || 0)} /></td>
                                            <td><input type="number" className="hms-input" style={{ padding: '5px' }} value={item.discount} onChange={e => updateItem(item.id, 'discount', parseInt(e.target.value) || 0)} /></td>
                                            <td><input type="number" className="hms-input" style={{ padding: '5px' }} value={item.gst} onChange={e => updateItem(item.id, 'gst', parseInt(e.target.value) || 0)} /></td>
                                            <td style={{ fontWeight: 600 }}>Rs.{(item.qty * item.price * (1 - item.discount / 100) * (1 + item.gst / 100)).toFixed(2)}</td>
                                            <td><button onClick={() => removeItem(item.id)} style={{ background: 'transparent', border: 'none', color: '#ef4444' }}><Trash2 size={16} /></button></td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    <div className="billing-summary-panel">
                        <div className="panel-card" style={{ height: 'fit-content', position: 'sticky', top: '2.5rem' }}>
                            <h3 style={{ marginBottom: '1.5rem' }}>Summary</h3>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', color: '#94a3b8' }}><span>Sub Total</span><span>Rs.{subTotal.toFixed(2)}</span></div>
                                <div style={{ display: 'flex', justifyContent: 'space-between', color: '#ef4444' }}><span>Discount</span><span>- Rs.{totalDiscount.toFixed(2)}</span></div>
                                <div style={{ display: 'flex', justifyContent: 'space-between', color: '#3b82f6' }}><span>GST</span><span>+ Rs.{totalGST.toFixed(2)}</span></div>
                                <hr style={{ border: 'none', borderTop: '1px solid var(--divider-color)' }} />
                                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '1.3rem', fontWeight: 800, color: '#10b981' }}><span>Grand Total</span><span>Rs.{grandTotal.toFixed(2)}</span></div>
                            </div>

                            <div style={{ marginTop: '2rem' }}>
                                <label style={{ display: 'block', color: '#94a3b8', fontSize: '0.85rem', marginBottom: '10px' }}>Payment Mode</label>
                                <div style={{ padding: '12px', textAlign: 'center', borderRadius: '10px', border: '1px solid #3b82f6', background: 'rgba(59, 130, 246, 0.1)', color: '#3b82f6', fontWeight: 800 }}>CASH ONLY</div>
                            </div>

                            <div style={{ marginTop: '2rem', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                                <button onClick={handleGenerateBill} className="btn-primary" style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px' }}><Save size={18} /> GENERATE & PRINT</button>
                                <button className="btn-secondary" onClick={resetBill} style={{ width: '100%', color: '#94a3b8' }}>Reset Form</button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
            {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
        </div>
    );
};

export default PharmacyBilling;
