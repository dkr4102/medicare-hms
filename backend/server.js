const express = require('express');
const cors = require('cors');
const crypto = require('crypto');
const admin = require('firebase-admin');
const { db, DB_PATH, safeJsonParse } = require('./db');
const { validateEmailDeliverability } = require('./emailValidator');
const {
    generateTotpSecret,
    verifyTotpCode,
    buildOtpAuthUri,
    signChallengeToken,
    verifyChallengeToken,
} = require('./totp');

const FIREBASE_PROJECT_ID = 'hmedicare-bc719';
const firebaseApp =
    admin.apps.find((a) => a?.name === 'auth-verifier') ||
    admin.initializeApp({ projectId: FIREBASE_PROJECT_ID }, 'auth-verifier');
const firebaseAdminAuth = firebaseApp.auth();

const app = express();
const PORT = 5001;

app.use(cors());
app.use(express.json());

// --- SSE REAL-TIME BROADCAST ---
const sseClients = new Set();

function emitDbChange(table, action = 'update') {
    const payload = JSON.stringify({ table, action, at: Date.now() });
    for (const res of sseClients) {
        try {
            res.write(`event: db_change\ndata: ${payload}\n\n`);
        } catch {
            sseClients.delete(res);
        }
    }
}

function generateId(prefix = '') {
    return `${prefix}${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;
}

// System Logging
function logActivity(message) {
    try {
        const now = new Date();
        db.prepare(`
            INSERT INTO logs (id, time, text, timestamp)
            VALUES (?, ?, ?, ?)
        `).run(generateId('LOG-'), now.toLocaleTimeString(), message, now.toISOString());
        emitDbChange('logs', 'insert');
    } catch (error) {
        console.error('Error logging activity:', error);
    }
}

// Row Mappers (parse JSON fields back to objects expected by React components)
function mapHospital(row) {
    if (!row) return null;
    const { roles_json, ...rest } = row;
    return {
        ...rest,
        roles: safeJsonParse(roles_json, {}),
    };
}

function sanitizePersonRow(row) {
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

function mapUser(row, includePassword = false) {
    if (!row) return null;
    const {
        availability_json,
        password,
        twoFactorSecret: _secret,
        twoFactorPendingSecret: _pending,
        ...rest
    } = row;
    return {
        ...rest,
        ...(includePassword ? { password } : {}),
        twoFactorEnabled: Boolean(row.twoFactorEnabled),
        availability: safeJsonParse(availability_json, undefined),
    };
}

function getTwoFactorHmacSecret() {
    const existing = db.prepare('SELECT value FROM app_config WHERE key = ?').get('totp_challenge_secret');
    if (existing?.value) return existing.value;
    const generated = crypto.randomBytes(32).toString('hex');
    db.prepare('INSERT OR REPLACE INTO app_config (key, value) VALUES (?, ?)').run('totp_challenge_secret', generated);
    return generated;
}

function resolveAccountTableAndRow(userId, role) {
    const table = String(role || '').toLowerCase() === 'patient' ? 'patients' : 'users';
    const row = db.prepare(`SELECT * FROM ${table} WHERE id = ?`).get(userId);
    return { table, row };
}

function buildPortalSessionPayload({ table, row, sessionToken, emailVerified = true }) {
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

    let hospitalName = row.hospitalName || 'Unknown Hospital';
    if (row.hospitalId) {
        const hospitalRow = db.prepare('SELECT name FROM hospitals WHERE id = ?').get(row.hospitalId);
        if (hospitalRow) hospitalName = hospitalRow.name;
    }

    return {
        success: true,
        token: sessionToken || row.id,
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

function mapRecord(row) {
    if (!row) return null;
    const { data_json, items_json, ...rest } = row;
    return {
        ...rest,
        data: safeJsonParse(data_json, {}),
        items: safeJsonParse(items_json, undefined),
    };
}

function mapPrescription(row) {
    if (!row) return null;
    const { medicines_json, ...rest } = row;
    return {
        ...rest,
        medicines: safeJsonParse(medicines_json, []),
    };
}

function mapBilling(row) {
    if (!row) return null;
    const { items_json, ...rest } = row;
    return {
        ...rest,
        items: safeJsonParse(items_json, []),
    };
}

function mapNotification(row) {
    if (!row) return null;
    return {
        ...row,
        unread: Boolean(row.unread),
    };
}

// --- REAL-TIME EVENTS ---
app.get('/api/events', (req, res) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();
    res.write('event: connected\ndata: {"status":"ok"}\n\n');

    sseClients.add(res);
    const keepAlive = setInterval(() => {
        try {
            res.write(': ping\n\n');
        } catch {
            clearInterval(keepAlive);
            sseClients.delete(res);
        }
    }, 25000);

    req.on('close', () => {
        clearInterval(keepAlive);
        sseClients.delete(res);
    });
});

// --- HOSPITALS ---
app.get('/api/hospitals', (req, res) => {
    try {
        const rows = db.prepare('SELECT * FROM hospitals ORDER BY joinedAt DESC').all();
        res.json(rows.map(mapHospital));
    } catch (error) {
        console.error('Error fetching hospitals:', error);
        res.status(500).json({ error: error.message });
    }
});

app.post('/api/hospitals', (req, res) => {
    try {
        const id = req.body.id || Date.now().toString();
        const joinedAt = req.body.joinedAt || new Date().toISOString();
        const { name, email, phone, license, address, password, status = 'Active', roles = {} } = req.body;

        db.prepare(`
            INSERT INTO hospitals (id, name, email, phone, license, address, password, status, roles_json, joinedAt)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).run(id, name, email || null, phone || null, license || null, address || null, password || null, status, JSON.stringify(roles), joinedAt);

        logActivity(`New Hospital Registered: ${name}`);
        emitDbChange('hospitals', 'insert');

        const created = db.prepare('SELECT * FROM hospitals WHERE id = ?').get(id);
        res.json(mapHospital(created));
    } catch (error) {
        console.error('Error adding hospital:', error);
        res.status(500).json({ error: error.message });
    }
});

app.delete('/api/hospitals/:id', (req, res) => {
    try {
        const existing = db.prepare('SELECT * FROM hospitals WHERE id = ?').get(req.params.id);
        if (!existing) {
            return res.status(404).json({ error: 'Hospital not found' });
        }

        db.prepare('DELETE FROM hospitals WHERE id = ?').run(req.params.id);
        logActivity(`Removed Hospital ID: ${req.params.id} (${existing.name})`);
        emitDbChange('hospitals', 'delete');
        res.json({ success: true });
    } catch (error) {
        console.error('Error deleting hospital:', error);
        res.status(500).json({ error: error.message });
    }
});

