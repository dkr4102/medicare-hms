const admin = require('firebase-admin');
const serviceAccount = require('./serviceAccountKey.json');

if (!admin.apps.length) {
    admin.initializeApp({
        credential: admin.credential.cert(serviceAccount)
    });
}
const db = admin.firestore();

async function addMedicine() {
    const medicine = {
        name: 'Dolo 650',
        category: 'Analgesic',
        stock: 100,
        price: 2,
        expiry: '2026-10-31',
        supplier: 'Micro Labs',
        minLevel: 20,
        status: 'In Stock',
        hospitalId: '1770739315832', // Backend field
        tenantId: '1770739315832',   // Frontend field
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
        lastUpdated: new Date().toISOString()
    };

    try {
        const res = await db.collection('inventory').add(medicine);
        console.log('✅ Medicine Added Successfully! ID:', res.id);

        // Log activity
        await db.collection('logs').add({
            id: Date.now().toString(),
            time: new Date().toLocaleTimeString(),
            text: `Inventory Update: Added Dolo 650 to Hospital 1770739315832`,
            timestamp: admin.firestore.FieldValue.serverTimestamp()
        });
    } catch (e) {
        console.error('❌ Error adding medicine:', e);
    }
}

addMedicine();
