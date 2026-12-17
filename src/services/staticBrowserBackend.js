import { auth } from '../firebase';
import {
    buildBrowserOtpAuthUri,
    generateBrowserTotpSecret,
    verifyBrowserTotpCode,
} from './browserTotp';

const STORE_KEY = 'hms_static_store_v1';
const STATIC_LISTENERS = new Map();
const CHALLENGES = new Map();

const EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
const TYPO_DOMAINS = {
    'gmial.com': 'gmail.com',
    'gmai.com': 'gmail.com',
    'gmal.com': 'gmail.com',
    'gnail.com': 'gmail.com',
    'gmail.co': 'gmail.com',
    'gmail.con': 'gmail.com',
    'yaho.com': 'yahoo.com',
    'yahooo.com': 'yahoo.com',
    'hotmal.com': 'hotmail.com',
    'outlok.com': 'outlook.com',
};
const DISPOSABLE_DOMAINS = new Set([
    'mailinator.com', 'tempmail.com', 'temp-mail.org', '10minutemail.com',
    'guerrillamail.com', 'yopmail.com', 'trashmail.com', 'fakeinbox.com',
    'getnada.com', 'dispostable.com', 'sharklasers.com', 'maildrop.cc',
    'throwawaymail.com', 'mohmal.com', 'mailnesia.com', 'example.com', 'test.com',
]);

export function shouldUseStaticBackend() {
    if (import.meta.env.VITE_API_URL) return false;
    if (import.meta.env.VITE_STATIC_MODE === 'true') return true;
    if (typeof window !== 'undefined' && window.location.hostname.endsWith('.github.io')) {
        return true;
    }
    return false;
}