app.post('/api/hospitals/verify', (req, res) => {
    try {
        const { password } = req.body;
        const row = db.prepare('SELECT * FROM hospitals WHERE password = ?').get(password);
        if (row) {
            const hospital = mapHospital(row);
            res.json({
                success: true,
                hospital: {
                    id: hospital.id,
                    name: hospital.name,
                    email: hospital.email,
                    roles: hospital.roles,
                },
            });
        } else {
            res.status(401).json({ success: false, error: 'Invalid Access Code' });
        }
    } catch (error) {
        console.error('Error verifying hospital:', error);
        res.status(500).json({ error: error.message });
    }
});

// --- USERS / STAFF AUTH ---
app.post('/api/users/register', (req, res) => {
    try {
        const {
            hospitalId,
            hospitalName,
            name,
            email,
            role,
            password,
            firebaseUid,
            specialization,
            qualification,
            experience,
            consultationFee,
            bio,
            contact,
        } = req.body;

        const existing = db.prepare('SELECT id FROM users WHERE LOWER(email) = LOWER(?)').get(email);
        if (existing) {
            return res.status(400).json({ error: 'User already registered' });
        }

        let resolvedHospitalName = hospitalName || null;
        if (!resolvedHospitalName && hospitalId) {
            const h = db.prepare('SELECT name FROM hospitals WHERE id = ?').get(hospitalId);
            if (h) resolvedHospitalName = h.name;
        }

        const id = Date.now().toString();
        const now = new Date().toISOString();

        db.prepare(`
            INSERT INTO users (
                id, firebaseUid, hospitalId, hospitalName, name, email, password, role,
                specialization, qualification, experience, consultationFee, bio, contact,
                joinedAt, createdAt, updatedAt
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).run(
            id,
            firebaseUid || null,
            hospitalId || null,
            resolvedHospitalName,
            name,
            email,
            firebaseUid ? null : (password || null),
            role || 'doctor',
            specialization || null,
            qualification || null,
            experience || null,
            consultationFee != null ? Number(consultationFee) : 500,
            bio || null,
            contact || null,
            now,
            now,
            now
        );

        logActivity(`New User Registered: ${name} (${role}) for Hospital ID: ${hospitalId}`);
        emitDbChange('users', 'insert');

        const created = db.prepare('SELECT * FROM users WHERE id = ?').get(id);
        res.json({ success: true, user: mapUser(created) });
    } catch (error) {
        console.error('Error registering user:', error);
        res.status(500).json({ error: error.message });
    }
});

app.get('/api/users', (req, res) => {
    try {
        const { hospitalId, role } = req.query;
        const clauses = [];
        const params = [];

        if (hospitalId) {
            clauses.push('hospitalId = ?');
            params.push(hospitalId);
        }
        if (role) {
            clauses.push('LOWER(role) = LOWER(?)');
            params.push(role);
        }

        const whereSql = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
        const rows = db.prepare(`SELECT * FROM users ${whereSql} ORDER BY joinedAt DESC`).all(...params);
        res.json(rows.map((r) => mapUser(r, false)));
    } catch (error) {
        console.error('Error getting users:', error);
        res.status(500).json({ error: error.message });
    }
});

app.delete('/api/users/:id', (req, res) => {
    try {
        const info = db.prepare('DELETE FROM users WHERE id = ?').run(req.params.id);
        if (info.changes === 0) {
            return res.status(404).json({ error: 'User not found' });
        }
        emitDbChange('users', 'delete');
        res.json({ success: true });
    } catch (error) {
        console.error('Error deleting user:', error);
        res.status(500).json({ error: error.message });
    }
});

app.post('/api/admin/login', (req, res) => {
    try {
        const { email, password } = req.body;
        const user = db.prepare('SELECT * FROM users WHERE LOWER(email) = LOWER(?)').get(email);

        if (user && !user.firebaseUid && user.password === password) {
            if (String(user.role || '').toLowerCase() !== 'admin') {
                return res.status(403).json({ success: false, error: 'Access Denied: Not an Admin' });
            }
            logActivity(`Admin Logged In: ${user.name}`);
            return res.json({
                success: true,
                canMigrateToFirebase: true,
                user: {
                    id: user.id,
                    name: user.name,
                    email: user.email,
                    role: 'admin',
                },
            });
        }
        return res.status(401).json({ success: false, error: 'Invalid Admin Credentials' });
    } catch (error) {
        console.error('Error admin login:', error);
        res.status(500).json({ error: error.message });
    }
});

app.post('/api/users/login', (req, res) => {
    try {
        const { email, password } = req.body;
        const user = db.prepare('SELECT * FROM users WHERE LOWER(email) = LOWER(?)').get(email);

        if (user && !user.firebaseUid && user.password === password) {
            let hospitalName = user.hospitalName || 'Unknown Hospital';
            if (user.hospitalId) {
                const hospitalRow = db.prepare('SELECT name FROM hospitals WHERE id = ?').get(user.hospitalId);
                if (hospitalRow) hospitalName = hospitalRow.name;
            }
            logActivity(`User Logged In: ${user.name} (${user.role})`);
            return res.json({
                success: true,
                canMigrateToFirebase: true,
                user: {
                    id: user.id,
                    name: user.name,
                    email: user.email,
                    role: user.role,
                    hospitalId: user.hospitalId,
                    hospitalName,
                    specialization: user.specialization,
                    consultationFee: user.consultationFee,
                },
            });
        }
        return res.status(401).json({ success: false, error: 'Invalid Email or Password' });
    } catch (error) {
        console.error('Error logging in:', error);
        res.status(500).json({ error: error.message });
    }
});

// Validate real email syntax, block disposable providers, and check live DNS MX servers
app.post('/api/auth/validate-email', async (req, res) => {
    try {
        const result = await validateEmailDeliverability(req.body?.email);
        return res.json(result);
    } catch (error) {
        console.error('Email validation error:', error);
        return res.status(500).json({ valid: false, reason: 'Failed to validate email domain' });
    }
});

// Verify Firebase ID token, enforce email verification & 2FA challenge, and sync with SQLite
app.post('/api/auth/firebase-sync', async (req, res) => {
    try {
        const bearerToken = req.headers.authorization?.startsWith('Bearer ')
            ? req.headers.authorization.slice(7)
            : null;
        const idToken = req.body?.idToken || bearerToken;

        if (!idToken) {
            return res.status(401).json({ success: false, error: 'Missing Firebase ID token' });
        }

        const decoded = await firebaseAdminAuth.verifyIdToken(idToken);
        const uid = decoded.uid;
        const email = decoded.email;
        const emailVerified = Boolean(decoded.email_verified);
        const portal = (req.body?.portal || 'patient').toLowerCase();
        const now = new Date().toISOString();

        if (!email) {
            return res.status(400).json({ success: false, error: 'Firebase account does not have an email address' });
        }

        const isSeededDemoAdmin = portal === 'admin' && email.toLowerCase() === 'admin@hms.com';
        if (!emailVerified && !isSeededDemoAdmin) {
            return res.status(403).json({
                success: false,
                requiresEmailVerification: true,
                email,
                error: 'Email verification required. Open the Firebase verification link sent to your inbox to prove this email exists.',
            });
        }

        let table = 'patients';
        let account = null;

        if (portal === 'patient') {
            account = db.prepare('SELECT * FROM patients WHERE firebaseUid = ? OR LOWER(email) = LOWER(?)').get(uid, email);

            if (account) {
                if (!account.firebaseUid || account.password) {
                    db.prepare('UPDATE patients SET firebaseUid = ?, password = NULL, updatedAt = ? WHERE id = ?').run(
                        uid,
                        now,
                        account.id
                    );
                    account = db.prepare('SELECT * FROM patients WHERE id = ?').get(account.id);
                }
            } else {
                const newId = 'PT-' + Date.now().toString().slice(-6);
                const fallbackName = (req.body?.name || decoded.name || email.split('@')[0] || 'Patient').trim();
                const phone = req.body?.phone || null;

                db.prepare(`
                    INSERT INTO patients (id, firebaseUid, name, email, phone, password, role, age, weight, bloodGroup, registeredAt, createdAt, updatedAt)
                    VALUES (?, ?, ?, ?, ?, NULL, 'patient', '--', '--', '--', ?, ?, ?)
                `).run(newId, uid, fallbackName, email, phone, now, now, now);

                account = db.prepare('SELECT * FROM patients WHERE id = ?').get(newId);
                emitDbChange('patients', 'insert');
            }
        } else {
            table = 'users';
            account = db.prepare('SELECT * FROM users WHERE firebaseUid = ? OR LOWER(email) = LOWER(?)').get(uid, email);
            if (!account) {
                return res.status(404).json({
                    success: false,
                    error: 'No hospital or admin profile found for this email. Register with a hospital access code first.',
                });
            }

            const roleLower = String(account.role || '').toLowerCase();
            if (portal === 'admin' && roleLower !== 'admin') {
                return res.status(403).json({ success: false, error: 'Access Denied: Not an Admin' });
            }

            if (!account.firebaseUid || account.password) {
                db.prepare('UPDATE users SET firebaseUid = ?, password = NULL, updatedAt = ? WHERE id = ?').run(
                    uid,
                    now,
                    account.id
                );
                account = db.prepare('SELECT * FROM users WHERE id = ?').get(account.id);
            }
        }

        // Enforce 2-Factor Authentication (TOTP) challenge if enabled on this account
        if (Boolean(account.twoFactorEnabled) && account.twoFactorSecret) {
            const challengeToken = signChallengeToken(
                {
                    uid,
                    email: account.email,
                    portal,
                    table,
                    recordId: account.id,
                    emailVerified,
                    sessionToken: table === 'patients' ? account.id : idToken,
                },
                getTwoFactorHmacSecret(),
                300
            );
            return res.json({
                success: false,
                requiresTwoFactor: true,
                challengeToken,
                email: account.email,
                role: table === 'patients' ? 'patient' : account.role,
                name: account.name,
            });
        }

        logActivity(`${table === 'patients' ? 'Patient' : 'User'} Authenticated via Firebase: ${account.name} (${table === 'patients' ? 'patient' : account.role})`);
        return res.json(
            buildPortalSessionPayload({
                table,
                row: account,
                sessionToken: table === 'patients' ? account.id : idToken,
                emailVerified,
            })
        );
    } catch (error) {
        console.error('Firebase sync error:', error);
        const isTokenError = error?.code?.startsWith('auth/') || /token|jwt/i.test(error?.message || '');
        return res.status(isTokenError ? 401 : 500).json({
            success: false,
            error: isTokenError ? 'Invalid or expired Firebase authentication session' : error.message,
        });
    }
});

// Complete login after verifying 6-digit TOTP authenticator code
app.post('/api/auth/2fa/verify-login', (req, res) => {
    try {
        const { challengeToken, code } = req.body || {};
        const challenge = verifyChallengeToken(challengeToken, getTwoFactorHmacSecret());
        if (!challenge) {
            return res.status(401).json({ success: false, error: '2FA session expired. Please sign in again.' });
        }

        const { table, recordId, sessionToken, emailVerified } = challenge;
        if (!['patients', 'users'].includes(table)) {
            return res.status(400).json({ success: false, error: 'Invalid 2FA challenge target' });
        }

        const row = db.prepare(`SELECT * FROM ${table} WHERE id = ?`).get(recordId);
        if (!row || !row.twoFactorEnabled || !row.twoFactorSecret) {
            return res.status(400).json({ success: false, error: '2FA is not active for this account' });
        }

        if (!verifyTotpCode(row.twoFactorSecret, code)) {
            return res.status(401).json({ success: false, error: 'Invalid 6-digit authenticator code. Please try again.' });
        }

        logActivity(`${row.name} verified 2-Factor Authentication`);
        return res.json(
            buildPortalSessionPayload({
                table,
                row,
                sessionToken,
                emailVerified: Boolean(emailVerified),
            })
        );
    } catch (error) {
        console.error('2FA verify-login error:', error);
        return res.status(500).json({ success: false, error: error.message });
    }
});

app.get('/api/auth/2fa/status', (req, res) => {
    try {
        const { userId, role } = req.query;
        if (!userId) return res.status(400).json({ error: 'userId is required' });
        const { row } = resolveAccountTableAndRow(userId, role);
        if (!row) return res.status(404).json({ error: 'Account not found' });
        return res.json({
            enabled: Boolean(row.twoFactorEnabled),
            email: row.email,
        });
    } catch (error) {
        return res.status(500).json({ error: error.message });
    }
});

app.post('/api/auth/2fa/setup', (req, res) => {
    try {
        const { userId, role } = req.body || {};
        if (!userId) return res.status(400).json({ success: false, error: 'userId is required' });
        const { table, row } = resolveAccountTableAndRow(userId, role);
        if (!row) {
            return res.status(404).json({
                success: false,
                error: 'Demo placeholder accounts cannot enroll 2FA. Please sign in with a registered account.',
            });
        }

        const secret = generateTotpSecret();
        const now = new Date().toISOString();
        db.prepare(`UPDATE ${table} SET twoFactorPendingSecret = ?, updatedAt = ? WHERE id = ?`).run(secret, now, row.id);

        const otpauthUri = buildOtpAuthUri({ secret, email: row.email || row.name });
        return res.json({
            success: true,
            secret,
            otpauthUri,
            email: row.email,
        });
    } catch (error) {
        console.error('2FA setup error:', error);
        return res.status(500).json({ success: false, error: error.message });
    }
});

app.post('/api/auth/2fa/enable', (req, res) => {
    try {
        const { userId, role, code } = req.body || {};
        if (!userId || !code) {
            return res.status(400).json({ success: false, error: 'userId and 6-digit code are required' });
        }
        const { table, row } = resolveAccountTableAndRow(userId, role);
        if (!row || !row.twoFactorPendingSecret) {
            return res.status(400).json({ success: false, error: 'Start 2FA setup first before verifying a code.' });
        }

        if (!verifyTotpCode(row.twoFactorPendingSecret, code)) {
            return res.status(400).json({ success: false, error: 'Invalid 6-digit code from your authenticator app.' });
        }

        const now = new Date().toISOString();
        db.prepare(
            `UPDATE ${table} SET twoFactorEnabled = 1, twoFactorSecret = twoFactorPendingSecret, twoFactorPendingSecret = NULL, updatedAt = ? WHERE id = ?`
        ).run(now, row.id);

        logActivity(`2-Factor Authentication enabled for ${row.name}`);
        return res.json({ success: true, enabled: true });
    } catch (error) {
        console.error('2FA enable error:', error);
        return res.status(500).json({ success: false, error: error.message });
    }
});

app.post('/api/auth/2fa/disable', (req, res) => {
    try {
        const { userId, role, code } = req.body || {};
        if (!userId || !code) {
            return res.status(400).json({ success: false, error: 'Enter your current 6-digit 2FA code to disable 2FA.' });
        }
        const { table, row } = resolveAccountTableAndRow(userId, role);
        if (!row || !row.twoFactorEnabled || !row.twoFactorSecret) {
            return res.status(400).json({ success: false, error: '2FA is not currently enabled on this account.' });
        }

        if (!verifyTotpCode(row.twoFactorSecret, code)) {
            return res.status(401).json({ success: false, error: 'Incorrect 6-digit 2FA code.' });
        }

        const now = new Date().toISOString();
        db.prepare(
            `UPDATE ${table} SET twoFactorEnabled = 0, twoFactorSecret = NULL, twoFactorPendingSecret = NULL, updatedAt = ? WHERE id = ?`
        ).run(now, row.id);

        logActivity(`2-Factor Authentication disabled for ${row.name}`);
        return res.json({ success: true, enabled: false });
    } catch (error) {
        console.error('2FA disable error:', error);
        return res.status(500).json({ success: false, error: error.message });
    }
});

// --- APPOINTMENT MANAGEMENT ---
app.post('/api/appointments', (req, res) => {
    try {
        const d = req.body;
        const hospitalId = d.hospitalId || d.tenantId;
        if (!hospitalId || !d.patientId || !d.doctorId || !d.date || !d.time) {
            return res.status(400).json({ error: 'Missing required fields' });
        }

        const id = d.id || generateId('APT-');
        const now = new Date().toISOString();

        db.prepare(`
            INSERT INTO appointments (
                id, hospitalId, tenantId, patientId, patientName, patientPhone, mobile,
                doctorId, doctorName, doctorSpecialization, date, time, duration,
                consultType, reason, symptoms, status, notes, createdFrom, bookedAt, createdAt, updatedAt
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).run(
            id,
            hospitalId,
            d.tenantId || hospitalId,
            d.patientId,
            d.patientName || null,
            d.patientPhone || d.mobile || null,
            d.mobile || d.patientPhone || null,
            d.doctorId,
            d.doctorName || null,
            d.doctorSpecialization || null,
            d.date,
            d.time,
            d.duration ? Number(d.duration) : 30,
            d.consultType || 'In-Person',
            d.reason || null,
            d.symptoms || d.reason || null,
            d.status || 'Pending',
            d.notes || null,
            d.createdFrom || null,
            d.bookedAt || now,
            now,
            now
        );

        logActivity(`New Appointment Booked: Patient ${d.patientId} with Doctor ${d.doctorId}`);
        emitDbChange('appointments', 'insert');

        const created = db.prepare('SELECT * FROM appointments WHERE id = ?').get(id);
        res.json({ success: true, id, appointment: created });
    } catch (error) {
        console.error('Error booking appointment:', error);
        res.status(500).json({ error: error.message });
    }
});

app.get('/api/appointments', (req, res) => {
    try {
        const { hospitalId, tenantId, doctorId, patientId, phone, status } = req.query;
        const clauses = [];
        const params = [];

        const hosp = hospitalId || tenantId;
        if (hosp) {
            clauses.push('(tenantId = ? OR hospitalId = ?)');
            params.push(hosp, hosp);
        }
        if (doctorId) {
            clauses.push('doctorId = ?');
            params.push(doctorId);
        }
        if (patientId) {
            clauses.push('patientId = ?');
            params.push(patientId);
        }
        if (phone) {
            clauses.push('(patientPhone = ? OR mobile = ?)');
            params.push(phone, phone);
        }
        if (status) {
            const list = String(status).split(',').map((s) => s.trim()).filter(Boolean);
            if (list.length > 0) {
                clauses.push(`status IN (${list.map(() => '?').join(',')})`);
                params.push(...list);
            }
        }

        const whereSql = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
        const rows = db.prepare(`SELECT * FROM appointments ${whereSql} ORDER BY createdAt DESC`).all(...params);
        res.json(rows);
    } catch (error) {
        console.error('Error fetching appointments:', error);
        res.status(500).json({ error: error.message });
    }
});

app.patch('/api/appointments/:id/status', (req, res) => {
    try {
        const { id } = req.params;
        const allowed = ['status', 'doctorId', 'doctorName', 'time', 'approvedBy', 'approvedAt', 'rejectedAt', 'rejectionReason', 'notes'];
        const updates = [];
        const params = [];

        for (const key of allowed) {
            if (req.body[key] !== undefined) {
                updates.push(`${key} = ?`);
                params.push(req.body[key]);
            }
        }
        updates.push('updatedAt = ?');
        params.push(new Date().toISOString());
        params.push(id);

        db.prepare(`UPDATE appointments SET ${updates.join(', ')} WHERE id = ?`).run(...params);
        if (req.body.status) {
            logActivity(`Appointment ${id} status updated to ${req.body.status}`);
        }
        emitDbChange('appointments', 'update');
        res.json({ success: true });
    } catch (error) {
        console.error('Error updating appointment status:', error);
        res.status(500).json({ error: error.message });
    }
});

// --- PATIENT MANAGEMENT & AUTH ---
app.get('/api/patients', (req, res) => {
    try {
        const { hospitalId, tenantId, phone, includeAll } = req.query;
        const hosp = hospitalId || tenantId;

        let rows;
        if (phone) {
            let clean = String(phone).trim();
            if (clean.length === 11 && clean.startsWith('0')) clean = clean.substring(1);
            rows = db.prepare('SELECT * FROM patients WHERE phone = ? OR phone = ?').all(phone, clean);
        } else if (hosp && includeAll !== 'true') {
            rows = db.prepare(`
                SELECT DISTINCT p.* FROM patients p
                LEFT JOIN appointments a ON a.patientId = p.id
                WHERE p.tenantId = ? OR p.hospitalId = ? OR a.tenantId = ? OR a.hospitalId = ?
                ORDER BY COALESCE(p.updatedAt, p.createdAt, p.registeredAt) DESC
            `).all(hosp, hosp, hosp, hosp);
        } else {
            rows = db.prepare('SELECT * FROM patients ORDER BY COALESCE(updatedAt, createdAt, registeredAt) DESC').all();
        }

        const safePatients = rows.map(sanitizePersonRow);
        res.json(safePatients);
    } catch (error) {
        console.error('Error getting patients:', error);
        res.status(500).json({ error: error.message });
    }
});

app.post('/api/patients', (req, res) => {
    try {
        const d = req.body;
        const id = d.id || 'PT-' + Date.now().toString().slice(-6);
        const now = new Date().toISOString();

        db.prepare(`
            INSERT INTO patients (
                id, hospitalId, tenantId, name, email, phone, password, role,
                age, gender, weight, height, bloodGroup, allergies, conditions,
                address, emergencyContactName, emergencyContactPhone, status,
                registeredAt, createdAt, updatedAt
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).run(
            id,
            d.hospitalId || null,
            d.tenantId || d.hospitalId || null,
            d.name,
            d.email || null,
            d.phone || null,
            d.password || null,
            'patient',
            d.age != null ? String(d.age) : '--',
            d.gender || null,
            d.weight != null ? String(d.weight) : '--',
            d.height != null ? String(d.height) : null,
            d.bloodGroup || '--',
            d.allergies || null,
            d.conditions || null,
            d.address || null,
            d.emergencyContactName || null,
            d.emergencyContactPhone || null,
            d.status || 'Stable',
            now,
            now,
            now
        );

        logActivity(`New Patient Registered: ${d.name} (Hospital: ${d.hospitalId || 'Self'})`);
        emitDbChange('patients', 'insert');
        const created = db.prepare('SELECT * FROM patients WHERE id = ?').get(id);
        res.json({ success: true, patient: sanitizePersonRow(created) });
    } catch (error) {
        console.error('Error registering patient:', error);
        res.status(500).json({ error: error.message });
    }
});

app.post('/api/patient/login', (req, res) => {
    try {
        const { email, password } = req.body;
        const patient = db.prepare('SELECT * FROM patients WHERE LOWER(email) = LOWER(?)').get(email);

        if (patient && !patient.firebaseUid && patient.password === password) {
            logActivity(`Patient Logged In: ${patient.name}`);
            return res.json({
                success: true,
                canMigrateToFirebase: true,
                token: patient.id,
                user: {
                    id: patient.id,
                    name: patient.name,
                    email: patient.email,
                    phone: patient.phone,
                    role: 'patient',
                },
            });
        }
        return res.status(401).json({ success: false, error: 'Invalid Email or Password' });
    } catch (error) {
        console.error('Error patient login:', error);
        res.status(500).json({ error: error.message });
    }
});

app.get('/api/patient/profile', (req, res) => {
    try {
        const authHeader = req.headers.authorization;
        if (!authHeader) return res.status(401).json({ error: 'No Token' });

        const token = authHeader.split(' ')[1];
        const patient = db.prepare('SELECT * FROM patients WHERE id = ?').get(token);

        if (patient) {
            res.json({ success: true, profile: sanitizePersonRow(patient) });
        } else {
            res.status(404).json({ error: 'Patient Not Found via Token' });
        }
    } catch (error) {
        console.error('Error getting patient profile:', error);
        res.status(500).json({ error: error.message });
    }
});

app.post('/api/patient/register', (req, res) => {
    try {
        const { name, email, phone, password, firebaseUid } = req.body;
        const existing = db.prepare('SELECT id FROM patients WHERE LOWER(email) = LOWER(?)').get(email);
        if (existing) {
            return res.status(400).json({ success: false, error: 'Email already registered' });
        }

        const id = 'PT-' + Date.now().toString().slice(-6);
        const now = new Date().toISOString();

        db.prepare(`
            INSERT INTO patients (id, firebaseUid, name, email, phone, password, role, age, weight, bloodGroup, registeredAt, createdAt, updatedAt)
            VALUES (?, ?, ?, ?, ?, ?, 'patient', '--', '--', '--', ?, ?, ?)
        `).run(id, firebaseUid || null, name, email, phone || null, firebaseUid ? null : (password || null), now, now, now);

        logActivity(`New Patient Signed Up: ${name}`);
        emitDbChange('patients', 'insert');
        const created = db.prepare('SELECT * FROM patients WHERE id = ?').get(id);
        res.json({ success: true, patient: sanitizePersonRow(created) });
    } catch (error) {
        console.error('Error registering patient self-service:', error);
        res.status(500).json({ error: error.message });
    }
});

// Generic profile endpoints used by db_service
app.get('/api/profile/:collectionName/:id', (req, res) => {
    try {
        const { collectionName, id } = req.params;
        if (!['patients', 'users'].includes(collectionName)) {
            return res.status(400).json({ error: 'Invalid collection' });
        }
        const row = db.prepare(`SELECT * FROM ${collectionName} WHERE id = ?`).get(id);
        if (!row) return res.status(404).json({ error: 'Not found' });
        res.json(sanitizePersonRow(row));
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

function updateDynamicRow(tableName, id, body) {
    const columns = db.prepare(`PRAGMA table_info(${tableName})`).all().map((c) => c.name);
    const sets = [];
    const params = [];
    const restrictedCols = new Set(['id', 'twoFactorEnabled', 'twoFactorSecret', 'twoFactorPendingSecret', 'firebaseUid', 'password']);

    for (const [key, val] of Object.entries(body || {})) {
        if (val !== undefined && !restrictedCols.has(key) && columns.includes(key)) {
            sets.push(`${key} = ?`);
            params.push(typeof val === 'object' && val !== null ? JSON.stringify(val) : val);
        }
    }
    if (columns.includes('updatedAt')) {
        sets.push('updatedAt = ?');
        params.push(new Date().toISOString());
    }
    if (sets.length === 0) return;

    params.push(id);
    db.prepare(`UPDATE ${tableName} SET ${sets.join(', ')} WHERE id = ?`).run(...params);
}

app.patch('/api/profile/:collectionName/:id', (req, res) => {
    try {
        const { collectionName, id } = req.params;
        if (!['patients', 'users'].includes(collectionName)) {
            return res.status(400).json({ error: 'Invalid collection' });
        }
        updateDynamicRow(collectionName, id, req.body);
        emitDbChange(collectionName, 'update');
        res.json({ success: true });
    } catch (error) {
        console.error('Error updating profile:', error);
        res.status(500).json({ error: error.message });
    }
});

app.patch('/api/users/profile/:id', (req, res) => {
    try {
        updateDynamicRow('users', req.params.id, req.body);
        emitDbChange('users', 'update');
        res.json({ success: true });
    } catch (error) {
        console.error('Error updating user profile:', error);
        res.status(500).json({ error: error.message });
    }
});

app.patch('/api/patient/profile/:id', (req, res) => {
    try {
        updateDynamicRow('patients', req.params.id, req.body);
        emitDbChange('patients', 'update');
        res.json({ success: true });
    } catch (error) {
        console.error('Error updating patient profile:', error);
        res.status(500).json({ error: error.message });
    }
});

// --- PHARMACY MANAGEMENT ---
app.get('/api/prescriptions', (req, res) => {
    try {
        const hosp = req.query.hospitalId || req.query.tenantId;
        if (!hosp) return res.status(400).json({ error: 'Hospital ID required' });

        const rows = db.prepare('SELECT * FROM prescriptions WHERE tenantId = ? OR hospitalId = ? ORDER BY createdAt DESC').all(hosp, hosp);
        res.json(rows.map(mapPrescription));
    } catch (error) {
        console.error('Error fetching prescriptions:', error);
        res.status(500).json({ error: error.message });
    }
});

app.post('/api/prescriptions', (req, res) => {
    try {
        const d = req.body;
        const id = d.id || 'RX-' + Date.now();
        const now = new Date().toISOString();
        const hosp = d.hospitalId || d.tenantId || null;

        db.prepare(`
            INSERT INTO prescriptions (
                id, hospitalId, tenantId, patientId, patientName, doctorId, doctorName,
                appointmentId, diagnosis, medicines_json, status, issuedAt, createdAt, updatedAt
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).run(
            id,
            hosp,
            d.tenantId || hosp,
            d.patientId || null,
            d.patientName || null,
            d.doctorId || null,
            d.doctorName || null,
            d.appointmentId || null,
            d.diagnosis || null,
            JSON.stringify(d.medicines || []),
            d.status || 'Pending',
            d.issuedAt || now,
            now,
            now
        );

        logActivity(`Prescription Issued: ${id} (Hospital: ${hosp})`);
        emitDbChange('prescriptions', 'insert');
        const created = db.prepare('SELECT * FROM prescriptions WHERE id = ?').get(id);
        res.json({ success: true, id, prescription: mapPrescription(created) });
    } catch (error) {
        console.error('Error adding prescription:', error);
        res.status(500).json({ error: error.message });
    }
});

app.patch('/api/prescriptions/:id/status', (req, res) => {
    try {
        db.prepare('UPDATE prescriptions SET status = ?, updatedAt = ? WHERE id = ?')
            .run(req.body.status, new Date().toISOString(), req.params.id);
        emitDbChange('prescriptions', 'update');
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Inventory
app.get('/api/inventory', (req, res) => {
    try {
        const hosp = req.query.hospitalId || req.query.tenantId;
        if (!hosp) return res.status(400).json({ error: 'Hospital ID required' });

        const rows = db.prepare('SELECT * FROM inventory WHERE tenantId = ? OR hospitalId = ? ORDER BY name ASC').all(hosp, hosp);
        res.json(rows);
    } catch (error) {
        console.error('Error fetching inventory:', error);
        res.status(500).json({ error: error.message });
    }
});

app.post('/api/inventory', (req, res) => {
    try {
        const d = req.body;
        const id = d.id || 'MED-' + Date.now();
        const now = new Date().toISOString();
        const hosp = d.hospitalId || d.tenantId || null;

        db.prepare(`
            INSERT OR REPLACE INTO inventory (
                id, hospitalId, tenantId, name, category, stock, price, expiry,
                supplier, minLevel, status, createdAt, lastUpdated
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, COALESCE((SELECT createdAt FROM inventory WHERE id = ?), ?), ?)
        `).run(
            id,
            hosp,
            d.tenantId || hosp,
            d.name,
            d.category || null,
            d.stock != null ? Number(d.stock) : 0,
            d.price != null ? Number(d.price) : 0,
            d.expiry || null,
            d.supplier || null,
            d.minLevel != null ? Number(d.minLevel) : 10,
            d.status || ((Number(d.stock) || 0) < 10 ? 'Low Stock' : 'In Stock'),
            id,
            now,
            now
        );

        emitDbChange('inventory', 'upsert');
        const item = db.prepare('SELECT * FROM inventory WHERE id = ?').get(id);
        res.json({ success: true, id, item });
    } catch (error) {
        console.error('Error updating inventory:', error);
        res.status(500).json({ error: error.message });
    }
});

app.patch('/api/inventory/:id/stock', (req, res) => {
    try {
        const delta = Number(req.body.delta) || 0;
        const now = new Date().toISOString();
        db.prepare(`
            UPDATE inventory
            SET stock = MAX(0, stock + ?),
                status = CASE WHEN MAX(0, stock + ?) < 10 THEN 'Low Stock' ELSE 'In Stock' END,
                lastUpdated = ?
            WHERE id = ?
        `).run(delta, delta, now, req.params.id);

        emitDbChange('inventory', 'update');
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.delete('/api/inventory/:id', (req, res) => {
    try {
        db.prepare('DELETE FROM inventory WHERE id = ?').run(req.params.id);
        emitDbChange('inventory', 'delete');
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// --- BILLING ---
app.get('/api/billing', (req, res) => {
    try {
        const { hospitalId, tenantId, patientId, phone, status, type } = req.query;
        const clauses = [];
        const params = [];

        const hosp = hospitalId || tenantId;
        if (hosp && !patientId && !phone) {
            clauses.push('(tenantId = ? OR hospitalId = ?)');
            params.push(hosp, hosp);
        }
        if (patientId) {
            clauses.push('patientId = ?');
            params.push(patientId);
        }
        if (phone) {
            clauses.push('patientMobile = ?');
            params.push(phone);
        }
        if (status) {
            clauses.push('status = ?');
            params.push(status);
        }
        if (type) {
            clauses.push('type = ?');
            params.push(type);
        }

        const whereSql = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
        const rows = db.prepare(`SELECT * FROM billing ${whereSql} ORDER BY createdAt DESC`).all(...params);
        res.json(rows.map(mapBilling));
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.post('/api/billing', (req, res) => {
    try {
        const d = req.body;
        const id = d.id || generateId('BILL-');
        const now = new Date().toISOString();
        const hosp = d.hospitalId || d.tenantId || null;

        db.prepare(`
            INSERT INTO billing (
                id, hospitalId, tenantId, patientId, patientName, patientMobile, doctorName,
                appointmentId, prescriptionId, sourceId, type, items_json, itemCount,
                subTotal, totalDiscount, totalGST, totalAmount, amount, paymentMode, billingDate,
                status, createdAt, paidAt
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).run(
            id,
            hosp,
            d.tenantId || hosp,
            d.patientId || null,
            d.patientName || null,
            d.patientMobile || null,
            d.doctorName || null,
            d.appointmentId || null,
            d.prescriptionId || null,
            d.sourceId || null,
            d.type || 'Consultation',
            d.items ? JSON.stringify(d.items) : null,
            d.itemCount != null ? Number(d.itemCount) : null,
            d.subTotal != null ? Number(d.subTotal) : null,
            d.totalDiscount != null ? Number(d.totalDiscount) : null,
            d.totalGST != null ? Number(d.totalGST) : null,
            d.totalAmount != null ? Number(d.totalAmount) : (d.amount != null ? Number(d.amount) : null),
            d.amount != null ? Number(d.amount) : (d.totalAmount != null ? Number(d.totalAmount) : null),
            d.paymentMode || null,
            d.billingDate || null,
            d.status || 'Unpaid',
            now,
            d.status === 'Paid' ? now : null
        );

        emitDbChange('billing', 'insert');
        const created = db.prepare('SELECT * FROM billing WHERE id = ?').get(id);
        res.json({ success: true, id, bill: mapBilling(created) });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.post('/api/billing/pharmacy', (req, res) => {
    const d = req.body;
    const billId = generateId('BILL-');
    const now = new Date().toISOString();
    const hosp = d.hospitalId || d.tenantId || null;
    const items = Array.isArray(d.items) ? d.items : [];

    try {
        db.exec('BEGIN');

        db.prepare(`
            INSERT INTO billing (
                id, hospitalId, tenantId, patientId, patientName, patientMobile, doctorName,
                prescriptionId, type, items_json, itemCount, subTotal, totalDiscount, totalGST,
                totalAmount, amount, paymentMode, billingDate, status, createdAt, paidAt
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'Pharmacy', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).run(
            billId,
            hosp,
            d.tenantId || hosp,
            d.patientId || null,
            d.patientName || null,
            d.patientMobile || null,
            d.doctorName || 'Self',
            d.prescriptionId || null,
            JSON.stringify(items),
            d.itemCount != null ? Number(d.itemCount) : items.length,
            d.subTotal != null ? Number(d.subTotal) : 0,
            d.totalDiscount != null ? Number(d.totalDiscount) : 0,
            d.totalGST != null ? Number(d.totalGST) : 0,
            d.totalAmount != null ? Number(d.totalAmount) : 0,
            d.totalAmount != null ? Number(d.totalAmount) : 0,
            d.paymentMode || 'Cash',
            d.billingDate || new Date().toLocaleDateString(),
            d.status || 'Paid',
            now,
            now
        );

        const decStmt = db.prepare(`
            UPDATE inventory
            SET stock = MAX(0, stock - ?),
                status = CASE WHEN MAX(0, stock - ?) < 10 THEN 'Low Stock' ELSE 'In Stock' END,
                lastUpdated = ?
            WHERE id = ?
        `);
        for (const item of items) {
            const qty = Number(item.qty) || 0;
            if (item.id && qty > 0) {
                decStmt.run(qty, qty, now, item.id);
            }
        }

        if (d.patientId) {
            const recId = generateId('REC-');
            db.prepare(`
                INSERT INTO records (
                    id, hospitalId, tenantId, patientId, patientName, patientMobile, doctorName,
                    type, diagnosis, referenceId, itemCount, totalAmount, data_json, items_json, date, createdAt
                ) VALUES (?, ?, ?, ?, ?, ?, ?, 'PHARMACY', 'Pharmacy Purchase', ?, ?, ?, ?, ?, ?, ?)
            `).run(
                recId,
                hosp,
                d.tenantId || hosp,
                d.patientId,
                d.patientName || null,
                d.patientMobile || null,
                d.doctorName || 'Self',
                billId,
                d.itemCount != null ? Number(d.itemCount) : items.length,
                d.totalAmount != null ? Number(d.totalAmount) : 0,
                JSON.stringify({ diagnosis: 'Pharmacy Purchase' }),
                JSON.stringify(items),
                now,
                now
            );
        }

        db.exec('COMMIT');
        emitDbChange('billing', 'insert');
        emitDbChange('inventory', 'update');
        if (d.patientId) emitDbChange('records', 'insert');

        res.json({ success: true, id: billId });
    } catch (error) {
        try {
            db.exec('ROLLBACK');
        } catch {
            // ignore rollback failure
        }
        console.error('Error creating pharmacy bill:', error);
        res.status(500).json({ error: error.message });
    }
});

app.patch('/api/billing/:id/status', (req, res) => {
    try {
        db.prepare('UPDATE billing SET status = ?, paidAt = ? WHERE id = ?')
            .run(req.body.status, new Date().toISOString(), req.params.id);
        emitDbChange('billing', 'update');
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// --- LAB REQUESTS ---
app.get('/api/lab-requests', (req, res) => {
    try {
        const hosp = req.query.hospitalId || req.query.tenantId;
        if (!hosp) return res.status(400).json({ error: 'Hospital ID required' });
        const rows = db.prepare('SELECT * FROM lab_requests WHERE tenantId = ? OR hospitalId = ? ORDER BY createdAt DESC').all(hosp, hosp);
        res.json(rows);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.post('/api/lab-requests', (req, res) => {
    try {
        const d = req.body;
        const id = d.id || 'LAB-' + Date.now();
        const now = new Date().toISOString();
        const hosp = d.hospitalId || d.tenantId || null;

        db.prepare(`
            INSERT INTO lab_requests (id, hospitalId, tenantId, patientId, patientName, doctorId, doctorName, appointmentId, testName, status, requestedAt, createdAt)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).run(id, hosp, d.tenantId || hosp, d.patientId || null, d.patientName || null, d.doctorId || null, d.doctorName || null, d.appointmentId || null, d.testName || null, d.status || 'Pending', now, now);

        emitDbChange('lab_requests', 'insert');
        const created = db.prepare('SELECT * FROM lab_requests WHERE id = ?').get(id);
        res.json({ success: true, id, request: created });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// --- VITALS ---
app.get('/api/vitals', (req, res) => {
    try {
        const { patientId } = req.query;
        if (!patientId) return res.status(400).json({ error: 'Patient ID required' });
        const rows = db.prepare('SELECT * FROM vitals WHERE patientId = ? ORDER BY recordedAt DESC').all(patientId);
        res.json(rows);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.post('/api/vitals', (req, res) => {
    try {
        const d = req.body;
        const id = d.id || 'VIT-' + Date.now();
        const now = new Date().toISOString();
        const hosp = d.hospitalId || d.tenantId || null;

        db.prepare(`
            INSERT INTO vitals (id, patientId, hospitalId, tenantId, bp, heartRate, temp, oxygen, recordedBy, recordedAt)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).run(id, d.patientId || null, hosp, d.tenantId || hosp, d.bp || null, d.heartRate || null, d.temp || null, d.oxygen || null, d.recordedBy || null, now);

        emitDbChange('vitals', 'insert');
        const created = db.prepare('SELECT * FROM vitals WHERE id = ?').get(id);
        res.json({ success: true, record: created });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// --- UNIFIED RECORDS ---
app.get('/api/records', (req, res) => {
    try {
        const { hospitalId, tenantId, patientId, phone, doctorId, type } = req.query;
        const clauses = [];
        const params = [];

        const hosp = hospitalId || tenantId;
        if (hosp && !patientId && !phone) {
            clauses.push('(tenantId = ? OR hospitalId = ?)');
            params.push(hosp, hosp);
        }
        if (patientId) {
            clauses.push('patientId = ?');
            params.push(patientId);
        }
        if (phone) {
            clauses.push('patientMobile = ?');
            params.push(phone);
        }
        if (doctorId) {
            clauses.push('doctorId = ?');
            params.push(doctorId);
        }
        if (type) {
            clauses.push('type = ?');
            params.push(type);
        }

        const whereSql = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
        const rows = db.prepare(`SELECT * FROM records ${whereSql} ORDER BY createdAt DESC, date DESC`).all(...params);
        res.json(rows.map(mapRecord));
    } catch (error) {
        console.error('Error fetching records:', error);
        res.status(500).json({ error: error.message });
    }
});

app.post('/api/records', (req, res) => {
    try {
        const d = req.body;
        const id = d.id || 'REC-' + Date.now();
        const now = new Date().toISOString();
        const hosp = d.hospitalId || d.tenantId || null;

        const dataObj = d.data || {
            diagnosis: d.diagnosis,
            symptoms: d.symptoms,
            notes: d.notes,
            followUp: d.followUp,
        };

        db.prepare(`
            INSERT INTO records (
                id, hospitalId, tenantId, patientId, patientName, patientMobile,
                doctorId, doctorName, appointmentId, type, diagnosis, notes, testName,
                referenceId, itemCount, totalAmount, data_json, items_json, date, createdAt
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).run(
            id,
            hosp,
            d.tenantId || hosp,
            d.patientId || null,
            d.patientName || null,
            d.patientMobile || null,
            d.doctorId || null,
            d.doctorName || null,
            d.appointmentId || null,
            d.type || 'Consultation',
            d.diagnosis || dataObj?.diagnosis || null,
            d.notes || dataObj?.notes || null,
            d.testName || null,
            d.referenceId || null,
            d.itemCount != null ? Number(d.itemCount) : null,
            d.totalAmount != null ? Number(d.totalAmount) : null,
            JSON.stringify(dataObj || {}),
            d.items ? JSON.stringify(d.items) : null,
            d.date || now,
            now
        );

        logActivity(`New Record created: ${d.type || 'Clinical'} for Patient ${d.patientId}`);
        emitDbChange('records', 'insert');
        const created = db.prepare('SELECT * FROM records WHERE id = ?').get(id);
        res.json({ success: true, id, record: mapRecord(created) });
    } catch (error) {
        console.error('Error creating record:', error);
        res.status(500).json({ error: error.message });
    }
});

// --- NOTIFICATIONS ---
app.get('/api/notifications', (req, res) => {
    try {
        const { recipientId } = req.query;
        if (!recipientId) return res.json([]);
        const rows = db.prepare('SELECT * FROM notifications WHERE recipientId = ? ORDER BY createdAt DESC LIMIT 20').all(recipientId);
        res.json(rows.map(mapNotification));
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.post('/api/notifications', (req, res) => {
    try {
        const d = req.body;
        const id = d.id || generateId('NOTIF-');
        const now = new Date().toISOString();

        db.prepare(`
            INSERT INTO notifications (id, recipientId, title, message, type, unread, createdAt)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        `).run(id, d.recipientId || '', d.title || null, d.message || null, d.type || 'info', 1, now);

        emitDbChange('notifications', 'insert');
        res.json({ success: true, id });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// --- DOCTOR SETTINGS & STATS ---
app.get('/api/doctors/settings/:doctorId', (req, res) => {
    try {
        const row = db.prepare('SELECT * FROM doctor_settings WHERE doctorId = ?').get(req.params.doctorId);
        res.json(row ? safeJsonParse(row.settings_json, {}) : {});
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.put('/api/doctors/settings/:doctorId', (req, res) => {
    try {
        const settings = req.body.settings || req.body || {};
        const now = new Date().toISOString();
        db.prepare(`
            INSERT OR REPLACE INTO doctor_settings (doctorId, settings_json, updatedAt)
            VALUES (?, ?, ?)
        `).run(req.params.doctorId, JSON.stringify(settings), now);
        emitDbChange('doctor_settings', 'upsert');
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.get('/api/doctor/patients', (req, res) => {
    try {
        const { doctorId } = req.query;
        if (!doctorId) return res.status(400).json({ error: 'Doctor ID required' });

        const rows = db.prepare(`
            SELECT DISTINCT p.* FROM patients p
            INNER JOIN appointments a ON a.patientId = p.id
            WHERE a.doctorId = ?
        `).all(doctorId);
        res.json(rows.map(({ password, ...p }) => p));
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.get('/api/dashboard/stats', (req, res) => {
    try {
        const hosp = req.query.hospitalId || req.query.tenantId;
        const today = new Date().toISOString().split('T')[0];
        if (!hosp) return res.json({ todayAppointments: 0, waitingQueue: 0, newRegistrations: 0 });

        const appts = db.prepare('SELECT status FROM appointments WHERE (tenantId = ? OR hospitalId = ?) AND date = ?').all(hosp, hosp, today);
        const patients = db.prepare('SELECT createdAt, registeredAt FROM patients WHERE tenantId = ? OR hospitalId = ?').all(hosp, hosp);

        res.json({
            todayAppointments: appts.length,
            waitingQueue: appts.filter((a) => a.status === 'Waiting').length,
            newRegistrations: patients.filter((p) => (p.createdAt || p.registeredAt || '').startsWith(today)).length,
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// --- SYSTEM LOGS & HEALTH ---
app.get('/api/logs', (req, res) => {
    try {
        const rows = db.prepare('SELECT * FROM logs ORDER BY timestamp DESC LIMIT 50').all();
        res.json(rows);
    } catch (error) {
        console.error('Error getting logs:', error);
        res.status(500).json({ error: error.message });
    }
});

app.get('/api/health', (req, res) => {
    res.json({
        frontend: 'Online',
        backend: 'Online',
        database: `Connected (SQLite: ${DB_PATH})`,
        uptime: process.uptime().toFixed(0) + 's',
    });
});

app.listen(PORT, () => {
    console.log(`Backend Server running on http://localhost:${PORT} (SQLite: ${DB_PATH})`);
});
