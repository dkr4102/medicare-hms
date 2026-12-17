const admin = require('firebase-admin');
const serviceAccount = require('./serviceAccountKey.json');
const { db: sqlite, DB_PATH, serializeTimestamp } = require('./db');

if (!admin.apps.length) {
    admin.initializeApp({
        credential: admin.credential.cert(serviceAccount),
    });
}

const firestore = admin.firestore();

async function migrate() {
    console.log('Migrating Firestore collections into SQLite:', DB_PATH);

    // 1. Hospitals
    const hSnap = await firestore.collection('hospitals').get();
    const insertHospital = sqlite.prepare(`
        INSERT OR REPLACE INTO hospitals (id, name, email, phone, license, address, password, status, roles_json, joinedAt)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    hSnap.forEach((doc) => {
        const d = doc.data();
        insertHospital.run(
            d.id || doc.id,
            d.name || 'Unnamed Hospital',
            d.email || null,
            d.phone || null,
            d.license || null,
            d.address || null,
            d.password || null,
            d.status || 'Active',
            JSON.stringify(d.roles || {}),
            serializeTimestamp(d.joinedAt)
        );
    });
    console.log(`- hospitals: ${hSnap.size}`);

    // 2. Users (plus hospital_users if any)
    const hospitalNames = {};
    for (const row of sqlite.prepare('SELECT id, name FROM hospitals').all()) {
        hospitalNames[row.id] = row.name;
    }

    const uSnap = await firestore.collection('users').get();
    const huSnap = await firestore.collection('hospital_users').get();
    const insertUser = sqlite.prepare(`
        INSERT OR REPLACE INTO users (
            id, hospitalId, hospitalName, name, email, password, role,
            specialization, qualification, experience, consultationFee, bio, contact,
            availability_json, joinedAt, createdAt, updatedAt
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const upsertUserDoc = (doc) => {
        const d = doc.data();
        const id = d.id || doc.id;
        insertUser.run(
            id,
            d.hospitalId || null,
            d.hospitalName || (d.hospitalId ? hospitalNames[d.hospitalId] : null) || null,
            d.name || 'Staff User',
            d.email || `${id}@hms.local`,
            d.password || null,
            d.role || 'doctor',
            d.specialization || null,
            d.qualification || null,
            d.experience || null,
            d.consultationFee ? Number(d.consultationFee) : 500,
            d.bio || null,
            d.contact || null,
            d.availability ? JSON.stringify(d.availability) : null,
            serializeTimestamp(d.joinedAt),
            serializeTimestamp(d.createdAt) || serializeTimestamp(d.joinedAt) || new Date().toISOString(),
            serializeTimestamp(d.updatedAt) || new Date().toISOString()
        );
    };

    uSnap.forEach(upsertUserDoc);
    huSnap.forEach(upsertUserDoc);
    console.log(`- users: ${uSnap.size + huSnap.size}`);

    // 3. Patients
    const pSnap = await firestore.collection('patients').get();
    const insertPatient = sqlite.prepare(`
        INSERT OR REPLACE INTO patients (
            id, hospitalId, tenantId, name, email, phone, password, role,
            age, gender, weight, height, bloodGroup, allergies, conditions,
            address, emergencyContactName, emergencyContactPhone, status,
            registeredAt, createdAt, updatedAt
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    pSnap.forEach((doc) => {
        const d = doc.data();
        insertPatient.run(
            d.id || doc.id,
            d.hospitalId || null,
            d.tenantId || d.hospitalId || null,
            d.name || 'Patient',
            d.email || null,
            d.phone || null,
            d.password || null,
            d.role || 'patient',
            d.age != null ? String(d.age) : null,
            d.gender || null,
            d.weight != null ? String(d.weight) : null,
            d.height != null ? String(d.height) : null,
            d.bloodGroup || null,
            d.allergies || null,
            d.conditions || null,
            d.address || null,
            d.emergencyContactName || null,
            d.emergencyContactPhone || null,
            d.status || null,
            serializeTimestamp(d.registeredAt),
            serializeTimestamp(d.createdAt) || serializeTimestamp(d.registeredAt) || new Date().toISOString(),
            serializeTimestamp(d.updatedAt)
        );
    });
    console.log(`- patients: ${pSnap.size}`);

    // 4. Appointments
    const aSnap = await firestore.collection('appointments').get();
    const insertAppointment = sqlite.prepare(`
        INSERT OR REPLACE INTO appointments (
            id, hospitalId, tenantId, patientId, patientName, patientPhone, mobile,
            doctorId, doctorName, doctorSpecialization, date, time, duration,
            consultType, reason, symptoms, status, notes, createdFrom,
            approvedBy, approvedAt, rejectedAt, rejectionReason, bookedAt, createdAt, updatedAt
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    aSnap.forEach((doc) => {
        const d = doc.data();
        insertAppointment.run(
            doc.id,
            d.hospitalId || d.tenantId || null,
            d.tenantId || d.hospitalId || null,
            d.patientId || null,
            d.patientName || null,
            d.patientPhone || d.mobile || null,
            d.mobile || d.patientPhone || null,
            d.doctorId || null,
            d.doctorName || null,
            d.doctorSpecialization || null,
            d.date || null,
            d.time || null,
            d.duration ? Number(d.duration) : 30,
            d.consultType || null,
            d.reason || null,
            d.symptoms || null,
            d.status || 'Pending',
            d.notes || null,
            d.createdFrom || null,
            d.approvedBy || null,
            serializeTimestamp(d.approvedAt),
            serializeTimestamp(d.rejectedAt),
            d.rejectionReason || null,
            serializeTimestamp(d.bookedAt),
            serializeTimestamp(d.createdAt) || serializeTimestamp(d.bookedAt) || new Date().toISOString(),
            serializeTimestamp(d.updatedAt)
        );
    });
    console.log(`- appointments: ${aSnap.size}`);

    // 5. Records
    const rSnap = await firestore.collection('records').get();
    const insertRecord = sqlite.prepare(`
        INSERT OR REPLACE INTO records (
            id, hospitalId, tenantId, patientId, patientName, patientMobile,
            doctorId, doctorName, appointmentId, type, diagnosis, notes, testName,
            referenceId, itemCount, totalAmount, data_json, items_json, date, createdAt
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    rSnap.forEach((doc) => {
        const d = doc.data();
        insertRecord.run(
            doc.id,
            d.hospitalId || d.tenantId || null,
            d.tenantId || d.hospitalId || null,
            d.patientId || null,
            d.patientName || null,
            d.patientMobile || null,
            d.doctorId || null,
            d.doctorName || null,
            d.appointmentId || null,
            d.type || null,
            d.diagnosis || null,
            d.notes || null,
            d.testName || null,
            d.referenceId || null,
            d.itemCount != null ? Number(d.itemCount) : null,
            d.totalAmount != null ? Number(d.totalAmount) : null,
            d.data ? JSON.stringify(d.data) : null,
            d.items ? JSON.stringify(d.items) : null,
            d.date || serializeTimestamp(d.createdAt) || new Date().toISOString(),
            serializeTimestamp(d.createdAt) || new Date().toISOString()
        );
    });
    console.log(`- records: ${rSnap.size}`);

    // 6. Prescriptions
    const rxSnap = await firestore.collection('prescriptions').get();
    const insertRx = sqlite.prepare(`
        INSERT OR REPLACE INTO prescriptions (
            id, hospitalId, tenantId, patientId, patientName, doctorId, doctorName,
            appointmentId, diagnosis, medicines_json, status, issuedAt, createdAt, updatedAt
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    rxSnap.forEach((doc) => {
        const d = doc.data();
        insertRx.run(
            doc.id,
            d.hospitalId || d.tenantId || null,
            d.tenantId || d.hospitalId || null,
            d.patientId || null,
            d.patientName || null,
            d.doctorId || null,
            d.doctorName || null,
            d.appointmentId || null,
            d.diagnosis || null,
            JSON.stringify(d.medicines || []),
            d.status || 'Pending',
            serializeTimestamp(d.issuedAt),
            serializeTimestamp(d.createdAt) || new Date().toISOString(),
            serializeTimestamp(d.updatedAt)
        );
    });
    console.log(`- prescriptions: ${rxSnap.size}`);

    // 7. Inventory
    const invSnap = await firestore.collection('inventory').get();
    const insertInv = sqlite.prepare(`
        INSERT OR REPLACE INTO inventory (
            id, hospitalId, tenantId, name, category, stock, price, expiry,
            supplier, minLevel, status, createdAt, lastUpdated
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    invSnap.forEach((doc) => {
        const d = doc.data();
        insertInv.run(
            doc.id,
            d.hospitalId || d.tenantId || null,
            d.tenantId || d.hospitalId || null,
            d.name || 'Medicine',
            d.category || null,
            d.stock != null ? Number(d.stock) : 0,
            d.price != null ? Number(d.price) : 0,
            d.expiry || null,
            d.supplier || null,
            d.minLevel != null ? Number(d.minLevel) : 10,
            d.status || 'In Stock',
            serializeTimestamp(d.createdAt) || new Date().toISOString(),
            serializeTimestamp(d.lastUpdated)
        );
    });
    console.log(`- inventory: ${invSnap.size}`);

    // 8. Billing
    const billSnap = await firestore.collection('billing').get();
    const insertBill = sqlite.prepare(`
        INSERT OR REPLACE INTO billing (
            id, hospitalId, tenantId, patientId, patientName, patientMobile, doctorName,
            appointmentId, prescriptionId, sourceId, type, items_json, itemCount,
            subTotal, totalDiscount, totalGST, totalAmount, amount, paymentMode, billingDate,
            status, createdAt, paidAt
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    billSnap.forEach((doc) => {
        const d = doc.data();
        insertBill.run(
            doc.id,
            d.hospitalId || d.tenantId || null,
            d.tenantId || d.hospitalId || null,
            d.patientId || null,
            d.patientName || null,
            d.patientMobile || null,
            d.doctorName || null,
            d.appointmentId || null,
            d.prescriptionId || null,
            d.sourceId || null,
            d.type || null,
            d.items ? JSON.stringify(d.items) : null,
            d.itemCount != null ? Number(d.itemCount) : null,
            d.subTotal != null ? Number(d.subTotal) : null,
            d.totalDiscount != null ? Number(d.totalDiscount) : null,
            d.totalGST != null ? Number(d.totalGST) : null,
            d.totalAmount != null ? Number(d.totalAmount) : null,
            d.amount != null ? Number(d.amount) : (d.totalAmount != null ? Number(d.totalAmount) : null),
            d.paymentMode || null,
            d.billingDate || null,
            d.status || 'Unpaid',
            serializeTimestamp(d.createdAt) || new Date().toISOString(),
            serializeTimestamp(d.paidAt)
        );
    });
    console.log(`- billing: ${billSnap.size}`);

    // 9. Vitals
    const vitSnap = await firestore.collection('vitals').get();
    const insertVitals = sqlite.prepare(`
        INSERT OR REPLACE INTO vitals (id, patientId, hospitalId, tenantId, bp, heartRate, temp, oxygen, recordedBy, recordedAt)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    vitSnap.forEach((doc) => {
        const d = doc.data();
        insertVitals.run(
            doc.id,
            d.patientId || null,
            d.hospitalId || d.tenantId || null,
            d.tenantId || d.hospitalId || null,
            d.bp || null,
            d.heartRate || null,
            d.temp || null,
            d.oxygen || null,
            d.recordedBy || null,
            serializeTimestamp(d.recordedAt) || new Date().toISOString()
        );
    });
    console.log(`- vitals: ${vitSnap.size}`);

    // 10. Lab requests
    const labSnap = await firestore.collection('lab_requests').get();
    const insertLab = sqlite.prepare(`
        INSERT OR REPLACE INTO lab_requests (id, hospitalId, tenantId, patientId, patientName, doctorId, doctorName, appointmentId, testName, status, requestedAt, createdAt)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    labSnap.forEach((doc) => {
        const d = doc.data();
        insertLab.run(
            doc.id,
            d.hospitalId || d.tenantId || null,
            d.tenantId || d.hospitalId || null,
            d.patientId || null,
            d.patientName || null,
            d.doctorId || null,
            d.doctorName || null,
            d.appointmentId || null,
            d.testName || null,
            d.status || 'Pending',
            serializeTimestamp(d.requestedAt),
            serializeTimestamp(d.createdAt) || new Date().toISOString()
        );
    });
    console.log(`- lab_requests: ${labSnap.size}`);

    // 11. Notifications
    const notifSnap = await firestore.collection('notifications').get();
    const insertNotif = sqlite.prepare(`
        INSERT OR REPLACE INTO notifications (id, recipientId, title, message, type, unread, createdAt)
        VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    notifSnap.forEach((doc) => {
        const d = doc.data();
        insertNotif.run(
            doc.id,
            d.recipientId || '',
            d.title || null,
            d.message || null,
            d.type || 'info',
            d.unread ? 1 : 0,
            serializeTimestamp(d.createdAt) || new Date().toISOString()
        );
    });
    console.log(`- notifications: ${notifSnap.size}`);

    // 12. Doctor Settings
    const docSnap = await firestore.collection('doctors').get();
    const insertDocSettings = sqlite.prepare(`
        INSERT OR REPLACE INTO doctor_settings (doctorId, settings_json, updatedAt)
        VALUES (?, ?, ?)
    `);
    docSnap.forEach((doc) => {
        const d = doc.data();
        insertDocSettings.run(
            doc.id,
            JSON.stringify(d.settings || {}),
            serializeTimestamp(d.updatedAt) || new Date().toISOString()
        );
    });
    console.log(`- doctor_settings: ${docSnap.size}`);

    // 13. Logs
    const logSnap = await firestore.collection('logs').get();
    const insertLog = sqlite.prepare(`
        INSERT OR REPLACE INTO logs (id, time, text, timestamp)
        VALUES (?, ?, ?, ?)
    `);
    logSnap.forEach((doc) => {
        const d = doc.data();
        insertLog.run(
            doc.id,
            d.time || null,
            d.text || null,
            serializeTimestamp(d.timestamp) || new Date().toISOString()
        );
    });
    console.log(`- logs: ${logSnap.size}`);

    console.log('SQLite migration completed successfully!');
}

migrate()
    .then(() => process.exit(0))
    .catch((err) => {
        console.error('Migration failed:', err);
        process.exit(1);
    });
