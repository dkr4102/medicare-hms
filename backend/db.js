const path = require('path');
const { DatabaseSync } = require('node:sqlite');

const DB_PATH = path.join(__dirname, 'hms.db');

// Use node:sqlite built into Node.js 24+ so backend/hms.db is directly openable in DB Browser for SQLite.
const db = new DatabaseSync(DB_PATH);

// Standard rollback journal writes straight to hms.db on every commit so DB Browser sees live data immediately.
db.exec('PRAGMA journal_mode = DELETE;');
db.exec('PRAGMA busy_timeout = 5000;');

function initSchema() {
    db.exec(`
        CREATE TABLE IF NOT EXISTS hospitals (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            email TEXT,
            phone TEXT,
            license TEXT,
            address TEXT,
            password TEXT,
            status TEXT DEFAULT 'Active',
            roles_json TEXT DEFAULT '{}',
            joinedAt TEXT
        );

        CREATE TABLE IF NOT EXISTS users (
            id TEXT PRIMARY KEY,
            firebaseUid TEXT,
            hospitalId TEXT,
            hospitalName TEXT,
            name TEXT NOT NULL,
            email TEXT UNIQUE NOT NULL,
            password TEXT,
            role TEXT NOT NULL,
            specialization TEXT,
            qualification TEXT,
            experience TEXT,
            consultationFee REAL DEFAULT 500,
            bio TEXT,
            contact TEXT,
            availability_json TEXT,
            joinedAt TEXT,
            createdAt TEXT,
            updatedAt TEXT
        );
        CREATE INDEX IF NOT EXISTS idx_users_hospital_role ON users(hospitalId, role);
        CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);

        CREATE TABLE IF NOT EXISTS patients (
            id TEXT PRIMARY KEY,
            firebaseUid TEXT,
            hospitalId TEXT,
            tenantId TEXT,
            name TEXT NOT NULL,
            email TEXT,
            phone TEXT,
            password TEXT,
            role TEXT DEFAULT 'patient',
            age TEXT,
            gender TEXT,
            weight TEXT,
            height TEXT,
            bloodGroup TEXT,
            allergies TEXT,
            conditions TEXT,
            address TEXT,
            emergencyContactName TEXT,
            emergencyContactPhone TEXT,
            status TEXT,
            registeredAt TEXT,
            createdAt TEXT,
            updatedAt TEXT
        );
        CREATE INDEX IF NOT EXISTS idx_patients_tenant ON patients(tenantId);
        CREATE INDEX IF NOT EXISTS idx_patients_phone ON patients(phone);
        CREATE INDEX IF NOT EXISTS idx_patients_email ON patients(email);

        CREATE TABLE IF NOT EXISTS appointments (
            id TEXT PRIMARY KEY,
            hospitalId TEXT,
            tenantId TEXT,
            patientId TEXT,
            patientName TEXT,
            patientPhone TEXT,
            mobile TEXT,
            doctorId TEXT,
            doctorName TEXT,
            doctorSpecialization TEXT,
            date TEXT,
            time TEXT,
            duration INTEGER DEFAULT 30,
            consultType TEXT,
            reason TEXT,
            symptoms TEXT,
            status TEXT DEFAULT 'Pending',
            notes TEXT,
            createdFrom TEXT,
            approvedBy TEXT,
            approvedAt TEXT,
            rejectedAt TEXT,
            rejectionReason TEXT,
            bookedAt TEXT,
            createdAt TEXT,
            updatedAt TEXT
        );
        CREATE INDEX IF NOT EXISTS idx_appointments_tenant ON appointments(tenantId);
        CREATE INDEX IF NOT EXISTS idx_appointments_doctor ON appointments(doctorId);
        CREATE INDEX IF NOT EXISTS idx_appointments_patient ON appointments(patientId);

        CREATE TABLE IF NOT EXISTS records (
            id TEXT PRIMARY KEY,
            hospitalId TEXT,
            tenantId TEXT,
            patientId TEXT,
            patientName TEXT,
            patientMobile TEXT,
            doctorId TEXT,
            doctorName TEXT,
            appointmentId TEXT,
            type TEXT,
            diagnosis TEXT,
            notes TEXT,
            testName TEXT,
            referenceId TEXT,
            itemCount INTEGER,
            totalAmount REAL,
            data_json TEXT,
            items_json TEXT,
            date TEXT,
            createdAt TEXT
        );
        CREATE INDEX IF NOT EXISTS idx_records_patient ON records(patientId);
        CREATE INDEX IF NOT EXISTS idx_records_tenant ON records(tenantId);

        CREATE TABLE IF NOT EXISTS prescriptions (
            id TEXT PRIMARY KEY,
            hospitalId TEXT,
            tenantId TEXT,
            patientId TEXT,
            patientName TEXT,
            doctorId TEXT,
            doctorName TEXT,
            appointmentId TEXT,
            diagnosis TEXT,
            medicines_json TEXT DEFAULT '[]',
            status TEXT DEFAULT 'Pending',
            issuedAt TEXT,
            createdAt TEXT,
            updatedAt TEXT
        );
        CREATE INDEX IF NOT EXISTS idx_prescriptions_tenant ON prescriptions(tenantId);

        CREATE TABLE IF NOT EXISTS inventory (
            id TEXT PRIMARY KEY,
            hospitalId TEXT,
            tenantId TEXT,
            name TEXT NOT NULL,
            category TEXT,
            stock INTEGER DEFAULT 0,
            price REAL DEFAULT 0,
            expiry TEXT,
            supplier TEXT,
            minLevel INTEGER DEFAULT 10,
            status TEXT DEFAULT 'In Stock',
            createdAt TEXT,
            lastUpdated TEXT
        );
        CREATE INDEX IF NOT EXISTS idx_inventory_tenant ON inventory(tenantId);

        CREATE TABLE IF NOT EXISTS billing (
            id TEXT PRIMARY KEY,
            hospitalId TEXT,
            tenantId TEXT,
            patientId TEXT,
            patientName TEXT,
            patientMobile TEXT,
            doctorName TEXT,
            appointmentId TEXT,
            prescriptionId TEXT,
            sourceId TEXT,
            type TEXT,
            items_json TEXT,
            itemCount INTEGER,
            subTotal REAL,
            totalDiscount REAL,
            totalGST REAL,
            totalAmount REAL,
            amount REAL,
            paymentMode TEXT,
            billingDate TEXT,
            status TEXT DEFAULT 'Unpaid',
            createdAt TEXT,
            paidAt TEXT
        );
        CREATE INDEX IF NOT EXISTS idx_billing_patient ON billing(patientId);
        CREATE INDEX IF NOT EXISTS idx_billing_tenant ON billing(tenantId);

        CREATE TABLE IF NOT EXISTS vitals (
            id TEXT PRIMARY KEY,
            patientId TEXT,
            hospitalId TEXT,
            tenantId TEXT,
            bp TEXT,
            heartRate TEXT,
            temp TEXT,
            oxygen TEXT,
            recordedBy TEXT,
            recordedAt TEXT
        );
        CREATE INDEX IF NOT EXISTS idx_vitals_patient ON vitals(patientId);

        CREATE TABLE IF NOT EXISTS lab_requests (
            id TEXT PRIMARY KEY,
            hospitalId TEXT,
            tenantId TEXT,
            patientId TEXT,
            patientName TEXT,
            doctorId TEXT,
            doctorName TEXT,
            appointmentId TEXT,
            testName TEXT,
            status TEXT DEFAULT 'Pending',
            requestedAt TEXT,
            createdAt TEXT
        );

        CREATE TABLE IF NOT EXISTS notifications (
            id TEXT PRIMARY KEY,
            recipientId TEXT NOT NULL,
            title TEXT,
            message TEXT,
            type TEXT DEFAULT 'info',
            unread INTEGER DEFAULT 1,
            createdAt TEXT
        );
        CREATE INDEX IF NOT EXISTS idx_notifications_recipient ON notifications(recipientId);

        CREATE TABLE IF NOT EXISTS doctor_settings (
            doctorId TEXT PRIMARY KEY,
            settings_json TEXT DEFAULT '{}',
            updatedAt TEXT
        );

        CREATE TABLE IF NOT EXISTS logs (
            id TEXT PRIMARY KEY,
            time TEXT,
            text TEXT,
            timestamp TEXT
        );

        CREATE TABLE IF NOT EXISTS app_config (
            key TEXT PRIMARY KEY,
            value TEXT
        );
    `);

    // Lightweight column migrations for pre-existing SQLite databases
    for (const table of ['users', 'patients']) {
        const cols = db.prepare(`PRAGMA table_info(${table})`).all();
        const colNames = new Set(cols.map((c) => c.name));
        if (!colNames.has('firebaseUid')) {
            db.exec(`ALTER TABLE ${table} ADD COLUMN firebaseUid TEXT;`);
        }
        if (!colNames.has('twoFactorEnabled')) {
            db.exec(`ALTER TABLE ${table} ADD COLUMN twoFactorEnabled INTEGER DEFAULT 0;`);
        }
        if (!colNames.has('twoFactorSecret')) {
            db.exec(`ALTER TABLE ${table} ADD COLUMN twoFactorSecret TEXT;`);
        }
        if (!colNames.has('twoFactorPendingSecret')) {
            db.exec(`ALTER TABLE ${table} ADD COLUMN twoFactorPendingSecret TEXT;`);
        }
    }
    db.exec('CREATE INDEX IF NOT EXISTS idx_users_firebase_uid ON users(firebaseUid);');
    db.exec('CREATE INDEX IF NOT EXISTS idx_patients_firebase_uid ON patients(firebaseUid);');
}

function ensureDefaultAdmin() {
    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get('admin@hms.com');
    if (!existing) {
        const now = new Date().toISOString();
        db.prepare(`
            INSERT INTO users (id, name, email, password, role, createdAt, updatedAt)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        `).run('admin-hms-1', 'System Administrator', 'admin@hms.com', 'Admin@123', 'admin', now, now);
    }
}

initSchema();
ensureDefaultAdmin();

function safeJsonParse(str, fallback) {
    if (!str) return fallback;
    if (typeof str === 'object') return str;
    try {
        return JSON.parse(str);
    } catch {
        return fallback;
    }
}

function serializeTimestamp(val) {
    if (!val) return null;
    if (typeof val === 'string') return val;
    if (val instanceof Date) return val.toISOString();
    if (typeof val === 'object' && typeof val._seconds === 'number') {
        return new Date(val._seconds * 1000).toISOString();
    }
    if (typeof val === 'object' && typeof val.toDate === 'function') {
        return val.toDate().toISOString();
    }
    return null;
}

module.exports = {
    db,
    DB_PATH,
    initSchema,
    ensureDefaultAdmin,
    safeJsonParse,
    serializeTimestamp,
};