function createInitialSeed() {
    const now = new Date().toISOString();
    const today = new Date().toLocaleDateString();
    const hospitalId = '1770739315832';

    return {
        hospitals: [
            {
                id: hospitalId,
                name: 'caner hospital',
                email: 'contact@canerhospital.com',
                phone: '08001234567',
                license: 'HMS-LIC-2026',
                address: 'Sector 45, Medical Hub, Tech City',
                password: 'CANER123',
                status: 'Active',
                roles: { doctor: true, reception: true, pharmacy: true, hospital_admin: true },
                joinedAt: now,
            },
        ],
        users: [
            {
                id: 'admin-hms-1',
                name: 'System Administrator',
                email: 'admin@hms.com',
                password: 'Admin@123',
                role: 'admin',
                createdAt: now,
                updatedAt: now,
            },
            {
                id: 'demo_hospital_admin',
                hospitalId,
                hospitalName: 'caner hospital',
                name: 'Hospital Admin (Demo)',
                email: 'hospitaladmin@demo.hms',
                role: 'hospital_admin',
                joinedAt: now,
                createdAt: now,
                updatedAt: now,
            },
            {
                id: '1770743661086',
                hospitalId,
                hospitalName: 'caner hospital',
                name: 'PQR (Demo)',
                email: 'pqr@hospital.com',
                role: 'doctor',
                specialization: 'General Physician',
                qualification: 'MBBS, MD',
                experience: '8 Years',
                consultationFee: 500,
                joinedAt: now,
                createdAt: now,
                updatedAt: now,
            },
            {
                id: '1770739361204',
                hospitalId,
                hospitalName: 'caner hospital',
                name: 'AK (Demo)',
                email: 'ak@gmail.com',
                role: 'reception',
                joinedAt: now,
                createdAt: now,
                updatedAt: now,
            },
            {
                id: '1770739582918',
                hospitalId,
                hospitalName: 'caner hospital',
                name: 'Pharma (Demo)',
                email: 'abc@gmail.com',
                role: 'pharmacy',
                joinedAt: now,
                createdAt: now,
                updatedAt: now,
            },
        ],
        patients: [
            {
                id: 'PT-076927',
                hospitalId,
                tenantId: hospitalId,
                name: 'KK (Demo)',
                email: 'krisha@gmail.com',
                phone: '92313419022',
                role: 'patient',
                age: '28',
                gender: 'Female',
                weight: '56',
                height: '165',
                bloodGroup: 'O+',
                allergies: 'None',
                conditions: 'Routine Checkup',
                status: 'Stable',
                registeredAt: now,
                createdAt: now,
                updatedAt: now,
            },
            {
                id: 'PT-087992',
                hospitalId,
                tenantId: hospitalId,
                name: 'krisha',
                email: 'krisha.patient@gmail.com',
                phone: '08799224649',
                role: 'patient',
                age: '26',
                gender: 'Female',
                bloodGroup: 'B+',
                status: 'Stable',
                registeredAt: now,
                createdAt: now,
                updatedAt: now,
            },
        ],
        appointments: [
            {
                id: 'APT-SEED-1',
                hospitalId,
                tenantId: hospitalId,
                patientId: 'PT-076927',
                patientName: 'KK (Demo)',
                patientPhone: '92313419022',
                mobile: '92313419022',
                doctorId: '1770743661086',
                doctorName: 'PQR (Demo)',
                doctorSpecialization: 'General Physician',
                date: new Date().toISOString().split('T')[0],
                time: '10:30 AM',
                duration: 30,
                consultType: 'In-Person',
                reason: 'General fever & follow-up consultation',
                status: 'Waiting',
                createdAt: now,
                updatedAt: now,
            },
        ],
        inventory: [
            { id: 'MED-1', hospitalId, tenantId: hospitalId, name: 'Dolo 650', category: 'Analgesic', stock: 120, price: 2.0, expiry: '2027-08', supplier: 'Micro Labs', minLevel: 10, status: 'In Stock', createdAt: now, lastUpdated: now },
            { id: 'MED-2', hospitalId, tenantId: hospitalId, name: 'Amoxicillin 500mg', category: 'Antibiotic', stock: 75, price: 14.5, expiry: '2027-05', supplier: 'Cipla', minLevel: 10, status: 'In Stock', createdAt: now, lastUpdated: now },
            { id: 'MED-3', hospitalId, tenantId: hospitalId, name: 'Azithromycin 250mg', category: 'Antibiotic', stock: 45, price: 22.0, expiry: '2027-10', supplier: 'Sun Pharma', minLevel: 10, status: 'In Stock', createdAt: now, lastUpdated: now },
            { id: 'MED-4', hospitalId, tenantId: hospitalId, name: 'Omeprazole 20mg', category: 'Antacid', stock: 90, price: 6.5, expiry: '2027-12', supplier: 'Dr. Reddys', minLevel: 10, status: 'In Stock', createdAt: now, lastUpdated: now },
        ],
        prescriptions: [
            {
                id: 'RX-SEED-1',
                hospitalId,
                tenantId: hospitalId,
                patientId: 'PT-076927',
                patientName: 'KK (Demo)',
                doctorId: '1770743661086',
                doctorName: 'PQR (Demo)',
                diagnosis: 'Mild Viral Pyrexia',
                medicines: [{ name: 'Dolo 650', dosage: '1-0-1', duration: '3 Days', qty: 6 }],
                status: 'Pending',
                createdAt: now,
                updatedAt: now,
            },
        ],
        billing: [
            {
                id: 'ujxlWclNeIzDuLUDh797',
                hospitalId,
                tenantId: hospitalId,
                patientId: 'PT-076927',
                patientName: 'krisha',
                patientMobile: '08799224649',
                doctorName: 'PQR (Demo)',
                type: 'Pharmacy',
                items: [{ id: 'MED-1', name: 'Dolo 650', price: 2, qty: 5, discount: 0, gst: 5 }],
                itemCount: 1,
                subTotal: 10,
                totalDiscount: 0,
                totalGST: 0.5,
                totalAmount: 10.5,
                amount: 10.5,
                paymentMode: 'UPI',
                billingDate: today,
                status: 'Paid',
                createdAt: now,
                paidAt: now,
            },
        ],
        records: [
            {
                id: 'REC-SEED-1',
                hospitalId,
                tenantId: hospitalId,
                patientId: 'PT-076927',
                patientName: 'KK (Demo)',
                patientMobile: '92313419022',
                doctorId: '1770743661086',
                doctorName: 'PQR (Demo)',
                type: 'PHARMACY',
                diagnosis: 'Pharmacy Purchase',
                referenceId: 'ujxlWclNeIzDuLUDh797',
                itemCount: 1,
                totalAmount: 10.5,
                data: { diagnosis: 'Pharmacy Purchase' },
                items: [{ name: 'Dolo 650', price: 2, qty: 5, discount: 0, gst: 5 }],
                date: now,
                createdAt: now,
            },
        ],
        vitals: [
            {
                id: 'VIT-SEED-1',
                patientId: 'PT-076927',
                hospitalId,
                tenantId: hospitalId,
                bp: '118/76',
                heartRate: '72 bpm',
                temp: '98.4 F',
                oxygen: '99%',
                recordedBy: 'PQR (Demo)',
                recordedAt: now,
            },
        ],
        lab_requests: [],
        notifications: [
            {
                id: 'NOTIF-SEED-1',
                recipientId: 'PT-076927',
                title: 'Welcome to Healthcare HMS',
                message: 'Your patient care portal is ready. Try printing invoices or checking prescriptions.',
                type: 'info',
                unread: true,
                createdAt: now,
            },
        ],
        doctor_settings: {},
        logs: [
            { id: 'LOG-1', time: new Date().toLocaleTimeString(), text: 'Healthcare HMS static demo environment initialized', timestamp: now },
        ],
    };
}

function loadStore() {
    try {
        const raw = localStorage.getItem(STORE_KEY);
        if (raw) return JSON.parse(raw);
    } catch {
        // Fallback to seed if storage is malformed
    }
    const seed = createInitialSeed();
    saveStore(seed);
    return seed;
}

function saveStore(store) {
    try {
        localStorage.setItem(STORE_KEY, JSON.stringify(store));
    } catch {
        // Ignore storage quota issues
    }
}

