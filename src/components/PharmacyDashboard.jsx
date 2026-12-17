import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { dbService } from '../services/db_service';
import PharmacyOverview from './PharmacyOverview';
import PharmacyPrescriptions from './PharmacyPrescriptions';
import PharmacyInventory from './PharmacyInventory';
import PharmacyBilling from './PharmacyBilling';
import Toast from './Toast';
import './PharmacyDashboard.css';

const PharmacyDashboard = ({ activeTab = 'Dashboard' }) => {
    const navigate = useNavigate();
    const { user, token } = useAuth();
    const [prescriptions, setPrescriptions] = useState([]);
    const [inventory, setInventory] = useState([]);
    const [bills, setBills] = useState([]);
    const [loading, setLoading] = useState(true);
    const [toast, setToast] = useState(null);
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
        if (user.role !== 'pharmacy') {
            navigate('/hospital-login');
            return;
        }

        setAuthChecked(true);
    }, [token, user, navigate]);

    useEffect(() => {
        if (!authChecked || !user) return;

        // 1. Listen for prescriptions
        const unsubPresc = dbService.subscribeToCollection('prescriptions', {
            hospitalId: user?.hospitalId || 'demo'
        }, (data) => {
            setPrescriptions(data);
            setLoading(false);
        });

        // 2. Listen for Inventory
        const unsubInventory = dbService.subscribeToInventory((data) => {
            setInventory(data);
        });

        // 3. Listen for Billing
        const unsubBills = dbService.subscribeToCollection('billing', {
            hospitalId: user?.hospitalId || 'demo'
        }, (data) => {
            setBills(data.filter(b => b.type === 'Pharmacy'));
        });

        return () => {
            unsubPresc();
            unsubInventory();
            unsubBills();
        };
    }, [authChecked, user]);

    if (loading) return (
        <div className="pharmacy-dashboard-container" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
            <div className="liquid-glass" style={{ padding: '1.5rem 2.25rem', animation: 'pulse 1.5s infinite' }}>
                <span style={{ color: 'var(--text-primary)', fontWeight: '700' }}>Stocking Pharmacy Inventory...</span>
            </div>
        </div>
    );

    const stats = {
        pendingPrescriptions: prescriptions.filter(p => p.status === 'Pending').length,
        lowStockItems: inventory.filter(i => i.stock < 10).length,
        todaySales: bills.reduce((acc, b) => acc + (b.totalAmount || 0), 0).toLocaleString()
    };

    return (
        <div className="pharmacy-panel-view">
            {activeTab === 'Dashboard' && <PharmacyOverview stats={stats} />}
            {activeTab === 'Prescriptions' && <PharmacyPrescriptions prescriptions={prescriptions} />}
            {activeTab === 'Inventory' && <PharmacyInventory inventory={inventory} />}
            {activeTab === 'Billing' && <PharmacyBilling bills={bills} inventory={inventory} />}

            {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
        </div>
    );
};

export default PharmacyDashboard;
