const admin = require('firebase-admin');
const serviceAccount = require('./serviceAccountKey.json');

if (!admin.apps.length) {
    admin.initializeApp({
        credential: admin.credential.cert(serviceAccount)
    });
}
const db = admin.firestore();

async function run() {
    try {
        const hSnap = await db.collection('hospitals').get();
        console.log('--- Hospitals ---');
        hSnap.forEach(doc => console.log(doc.id, doc.data().name));

        const uSnap = await db.collection('users').where('role', '==', 'pharmacy').get();
        console.log('--- Pharmacy Users ---');
        uSnap.forEach(doc => console.log(doc.id, doc.data().name, 'HospitalID:', doc.data().hospitalId));
    } catch (e) {
        console.error(e);
    }
}
run();
