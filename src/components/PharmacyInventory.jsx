import React, { useState } from 'react';
import { Package, Plus, Minus, AlertCircle, X, Save } from 'lucide-react';
import { dbService } from '../services/db_service';
import Toast from './Toast';

const PharmacyInventory = ({ inventory = [] }) => {
    const [showModal, setShowModal] = useState(false);
    const [toast, setToast] = useState(null);
    const [formData, setFormData] = useState({
        name: '',
        category: '',
        stock: '',
        price: '',
        expiry: '',
        supplier: ''
    });

    const handleAddItem = async (e) => {
        e.preventDefault();
        try {
            await dbService.addInventoryItem({
                ...formData,
                stock: parseInt(formData.stock),
                price: parseFloat(formData.price),
                status: parseInt(formData.stock) < 10 ? 'Low Stock' : 'In Stock'
            });
            setShowModal(false);
            setFormData({ name: '', category: '', stock: '', price: '', expiry: '', supplier: '' });
            setToast({ message: 'Medicine added successfully!', type: 'success' });
        } catch (err) {
            setToast({ message: 'Error adding item: ' + err.message, type: 'error' });
        }
    };

    const adjustStock = async (id, currentStock, delta) => {
        try {
            const newStock = Math.max(0, currentStock + delta);
            await dbService.updateInventoryStock(id, delta);
            // The listener in Dashboard will update the UI
        } catch (err) {
            setToast({ message: 'Update failed', type: 'error' });
        }
    };

    const lowStockCount = inventory.filter(i => i.stock < 10).length;

    return (
        <div className="pharmacy-dashboard-container">
            <header className="dashboard-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                    <h1 className="logo-text">Medicine Inventory</h1>
                    <p style={{ color: '#94a3b8' }}>Manage stock levels and receive alerts</p>
                </div>
                <button
                    onClick={() => setShowModal(true)}
                    className="btn-action btn-approve"
                    style={{ background: '#f59e0b', padding: '12px 20px', display: 'flex', alignItems: 'center', gap: '8px' }}
                >
                    <Plus size={18} /> Add New Item
                </button>
            </header>

            <div className="table-container">
                <table className="hms-table">
                    <thead>
                        <tr>
                            <th>Medicine Name</th>
                            <th>Category</th>
                            <th>In Stock</th>
                            <th>Unit Price</th>
                            <th>Status</th>
                            <th>Adjust</th>
                        </tr>
                    </thead>
                    <tbody>
                        {inventory.map(item => (
                            <tr key={item.id}>
                                <td style={{ fontWeight: 700 }}>{item.name}</td>
                                <td>{item.category}</td>
                                <td>{item.stock} Units</td>
                                <td>${item.price}</td>
                                <td>
                                    <span className={`stock-badge ${item.stock < 10 ? 'stock-low' : 'stock-ok'}`}>
                                        {item.stock < 10 ? 'LOW STOCK' : 'IN STOCK'}
                                    </span>
                                </td>
                                <td>
                                    <div style={{ display: 'flex', gap: '8px' }}>
                                        <button
                                            onClick={() => adjustStock(item.id, item.stock, 1)}
                                            style={{ background: 'var(--surface-pill)', border: '1px solid var(--glass-border-subtle)', color: 'var(--text-primary)', padding: '5px', borderRadius: '6px', cursor: 'pointer' }}
                                        >
                                            <Plus size={14} />
                                        </button>
                                        <button
                                            onClick={() => adjustStock(item.id, item.stock, -1)}
                                            style={{ background: 'var(--surface-pill)', border: '1px solid var(--glass-border-subtle)', color: 'var(--text-primary)', padding: '5px', borderRadius: '6px', cursor: 'pointer' }}
                                        >
                                            <Minus size={14} />
                                        </button>
                                    </div>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
                {inventory.length === 0 && (
                    <div style={{ padding: '5rem', textAlign: 'center', color: '#94a3b8' }}>
                        <Package size={48} style={{ marginBottom: '1rem', opacity: 0.2 }} />
                        <p>Inventory database is empty</p>
                    </div>
                )}
            </div>

            {lowStockCount > 0 && (
                <div style={{ marginTop: '2rem', background: 'rgba(239, 68, 68, 0.05)', border: '1px solid rgba(239, 68, 68, 0.1)', padding: '1rem', borderRadius: '16px', display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <AlertCircle color="#ef4444" size={20} />
                    <p style={{ color: '#ef4444', margin: 0, fontSize: '0.9rem' }}>{lowStockCount} items are below critical stock levels. Reordering recommended.</p>
                </div>
            )}

            {/* Add Item Modal */}
            {showModal && (
                <div className="modal-overlay" style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'var(--glass-overlay)', backdropFilter: 'blur(8px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
                    <div className="modal-content" style={{ background: 'var(--glass-modal)', backdropFilter: 'var(--glass-blur)', WebkitBackdropFilter: 'var(--glass-blur)', padding: '2rem', borderRadius: '26px', width: '90%', maxWidth: '500px', border: '1px solid var(--glass-border-subtle)', boxShadow: 'var(--glass-highlight), var(--glass-shadow)' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: '1.5rem' }}>
                            <div>
                                <h2 style={{ margin: 0 }}>Add New Medicine Item</h2>
                                <p style={{ color: '#94a3b8', fontSize: '0.9rem' }}>Fill in the details to add to inventory.</p>
                            </div>
                            <button onClick={() => setShowModal(false)} style={{ background: 'transparent', border: 'none', color: '#94a3b8', cursor: 'pointer' }}>
                                <X size={24} />
                            </button>
                        </div>

                        <form onSubmit={handleAddItem} style={{ display: 'grid', gap: '1.2rem' }}>
                            <div className="form-group">
                                <label style={{ display: 'block', color: '#94a3b8', fontSize: '0.85rem', marginBottom: '6px' }}>Medicine Name *</label>
                                <input
                                    type="text" required className="hms-input" placeholder="e.g. Amoxicillin"
                                    value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })}
                                />
                            </div>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                                <div className="form-group">
                                    <label style={{ display: 'block', color: '#94a3b8', fontSize: '0.85rem', marginBottom: '6px' }}>Category *</label>
                                    <input
                                        type="text" required className="hms-input" placeholder="e.g. Antibiotic"
                                        value={formData.category} onChange={e => setFormData({ ...formData, category: e.target.value })}
                                    />
                                </div>
                                <div className="form-group">
                                    <label style={{ display: 'block', color: '#94a3b8', fontSize: '0.85rem', marginBottom: '6px' }}>Quantity *</label>
                                    <input
                                        type="number" required className="hms-input" placeholder="0"
                                        value={formData.stock} onChange={e => setFormData({ ...formData, stock: e.target.value })}
                                    />
                                </div>
                            </div>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                                <div className="form-group">
                                    <label style={{ display: 'block', color: '#94a3b8', fontSize: '0.85rem', marginBottom: '6px' }}>Unit Price ($) *</label>
                                    <input
                                        type="number" step="0.01" required className="hms-input" placeholder="0.00"
                                        value={formData.price} onChange={e => setFormData({ ...formData, price: e.target.value })}
                                    />
                                </div>
                                <div className="form-group">
                                    <label style={{ display: 'block', color: '#94a3b8', fontSize: '0.85rem', marginBottom: '6px' }}>Expiry Date</label>
                                    <input
                                        type="date" className="hms-input"
                                        value={formData.expiry} onChange={e => setFormData({ ...formData, expiry: e.target.value })}
                                    />
                                </div>
                            </div>
                            <div className="form-group">
                                <label style={{ display: 'block', color: '#94a3b8', fontSize: '0.85rem', marginBottom: '6px' }}>Supplier</label>
                                <input
                                    type="text" className="hms-input" placeholder="Supplier name"
                                    value={formData.supplier} onChange={e => setFormData({ ...formData, supplier: e.target.value })}
                                />
                            </div>

                            <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem' }}>
                                <button type="button" onClick={() => setShowModal(false)} className="btn-secondary" style={{ flex: 1 }}>Cancel</button>
                                <button type="submit" className="btn-primary" style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
                                    <Save size={18} /> Save Item
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
        </div>
    );
};

export default PharmacyInventory;
