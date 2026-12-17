const admin = require('firebase-admin');
const serviceAccount = require('./serviceAccountKey.json');

if (!admin.apps.length) {
    admin.initializeApp({
        credential: admin.credential.cert(serviceAccount)
    });
}
const db = admin.firestore();

async function debugLogin() {
    const email = 'admin@hms.com';
    const password = 'Admin@123';

    console.log(`Debugging login for: ${email}`);

    // 1. Try to find by email only
    const emailSnapshot = await db.collection('users').where('email', '==', email).get();
    console.log(`Users found with email '${email}': ${emailSnapshot.size}`);

    if (!emailSnapshot.empty) {
        const user = emailSnapshot.docs[0].data();
        console.log('User data found:', JSON.stringify(user, null, 2));
        console.log(`Password match: ${user.password === password}`);
        console.log(`Role: ${user.role}`);
    } else {
        console.log('No user found with that email.');
    }

    // 2. Try the exact query used in server.js
    const fullSnapshot = await db.collection('users')
        .where('email', '==', email)
        .where('password', '==', password)
        .get();

    console.log(`Full query matches: ${fullSnapshot.size}`);
}

debugLogin();
