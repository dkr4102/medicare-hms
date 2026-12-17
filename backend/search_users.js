const admin = require('firebase-admin');

// Initialize with a mock or local config if possible, 
// but usually we rely on GOOGLE_APPLICATION_CREDENTIALS or just the app settings
// Since I don't have the service account key file, I'll try to find if there's one.

async function search() {
    try {
        // Try to initialize without explicit key first
        admin.initializeApp({
            projectId: 'hospital-db2008'
        });
        const db = admin.firestore();

        console.log('Searching for Pharmacy Users...');
        const usersSnap = await db.collection('hospital_users').where('role', '==', 'pharmacy').get();
        if (usersSnap.empty) {
            console.log('No pharmacy users found in hospital_users. Searching in users...');
            const usersSnap2 = await db.collection('users').where('role', '==', 'pharmacy').get();
            usersSnap2.forEach(doc => {
                console.log('User:', doc.id, 'HospitalId:', doc.data().hospitalId);
            });
        } else {
            usersSnap.forEach(doc => {
                console.log('User:', doc.id, 'HospitalId:', doc.data().hospitalId);
            });
        }
    } catch (e) {
        console.error('Error:', e);
    }
}

search();