function addLog(store, text) {
    const now = new Date();
    store.logs.unshift({
        id: `LOG-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        time: now.toLocaleTimeString(),
        text,
        timestamp: now.toISOString(),
    });
    store.logs = store.logs.slice(0, 80);
}

function genId(prefix = '') {
    return `${prefix}${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
}

function stripSecrets(row) {
    if (!row) return null;
    const {
        password: _pw,
        twoFactorSecret: _secret,
        twoFactorPendingSecret: _pending,
        ...rest
    } = row;
    return {
        ...rest,
        twoFactorEnabled: Boolean(row.twoFactorEnabled),
    };
}

export function subscribeStaticTable(tables, listener) {
    const list = Array.isArray(tables) ? tables : [tables];
    for (const t of list) {
        if (!STATIC_LISTENERS.has(t)) STATIC_LISTENERS.set(t, new Set());
        STATIC_LISTENERS.get(t).add(listener);
    }
    return () => {
        for (const t of list) {
            STATIC_LISTENERS.get(t)?.delete(listener);
        }
    };
}

export function emitStaticTable(table) {
    STATIC_LISTENERS.get(table)?.forEach((fn) => fn());
    STATIC_LISTENERS.get('*')?.forEach((fn) => fn());
}

async function validateEmailInBrowser(rawEmail) {
    const email = String(rawEmail || '').trim().toLowerCase();
    if (!email || !EMAIL_REGEX.test(email)) {
        return { valid: false, reason: 'Please enter a valid email address format.' };
    }

    const domain = email.split('@')[1];
    if (TYPO_DOMAINS[domain]) {
        const suggestion = TYPO_DOMAINS[domain];
        return {
            valid: false,
            suggestion,
            reason: `Invalid domain "${domain}". Did you mean @${suggestion}?`,
        };
    }

    if (DISPOSABLE_DOMAINS.has(domain)) {
        return {
            valid: false,
            disposable: true,
            reason: `Disposable email domains (@${domain}) are not allowed. Use a real Google or official email.`,
        };
    }

    try {
        const res = await fetch(`https://dns.google/resolve?name=${encodeURIComponent(domain)}&type=MX`);
        const dnsData = await res.json();
        const answers = Array.isArray(dnsData?.Answer) ? dnsData.Answer : [];
        if (dnsData?.Status !== 0 || answers.length === 0) {
            return {
                valid: false,
                reason: `Fake or non-existent email domain (@${domain}) — no mail server (MX) found.`,
            };
        }

        const primaryMx = String(answers[0]?.data || '').split(/\s+/).pop()?.replace(/\.$/, '').toLowerCase() || '';
        const isGoogleMail =
            domain === 'gmail.com' ||
            domain === 'googlemail.com' ||
            primaryMx.endsWith('.google.com') ||
            primaryMx.endsWith('.googlemail.com');

        return {
            valid: true,
            domain,
            mxHost: primaryMx,
            isGoogleMail,
            provider: isGoogleMail ? 'Google Mail / Workspace' : 'Verified Mail Domain',
            message: isGoogleMail
                ? `Google Mail server verified (${primaryMx || 'gmail MX'}). Email verification link will confirm inbox ownership.`
                : `Mail server verified (${primaryMx}). Email verification link will confirm ownership.`,
        };
    } catch {
        return {
            valid: true,
            domain,
            message: 'Email syntax valid. Email verification link will confirm real inbox ownership.',
        };
    }
}

function buildStaticSessionPayload(store, table, row, emailVerified = true) {
    if (table === 'patients') {
        return {
            success: true,
            token: row.id,
            user: {
                id: row.id,
                name: row.name,
                email: row.email,
                phone: row.phone,
                role: 'patient',
                firebaseUid: row.firebaseUid,
                emailVerified,
                twoFactorEnabled: Boolean(row.twoFactorEnabled),
            },
        };
    }

    let hospitalName = row.hospitalName || 'caner hospital';
    if (row.hospitalId) {
        const h = store.hospitals.find((item) => item.id === row.hospitalId);
        if (h) hospitalName = h.name;
    }

    return {
        success: true,
        token: row.id,
        user: {
            id: row.id,
            name: row.name,
            email: row.email,
            role: row.role,
            hospitalId: row.hospitalId,
            hospitalName,
            specialization: row.specialization,
            consultationFee: row.consultationFee,
            firebaseUid: row.firebaseUid,
            emailVerified,
            twoFactorEnabled: Boolean(row.twoFactorEnabled),
        },
    };
}

function httpError(status, message) {
    const err = new Error(message);
    err.status = status;
    return err;
}

export async function handleStaticApiRequest(endpoint, options = {}) {
    const method = String(options.method || 'GET').toUpperCase();
    const body = options.body ? JSON.parse(options.body) : {};
    const [pathOnly, queryStr = ''] = endpoint.split('?');
    const params = new URLSearchParams(queryStr);
    const store = loadStore();
    const now = new Date().toISOString();

    // --- SYSTEM HEALTH & LOGS ---
    if (pathOnly === '/health' && method === 'GET') {
        return {
            frontend: 'Online',
            backend: 'Browser Mode (GitHub Pages)',
            database: 'LocalStorage Store',
            firebaseProject: 'hmedicare-bc719',
        };
    }
    if (pathOnly === '/logs' && method === 'GET') {
        return store.logs;
    }

    // --- AUTH & EMAIL VALIDATION & 2FA ---
    if (pathOnly === '/auth/validate-email' && method === 'POST') {
        return await validateEmailInBrowser(body.email);
    }

    if (pathOnly === '/auth/firebase-sync' && method === 'POST') {
        const currentUser = auth.currentUser;
        if (!currentUser) {
            return { success: false, error: 'Invalid or expired Firebase authentication session' };
        }

        const uid = currentUser.uid;
        const email = currentUser.email;
        const emailVerified = Boolean(currentUser.emailVerified);
        const portal = String(body.portal || 'patient').toLowerCase();

        const isSeededDemoAdmin = portal === 'admin' && email?.toLowerCase() === 'admin@hms.com';
        if (!emailVerified && !isSeededDemoAdmin) {
            return {
                success: false,
                requiresEmailVerification: true,
                email,
                error: 'Email verification required. Open the Firebase verification link sent to your inbox to prove this email exists.',
            };
        }

        let table = 'patients';
        let account = null;

        if (portal === 'patient') {
            account = store.patients.find(
                (p) => p.firebaseUid === uid || (p.email && p.email.toLowerCase() === email.toLowerCase())
            );
            if (account) {
                account.firebaseUid = uid;
                delete account.password;
                account.updatedAt = now;
            } else {
                const newId = 'PT-' + Date.now().toString().slice(-6);
                account = {
                    id: newId,
                    firebaseUid: uid,
                    hospitalId: store.hospitals[0]?.id || '1770739315832',
                    tenantId: store.hospitals[0]?.id || '1770739315832',
                    name: (body.name || currentUser.displayName || email.split('@')[0] || 'Patient').trim(),
                    email,
                    phone: body.phone || null,
                    role: 'patient',
                    age: '--',
                    weight: '--',
                    bloodGroup: '--',
                    status: 'Stable',
                    registeredAt: now,
                    createdAt: now,
                    updatedAt: now,
                };
                store.patients.unshift(account);
                emitStaticTable('patients');
            }
        } else {
            table = 'users';
            account = store.users.find(
                (u) => u.firebaseUid === uid || (u.email && u.email.toLowerCase() === email.toLowerCase())
            );
            if (!account) {
                return {
                    success: false,
                    error: 'No hospital or admin profile found for this email. Register with a hospital access code first.',
                };
            }
            if (portal === 'admin' && String(account.role || '').toLowerCase() !== 'admin') {
                return { success: false, error: 'Access Denied: Not an Admin' };
            }
            account.firebaseUid = uid;
            delete account.password;
            account.updatedAt = now;
        }

        if (account.twoFactorEnabled && account.twoFactorSecret) {
            const challengeToken = genId('2FA-');
            CHALLENGES.set(challengeToken, {
                table,
                recordId: account.id,
                emailVerified,
                exp: Date.now() + 300_000,
            });
            saveStore(store);
            return {
                success: false,
                requiresTwoFactor: true,
                challengeToken,
                email: account.email,
                role: table === 'patients' ? 'patient' : account.role,
                name: account.name,
            };
        }

        addLog(store, `Authenticated via Firebase: ${account.name}`);
        saveStore(store);
        return buildStaticSessionPayload(store, table, account, emailVerified);
    }

    if (pathOnly === '/auth/2fa/verify-login' && method === 'POST') {
        const challenge = CHALLENGES.get(body.challengeToken);
        if (!challenge || challenge.exp < Date.now()) {
            return { success: false, error: '2FA session expired. Please sign in again.' };
        }
        const collection = store[challenge.table];
        const row = collection?.find((item) => item.id === challenge.recordId);
        if (!row || !row.twoFactorEnabled || !row.twoFactorSecret) {
            return { success: false, error: '2FA is not active for this account.' };
        }
        const valid = await verifyBrowserTotpCode(row.twoFactorSecret, body.code);
        if (!valid) {
            return { success: false, error: 'Invalid 6-digit authenticator code. Please try again.' };
        }
        CHALLENGES.delete(body.challengeToken);
        addLog(store, `${row.name} verified 2-Factor Authentication`);
        saveStore(store);
        return buildStaticSessionPayload(store, challenge.table, row, challenge.emailVerified);
    }

    if (pathOnly === '/auth/2fa/status' && method === 'GET') {
        const table = String(params.get('role') || '').toLowerCase() === 'patient' ? 'patients' : 'users';
        const row = store[table].find((item) => item.id === params.get('userId'));
        return { enabled: Boolean(row?.twoFactorEnabled), email: row?.email };
    }

    if (pathOnly === '/auth/2fa/setup' && method === 'POST') {
        const table = String(body.role || '').toLowerCase() === 'patient' ? 'patients' : 'users';
        const row = store[table].find((item) => item.id === body.userId);
        if (!row) {
            throw httpError(404, 'Demo placeholder accounts cannot enroll 2FA. Sign in with a registered email account.');
        }
        const secret = generateBrowserTotpSecret();
        row.twoFactorPendingSecret = secret;
        row.updatedAt = now;
        saveStore(store);
        return {
            success: true,
            secret,
            otpauthUri: buildBrowserOtpAuthUri({ secret, email: row.email || row.name }),
            email: row.email,
        };
    }

    if (pathOnly === '/auth/2fa/enable' && method === 'POST') {
        const table = String(body.role || '').toLowerCase() === 'patient' ? 'patients' : 'users';
        const row = store[table].find((item) => item.id === body.userId);
        if (!row?.twoFactorPendingSecret) {
            throw httpError(400, 'Start 2FA setup first before verifying a code.');
        }
        const ok = await verifyBrowserTotpCode(row.twoFactorPendingSecret, body.code);
        if (!ok) {
            throw httpError(400, 'Invalid 6-digit code from your authenticator app.');
        }
        row.twoFactorEnabled = true;
        row.twoFactorSecret = row.twoFactorPendingSecret;
        delete row.twoFactorPendingSecret;
        row.updatedAt = now;
        saveStore(store);
        return { success: true, enabled: true };
    }

    if (pathOnly === '/auth/2fa/disable' && method === 'POST') {
        const table = String(body.role || '').toLowerCase() === 'patient' ? 'patients' : 'users';
        const row = store[table].find((item) => item.id === body.userId);
        if (!row?.twoFactorEnabled || !row.twoFactorSecret) {
            throw httpError(400, '2FA is not currently enabled on this account.');
        }
        const ok = await verifyBrowserTotpCode(row.twoFactorSecret, body.code);
        if (!ok) {
            throw httpError(401, 'Incorrect 6-digit 2FA code.');
        }
        row.twoFactorEnabled = false;
        delete row.twoFactorSecret;
        delete row.twoFactorPendingSecret;
        row.updatedAt = now;
        saveStore(store);
        return { success: true, enabled: false };
    }

    // Legacy SQLite login fallback checks in static mode
    if (pathOnly === '/admin/login' && method === 'POST') {
        const user = store.users.find(
            (u) => u.email?.toLowerCase() === String(body.email || '').toLowerCase() && !u.firebaseUid && u.password === body.password
        );
        if (!user) throw httpError(401, 'Invalid Admin Credentials');
        if (String(user.role).toLowerCase() !== 'admin') throw httpError(403, 'Access Denied: Not an Admin');
        return { success: true, canMigrateToFirebase: true, user: stripSecrets(user) };
    }

    if (pathOnly === '/users/login' && method === 'POST') {
        const user = store.users.find(
            (u) => u.email?.toLowerCase() === String(body.email || '').toLowerCase() && !u.firebaseUid && u.password === body.password
        );
        if (!user) throw httpError(401, 'Invalid Email or Password');
        return { success: true, canMigrateToFirebase: true, user: stripSecrets(user) };
    }

    if (pathOnly === '/patient/login' && method === 'POST') {
        const patient = store.patients.find(
            (p) => p.email?.toLowerCase() === String(body.email || '').toLowerCase() && !p.firebaseUid && p.password === body.password
        );
        if (!patient) throw httpError(401, 'Invalid Email or Password');
        return { success: true, canMigrateToFirebase: true, token: patient.id, user: stripSecrets(patient) };
    }

    // --- HOSPITALS ---
    if (pathOnly === '/hospitals' && method === 'GET') {
        return store.hospitals;
    }
    if (pathOnly === '/hospitals' && method === 'POST') {
        const item = { id: body.id || Date.now().toString(), joinedAt: now, status: 'Active', roles: {}, ...body };
        store.hospitals.unshift(item);
        addLog(store, `New Hospital Registered: ${item.name}`);
        saveStore(store);
        emitStaticTable('hospitals');
        return item;
    }
    if (pathOnly.startsWith('/hospitals/') && pathOnly !== '/hospitals/verify' && method === 'DELETE') {
        const id = decodeURIComponent(pathOnly.split('/')[2]);
        store.hospitals = store.hospitals.filter((h) => h.id !== id);
        saveStore(store);
        emitStaticTable('hospitals');
        return { success: true };
    }
    if (pathOnly === '/hospitals/verify' && method === 'POST') {
        const found = store.hospitals.find((h) => h.password === body.password);
        if (!found) throw httpError(401, 'Invalid Access Code');
        return { success: true, hospital: { id: found.id, name: found.name, email: found.email, roles: found.roles } };
    }

    // --- USERS ---
    if (pathOnly === '/users/register' && method === 'POST') {
        const exists = store.users.some((u) => u.email?.toLowerCase() === String(body.email || '').toLowerCase());
        if (exists) throw httpError(400, 'User already registered');
        const hospital = store.hospitals.find((h) => h.id === body.hospitalId);
        const created = {
            id: Date.now().toString(),
            hospitalName: body.hospitalName || hospital?.name || 'caner hospital',
            consultationFee: 500,
            joinedAt: now,
            createdAt: now,
            updatedAt: now,
            ...body,
            ...(body.firebaseUid ? { password: null } : {}),
        };
        store.users.unshift(created);
        addLog(store, `New User Registered: ${created.name} (${created.role})`);
        saveStore(store);
        emitStaticTable('users');
        return { success: true, user: stripSecrets(created) };
    }
    if (pathOnly === '/users' && method === 'GET') {
        const hosp = params.get('hospitalId');
        const role = params.get('role');
        return store.users
            .filter((u) => (!hosp || u.hospitalId === hosp) && (!role || String(u.role || '').toLowerCase() === role.toLowerCase()))
            .map(stripSecrets);
    }
    if (pathOnly.startsWith('/users/') && !pathOnly.includes('/profile/') && method === 'DELETE') {
        const id = decodeURIComponent(pathOnly.split('/')[2]);
        store.users = store.users.filter((u) => u.id !== id);
        saveStore(store);
        emitStaticTable('users');
        return { success: true };
    }

    // --- PATIENTS & PROFILES ---
    if (pathOnly === '/patients' && method === 'GET') {
        const hosp = params.get('hospitalId');
        const phone = params.get('phone');
        const includeAll = params.get('includeAll') === 'true';
        const filtered = store.patients.filter((p) => {
            if (phone) return String(p.phone || '').includes(phone);
            if (includeAll || !hosp) return true;
            return p.hospitalId === hosp || p.tenantId === hosp;
        });
        return filtered.map(stripSecrets);
    }
    if (pathOnly === '/patients' && method === 'POST') {
        const created = {
            id: body.id || 'PT-' + Date.now().toString().slice(-6),
            role: 'patient',
            age: '--',
            weight: '--',
            bloodGroup: '--',
            status: 'Stable',
            registeredAt: now,
            createdAt: now,
            updatedAt: now,
            ...body,
            tenantId: body.tenantId || body.hospitalId || null,
        };
        store.patients.unshift(created);
        saveStore(store);
        emitStaticTable('patients');
        return { success: true, patient: stripSecrets(created) };
    }
    if (pathOnly === '/patient/register' && method === 'POST') {
        const exists = store.patients.some((p) => p.email?.toLowerCase() === String(body.email || '').toLowerCase());
        if (exists) throw httpError(400, 'Email already registered');
        const created = {
            id: 'PT-' + Date.now().toString().slice(-6),
            hospitalId: store.hospitals[0]?.id || '1770739315832',
            tenantId: store.hospitals[0]?.id || '1770739315832',
            role: 'patient',
            age: '--',
            weight: '--',
            bloodGroup: '--',
            status: 'Stable',
            registeredAt: now,
            createdAt: now,
            updatedAt: now,
            ...body,
            ...(body.firebaseUid ? { password: null } : {}),
        };
        store.patients.unshift(created);
        addLog(store, `New Patient Signed Up: ${created.name}`);
        saveStore(store);
        emitStaticTable('patients');
        return { success: true, patient: stripSecrets(created) };
    }
    if (pathOnly === '/patient/profile' && method === 'GET') {
        const tokenId = localStorage.getItem('patientToken') || localStorage.getItem('token');
        const patient = store.patients.find((p) => p.id === tokenId);
        if (!patient) throw httpError(404, 'Patient Not Found');
        return { success: true, profile: stripSecrets(patient) };
    }
    if (pathOnly.startsWith('/profile/')) {
        const [, , col, rawId] = pathOnly.split('/');
        const id = decodeURIComponent(rawId || '');
        if (!['patients', 'users'].includes(col)) throw httpError(400, 'Invalid collection');
        const row = store[col].find((item) => item.id === id);
        if (method === 'GET') {
            if (!row) throw httpError(404, 'Not found');
            return stripSecrets(row);
        }
        if (method === 'PATCH') {
            if (row) {
                const blocked = new Set(['id', 'twoFactorEnabled', 'twoFactorSecret', 'twoFactorPendingSecret', 'firebaseUid', 'password']);
                for (const [k, v] of Object.entries(body)) {
                    if (!blocked.has(k) && v !== undefined) row[k] = v;
                }
                row.updatedAt = now;
                saveStore(store);
                emitStaticTable(col);
            }
            return { success: true };
        }
    }
    if (pathOnly.startsWith('/patient/profile/') && method === 'PATCH') {
        const id = decodeURIComponent(pathOnly.split('/')[3]);
        const row = store.patients.find((p) => p.id === id);
        if (row) {
            Object.assign(row, body, { id: row.id, updatedAt: now });
            saveStore(store);
            emitStaticTable('patients');
        }
        return { success: true };
    }
    if (pathOnly.startsWith('/users/profile/') && method === 'PATCH') {
        const id = decodeURIComponent(pathOnly.split('/')[3]);
        const row = store.users.find((u) => u.id === id);
        if (row) {
            Object.assign(row, body, { id: row.id, updatedAt: now });
            saveStore(store);
            emitStaticTable('users');
        }
        return { success: true };
    }

    // --- APPOINTMENTS ---
    if (pathOnly === '/appointments' && method === 'GET') {
        const patientId = params.get('patientId');
        const phone = params.get('phone');
        const hospitalId = params.get('hospitalId');
        const doctorId = params.get('doctorId');
        const statuses = params.get('status') ? params.get('status').split(',') : null;
        return store.appointments.filter((a) => {
            if (patientId && a.patientId !== patientId) return false;
            if (phone && a.patientPhone !== phone && a.mobile !== phone) return false;
            if (hospitalId && a.hospitalId !== hospitalId && a.tenantId !== hospitalId) return false;
            if (doctorId && a.doctorId !== doctorId) return false;
            if (statuses && !statuses.includes(a.status)) return false;
            return true;
        });
    }
    if (pathOnly === '/appointments' && method === 'POST') {
        const appt = { id: genId('APT-'), status: 'Pending', duration: 30, createdAt: now, updatedAt: now, ...body };
        store.appointments.unshift(appt);
        addLog(store, `Appointment booked for ${appt.patientName || appt.patientId}`);
        saveStore(store);
        emitStaticTable('appointments');
        return { success: true, id: appt.id, appointment: appt };
    }
    if (pathOnly.startsWith('/appointments/') && pathOnly.endsWith('/status') && method === 'PATCH') {
        const id = decodeURIComponent(pathOnly.split('/')[2]);
        const appt = store.appointments.find((a) => a.id === id);
        if (appt) {
            Object.assign(appt, body, { updatedAt: now });
            saveStore(store);
            emitStaticTable('appointments');
        }
        return { success: true };
    }

    // --- PRESCRIPTIONS ---
    if (pathOnly === '/prescriptions' && method === 'GET') {
        const hosp = params.get('hospitalId');
        return store.prescriptions.filter((p) => !hosp || p.hospitalId === hosp || p.tenantId === hosp);
    }
    if (pathOnly === '/prescriptions' && method === 'POST') {
        const item = { id: genId('RX-'), status: 'Pending', createdAt: now, updatedAt: now, ...body };
        store.prescriptions.unshift(item);
        saveStore(store);
        emitStaticTable('prescriptions');
        return { success: true, id: item.id, prescription: item };
    }
    if (pathOnly.startsWith('/prescriptions/') && pathOnly.endsWith('/status') && method === 'PATCH') {
        const id = decodeURIComponent(pathOnly.split('/')[2]);
        const rx = store.prescriptions.find((p) => p.id === id);
        if (rx) {
            rx.status = body.status;
            rx.updatedAt = now;
            saveStore(store);
            emitStaticTable('prescriptions');
        }
        return { success: true };
    }

    // --- INVENTORY ---
    if (pathOnly === '/inventory' && method === 'GET') {
        const hosp = params.get('hospitalId');
        return store.inventory.filter((i) => !hosp || i.hospitalId === hosp || i.tenantId === hosp);
    }
    if (pathOnly === '/inventory' && method === 'POST') {
        const stockNum = Number(body.stock) || 0;
        const item = {
            id: genId('MED-'),
            createdAt: now,
            lastUpdated: now,
            ...body,
            stock: stockNum,
            status: stockNum <= 0 ? 'Out of Stock' : stockNum < 10 ? 'Low Stock' : 'In Stock',
        };
        store.inventory.unshift(item);
        saveStore(store);
        emitStaticTable('inventory');
        return { success: true, id: item.id, item };
    }
    if (pathOnly.startsWith('/inventory/') && pathOnly.endsWith('/stock') && method === 'PATCH') {
        const id = decodeURIComponent(pathOnly.split('/')[2]);
        const item = store.inventory.find((i) => i.id === id);
        if (item) {
            item.stock = Math.max(0, (Number(item.stock) || 0) + (Number(body.delta) || 0));
            item.status = item.stock <= 0 ? 'Out of Stock' : item.stock < 10 ? 'Low Stock' : 'In Stock';
            item.lastUpdated = now;
            saveStore(store);
            emitStaticTable('inventory');
        }
        return { success: true };
    }
    if (pathOnly.startsWith('/inventory/') && method === 'DELETE') {
        const id = decodeURIComponent(pathOnly.split('/')[2]);
        store.inventory = store.inventory.filter((i) => i.id !== id);
        saveStore(store);
        emitStaticTable('inventory');
        return { success: true };
    }

    // --- BILLING & PHARMACY BILLING ---
    if (pathOnly === '/billing' && method === 'GET') {
        const patientId = params.get('patientId');
        const phone = params.get('phone');
        const hosp = params.get('hospitalId');
        const type = params.get('type');
        const status = params.get('status');
        return store.billing.filter((b) => {
            if (patientId && b.patientId !== patientId) return false;
            if (phone && b.patientMobile !== phone) return false;
            if (hosp && b.hospitalId !== hosp && b.tenantId !== hosp) return false;
            if (type && b.type !== type) return false;
            if (status && b.status !== status) return false;
            return true;
        });
    }
    if (pathOnly === '/billing' && method === 'POST') {
        const bill = { id: genId('BILL-'), status: 'Unpaid', createdAt: now, ...body };
        store.billing.unshift(bill);
        saveStore(store);
        emitStaticTable('billing');
        return { success: true, id: bill.id, bill };
    }
    if (pathOnly === '/billing/pharmacy' && method === 'POST') {
        const billId = genId('BILL-');
        const items = Array.isArray(body.items) ? body.items : [];
        const bill = {
            ...body,
            id: billId,
            type: 'Pharmacy',
            billingDate: body.billingDate || new Date().toLocaleDateString(),
            status: body.status || 'Paid',
            createdAt: now,
            paidAt: now,
        };
        store.billing.unshift(bill);

        for (const item of items) {
            const inv = store.inventory.find((i) => i.id === item.id);
            const qty = Number(item.qty) || 0;
            if (inv && qty > 0) {
                inv.stock = Math.max(0, (Number(inv.stock) || 0) - qty);
                inv.status = inv.stock <= 0 ? 'Out of Stock' : inv.stock < 10 ? 'Low Stock' : 'In Stock';
                inv.lastUpdated = now;
            }
        }

        if (body.patientId) {
            store.records.unshift({
                id: genId('REC-'),
                hospitalId: body.hospitalId || body.tenantId,
                tenantId: body.tenantId || body.hospitalId,
                patientId: body.patientId,
                patientName: body.patientName,
                patientMobile: body.patientMobile,
                doctorName: body.doctorName || 'Self',
                type: 'PHARMACY',
                diagnosis: 'Pharmacy Purchase',
                referenceId: billId,
                itemCount: body.itemCount ?? items.length,
                totalAmount: Number(body.totalAmount) || 0,
                data: { diagnosis: 'Pharmacy Purchase' },
                items,
                date: now,
                createdAt: now,
            });
            emitStaticTable('records');
        }

        saveStore(store);
        emitStaticTable('billing');
        emitStaticTable('inventory');
        return { success: true, id: billId };
    }
    if (pathOnly.startsWith('/billing/') && pathOnly.endsWith('/status') && method === 'PATCH') {
        const id = decodeURIComponent(pathOnly.split('/')[2]);
        const bill = store.billing.find((b) => b.id === id);
        if (bill) {
            bill.status = body.status;
            bill.paidAt = now;
            saveStore(store);
            emitStaticTable('billing');
        }
        return { success: true };
    }

    // --- RECORDS, VITALS, LABS, NOTIFICATIONS ---
    if (pathOnly === '/records' && method === 'GET') {
        const patientId = params.get('patientId');
        const hosp = params.get('hospitalId');
        const type = params.get('type');
        return store.records.filter(
            (r) =>
                (!patientId || r.patientId === patientId) &&
                (!hosp || r.hospitalId === hosp || r.tenantId === hosp) &&
                (!type || r.type === type)
        );
    }
    if (pathOnly === '/records' && method === 'POST') {
        const rec = { id: genId('REC-'), date: now, createdAt: now, ...body };
        store.records.unshift(rec);
        saveStore(store);
        emitStaticTable('records');
        return { success: true, id: rec.id, record: rec };
    }
    if (pathOnly === '/vitals' && method === 'GET') {
        const pid = params.get('patientId');
        return store.vitals.filter((v) => !pid || v.patientId === pid);
    }
    if (pathOnly === '/vitals' && method === 'POST') {
        const v = { id: genId('VIT-'), recordedAt: now, ...body };
        store.vitals.unshift(v);
        saveStore(store);
        emitStaticTable('vitals');
        return { success: true, id: v.id, vitals: v };
    }
    if (pathOnly === '/lab-requests' && method === 'GET') {
        const hosp = params.get('hospitalId');
        return store.lab_requests.filter((l) => !hosp || l.hospitalId === hosp || l.tenantId === hosp);
    }
    if (pathOnly === '/lab-requests' && method === 'POST') {
        const l = { id: genId('LAB-'), status: 'Pending', requestedAt: now, createdAt: now, ...body };
        store.lab_requests.unshift(l);
        saveStore(store);
        emitStaticTable('lab_requests');
        return { success: true, id: l.id };
    }
    if (pathOnly === '/notifications' && method === 'GET') {
        const recipientId = params.get('recipientId');
        return store.notifications.filter((n) => !recipientId || n.recipientId === recipientId);
    }
    if (pathOnly === '/notifications' && method === 'POST') {
        const n = { id: genId('NOTIF-'), unread: true, createdAt: now, ...body };
        store.notifications.unshift(n);
        saveStore(store);
        emitStaticTable('notifications');
        return { success: true, id: n.id };
    }

    // --- DOCTOR SETTINGS & STATS ---
    if (pathOnly.startsWith('/doctors/settings/')) {
        const doctorId = decodeURIComponent(pathOnly.split('/')[3]);
        if (method === 'GET') return store.doctor_settings[doctorId] || {};
        if (method === 'PUT') {
            store.doctor_settings[doctorId] = body.settings || {};
            saveStore(store);
            emitStaticTable('doctor_settings');
            return { success: true };
        }
    }
    if (pathOnly === '/doctor/patients' && method === 'GET') {
        const doctorId = params.get('doctorId');
        const hosp = params.get('hospitalId');
        const ids = new Set(
            store.appointments
                .filter((a) => (!doctorId || a.doctorId === doctorId) && (!hosp || a.hospitalId === hosp))
                .map((a) => a.patientId)
        );
        return store.patients.filter((p) => ids.has(p.id) || (!hosp && store.patients.includes(p))).map(stripSecrets);
    }
    if (pathOnly === '/dashboard/stats' && method === 'GET') {
        const hosp = params.get('hospitalId');
        const appts = store.appointments.filter((a) => !hosp || a.hospitalId === hosp || a.tenantId === hosp);
        const pts = store.patients.filter((p) => !hosp || p.hospitalId === hosp || p.tenantId === hosp);
        const todayStr = new Date().toDateString();
        return {
            todayAppointments: appts.filter((a) => new Date(a.date).toDateString() === todayStr).length,
            totalPatients: pts.length,
            pendingApproval: appts.filter((a) => a.status === 'Pending').length,
            waitingQueue: appts.filter((a) => a.status === 'Waiting').length,
        };
    }

    return [];
}
