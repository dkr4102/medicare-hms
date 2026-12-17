import {
    emitStaticTable,
    handleStaticApiRequest,
    shouldUseStaticBackend,
    subscribeStaticTable,
} from './staticBrowserBackend';

const API_URL = import.meta.env.VITE_API_URL || '/api';

const toMillis = (val) => {
    if (!val) return 0;
    if (typeof val === 'number') return val;
    if (typeof val === 'string') {
        const ms = Date.parse(val);
        return Number.isNaN(ms) ? 0 : ms;
    }
    if (typeof val.toMillis === 'function') return val.toMillis();
    if (typeof val._seconds === 'number') return val._seconds * 1000;
    return 0;
};

async function requestJson(endpoint, options = {}) {
    if (shouldUseStaticBackend()) {
        return await handleStaticApiRequest(endpoint, options);
    }

    const token = localStorage.getItem('token') || localStorage.getItem('patientToken');
    const response = await fetch(`${API_URL}${endpoint}`, {
        headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
            ...(options.headers || {}),
        },
        ...options,
    });

    if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.error || `API Error: ${response.statusText}`);
    }

    if (response.status === 204) return null;
    return await response.json();
}

// Shared SSE event hub so all active subscriptions react immediately to SQLite writes.
const tableListeners = new Map();
let sharedEventSource = null;

function notifyTableListeners(table) {
    if (shouldUseStaticBackend()) {
        emitStaticTable(table);
    }
    const callbacks = tableListeners.get(table);
    if (callbacks) {
        callbacks.forEach((fn) => fn());
    }
    const wildcard = tableListeners.get('*');
    if (wildcard) {
        wildcard.forEach((fn) => fn());
    }
}

function ensureEventStream() {
    if (shouldUseStaticBackend()) return;
    if (typeof window === 'undefined' || typeof EventSource === 'undefined') return;
    if (sharedEventSource && sharedEventSource.readyState !== EventSource.CLOSED) return;

    try {
        sharedEventSource = new EventSource(`${API_URL}/events`);
        sharedEventSource.addEventListener('db_change', (event) => {
            try {
                const payload = JSON.parse(event.data);
                if (payload?.table) notifyTableListeners(payload.table);
            } catch {
                notifyTableListeners('*');
            }
        });
        sharedEventSource.onerror = () => {
            // EventSource automatically reconnects; safety polling handles temporary offline gaps.
        };
    } catch {
        // Ignore if EventSource unavailable
    }
}

function createTableSubscription(tables, fetcher, callback) {
    const tableList = Array.isArray(tables) ? tables : [tables];
    let active = true;

    const runFetch = async () => {
        if (!active) return;
        try {
            const data = await fetcher();
            if (active && data !== undefined) {
                callback(data);
            }
        } catch (err) {
            console.error(`SQLite subscription fetch error (${tableList.join(',')}):`, err);
        }
    };

    ensureEventStream();
    for (const table of tableList) {
        if (!tableListeners.has(table)) tableListeners.set(table, new Set());
        tableListeners.get(table).add(runFetch);
    }

    const unsubscribeStatic = shouldUseStaticBackend()
        ? subscribeStaticTable(tableList, runFetch)
        : () => {};

    runFetch();
    const safetyInterval = setInterval(runFetch, 5000);

    return () => {
        active = false;
        clearInterval(safetyInterval);
        unsubscribeStatic();
        for (const table of tableList) {
            const set = tableListeners.get(table);
            if (set) {
                set.delete(runFetch);
                if (set.size === 0) tableListeners.delete(table);
            }
        }
    };
}

/**
 * HMS SQLite Service Layer
 * Replaces direct Firebase Firestore access with Express + SQLite REST/SSE endpoints.
 */
export const dbService = {
    getTenantId: () => {
        try {
            const user = JSON.parse(localStorage.getItem('user') || localStorage.getItem('patientUser') || '{}');
            return user.hospitalId;
        } catch {
            return undefined;
        }
    },

    // --- USER MANAGEMENT (Doctors & Patients) ---
    updateUserProfile: async (userId, collectionName, data) => {
        const cleanData = Object.fromEntries(
            Object.entries(data).filter(([, v]) => v !== undefined)
        );
        const res = await requestJson(`/profile/${collectionName}/${encodeURIComponent(userId)}`, {
            method: 'PATCH',
            body: JSON.stringify(cleanData),
        });
        notifyTableListeners(collectionName);
        return res;
    },

    getUserProfile: async (userId, collectionName) => {
        try {
            return await requestJson(`/profile/${collectionName}/${encodeURIComponent(userId)}`);
        } catch {
            return null;
        }
    },

    subscribeToProfile: (userId, collectionName, callback) => {
        if (!userId) return () => {};
        return createTableSubscription(
            collectionName,
            async () => {
                try {
                    return await requestJson(`/profile/${collectionName}/${encodeURIComponent(userId)}`);
                } catch {
                    return undefined;
                }
            },
            (profile) => {
                if (profile) callback(profile);
            }
        );
    },

    // --- APPOINTMENTS ---
    subscribeToAppointments: (filters, callback) => {
        const tenantId = dbService.getTenantId();
        const params = new URLSearchParams();

        if (filters.patientId) {
            params.append('patientId', filters.patientId);
        } else if (filters.phone) {
            params.append('phone', filters.phone);
        } else {
            const hospitalIdToUse = filters.hospitalId || tenantId;
            if (!hospitalIdToUse) return () => {};
            params.append('hospitalId', hospitalIdToUse);
        }

        if (filters.status) {
            const statuses = Array.isArray(filters.status) ? filters.status.join(',') : filters.status;
            params.append('status', statuses);
        }
        if (filters.doctorId) {
            params.append('doctorId', filters.doctorId);
        }

        return createTableSubscription(
            'appointments',
            async () => {
                const data = await requestJson(`/appointments?${params.toString()}`);
                data.sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));
                return data;
            },
            callback
        );
    },

    createAppointment: async (data) => {
        const tenantId = dbService.getTenantId() || data.hospitalId;
        const payload = {
            ...data,
            hospitalId: data.hospitalId || tenantId,
            tenantId,
            status: data.status || 'Pending',
        };
        const res = await requestJson('/appointments', {
            method: 'POST',
            body: JSON.stringify(payload),
        });
        notifyTableListeners('appointments');
        return { id: res.id, ...res.appointment };
    },

    updateAppointmentStatus: async (id, status, extraData = {}) => {
        const payload = { status, ...extraData };
        await requestJson(`/appointments/${encodeURIComponent(id)}/status`, {
            method: 'PATCH',
            body: JSON.stringify(payload),
        });
        notifyTableListeners('appointments');
        return payload;
    },

    // --- UNIFIED RECORDS ---
    subscribeToRecords: (filters, callback) => {
        const tenantId = dbService.getTenantId();
        const params = new URLSearchParams();

        if (filters.patientId) {
            params.append('patientId', filters.patientId);
        } else if (filters.phone) {
            params.append('phone', filters.phone);
        } else {
            if (!tenantId) return () => {};
            params.append('hospitalId', tenantId);
        }

        if (filters.doctorId) params.append('doctorId', filters.doctorId);
        if (filters.type) params.append('type', filters.type);

        return createTableSubscription(
            'records',
            async () => {
                const data = await requestJson(`/records?${params.toString()}`);
                data.sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));
                return data;
            },
            callback
        );
    },

    createRecord: async (data) => {
        const tenantId = dbService.getTenantId();
        const res = await requestJson('/records', {
            method: 'POST',
            body: JSON.stringify({ ...data, hospitalId: data.hospitalId || tenantId, tenantId }),
        });
        notifyTableListeners('records');
        return res;
    },

    // --- PATIENTS ---
    subscribeToPatients: (callback, options = {}) => {
        const tenantId = dbService.getTenantId();
        const params = new URLSearchParams();
        if (options.includeAll) {
            params.append('includeAll', 'true');
        } else if (tenantId) {
            params.append('hospitalId', tenantId);
        }

        return createTableSubscription(
            ['patients', 'appointments'],
            async () => {
                const data = await requestJson(`/patients?${params.toString()}`);
                data.sort((a, b) => toMillis(b.updatedAt || b.createdAt) - toMillis(a.updatedAt || a.createdAt));
                return data;
            },
            callback
        );
    },

    // --- STAFF / USERS SUBSCRIPTION ---
    subscribeToHospitalUsers: (hospitalId, role, callback) => {
        const params = new URLSearchParams();
        if (hospitalId) params.append('hospitalId', hospitalId);
        if (role) params.append('role', role);

        return createTableSubscription(
            'users',
            () => requestJson(`/users?${params.toString()}`),
            callback
        );
    },

    // --- BILLING ---
    subscribeToBilling: (filters, callback) => {
        const tenantId = dbService.getTenantId();
        const params = new URLSearchParams();

        if (filters.patientId) {
            params.append('patientId', filters.patientId);
        } else if (filters.phone) {
            params.append('phone', filters.phone);
        } else {
            if (!tenantId) return () => {};
            params.append('hospitalId', tenantId);
        }

        if (filters.status) params.append('status', filters.status);
        if (filters.type) params.append('type', filters.type);

        return createTableSubscription(
            'billing',
            async () => {
                const data = await requestJson(`/billing?${params.toString()}`);
                data.sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));
                return data;
            },
            callback
        );
    },

    createBill: async (data) => {
        const tenantId = dbService.getTenantId();
        const res = await requestJson('/billing', {
            method: 'POST',
            body: JSON.stringify({
                ...data,
                hospitalId: data.hospitalId || tenantId,
                tenantId,
                appointmentId: data.appointmentId || null,
                sourceId: data.sourceId || null,
                status: data.status || 'Unpaid',
            }),
        });
        notifyTableListeners('billing');
        return res;
    },

    updateBillStatus: async (id, status) => {
        const res = await requestJson(`/billing/${encodeURIComponent(id)}/status`, {
            method: 'PATCH',
            body: JSON.stringify({ status }),
        });
        notifyTableListeners('billing');
        return res;
    },

    createPharmacyBill: async (billData) => {
        const tenantId = dbService.getTenantId();
        const res = await requestJson('/billing/pharmacy', {
            method: 'POST',
            body: JSON.stringify({
                ...billData,
                hospitalId: billData.hospitalId || tenantId,
                tenantId,
            }),
        });
        notifyTableListeners('billing');
        notifyTableListeners('inventory');
        notifyTableListeners('records');
        return { id: res.id };
    },

    findPatientByMobile: async (mobile) => {
        if (!mobile) return null;
        let cleanMobile = mobile.trim();
        if (cleanMobile.length === 11 && cleanMobile.startsWith('0')) {
            cleanMobile = cleanMobile.substring(1);
        }
        const results = await requestJson(`/patients?phone=${encodeURIComponent(cleanMobile)}`);
        return Array.isArray(results) && results.length > 0 ? results[0] : null;
    },

    // --- PHARMACY ---
    subscribeToPrescriptions: (callback) => {
        const tenantId = dbService.getTenantId();
        if (!tenantId) return () => {};
        return createTableSubscription(
            'prescriptions',
            async () => {
                const data = await requestJson(`/prescriptions?hospitalId=${encodeURIComponent(tenantId)}`);
                data.sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));
                return data;
            },
            callback
        );
    },

    addPrescription: async (data) => {
        const tenantId = dbService.getTenantId();
        const res = await requestJson('/prescriptions', {
            method: 'POST',
            body: JSON.stringify({
                ...data,
                hospitalId: data.hospitalId || tenantId,
                tenantId,
                status: 'Pending',
            }),
        });
        notifyTableListeners('prescriptions');
        return res;
    },

    updatePrescriptionStatus: async (id, status) => {
        const res = await requestJson(`/prescriptions/${encodeURIComponent(id)}/status`, {
            method: 'PATCH',
            body: JSON.stringify({ status }),
        });
        notifyTableListeners('prescriptions');
        return res;
    },

    createLabRequest: async (data) => {
        const tenantId = dbService.getTenantId();
        const res = await requestJson('/lab-requests', {
            method: 'POST',
            body: JSON.stringify({
                ...data,
                hospitalId: data.hospitalId || tenantId,
                tenantId,
            }),
        });
        notifyTableListeners('lab_requests');
        return res;
    },

    // --- INVENTORY ---
    subscribeToInventory: (callback) => {
        const tenantId = dbService.getTenantId();
        if (!tenantId) return () => {};
        return createTableSubscription(
            'inventory',
            async () => {
                const data = await requestJson(`/inventory?hospitalId=${encodeURIComponent(tenantId)}`);
                data.sort((a, b) => (a.name || '').localeCompare(b.name || ''));
                return data;
            },
            callback
        );
    },

    addInventoryItem: async (data) => {
        const tenantId = dbService.getTenantId();
        const res = await requestJson('/inventory', {
            method: 'POST',
            body: JSON.stringify({ ...data, hospitalId: data.hospitalId || tenantId, tenantId }),
        });
        notifyTableListeners('inventory');
        return res;
    },

    updateInventoryStock: async (id, change) => {
        const res = await requestJson(`/inventory/${encodeURIComponent(id)}/stock`, {
            method: 'PATCH',
            body: JSON.stringify({ delta: change }),
        });
        notifyTableListeners('inventory');
        return res;
    },

    removeInventoryItem: async (id) => {
        const res = await requestJson(`/inventory/${encodeURIComponent(id)}`, {
            method: 'DELETE',
        });
        notifyTableListeners('inventory');
        return res;
    },

    // --- NOTIFICATIONS ---
    subscribeToNotifications: (userId, callback) => {
        if (!userId) return () => {};
        return createTableSubscription(
            'notifications',
            () => requestJson(`/notifications?recipientId=${encodeURIComponent(userId)}`),
            callback
        );
    },

    sendNotification: async (data) => {
        const res = await requestJson('/notifications', {
            method: 'POST',
            body: JSON.stringify({ ...data, unread: true }),
        });
        notifyTableListeners('notifications');
        return res;
    },

    // --- DOCTOR SPECIALS ---
    getDoctors: async () => {
        const tenantId = dbService.getTenantId();
        const url = tenantId
            ? `/users?hospitalId=${encodeURIComponent(tenantId)}&role=doctor`
            : '/users?role=doctor';
        return await requestJson(url);
    },

    subscribeToDoctorSettings: (doctorId, callback) => {
        if (!doctorId) return () => {};
        return createTableSubscription(
            'doctor_settings',
            () => requestJson(`/doctors/settings/${encodeURIComponent(doctorId)}`),
            callback
        );
    },

    saveDoctorSettings: async (doctorId, settings) => {
        const res = await requestJson(`/doctors/settings/${encodeURIComponent(doctorId)}`, {
            method: 'PUT',
            body: JSON.stringify({ settings }),
        });
        notifyTableListeners('doctor_settings');
        return res;
    },

    // --- GENERIC REAL-TIME HANDLER ---
    subscribeToCollection: (collectionName, filters, callback) => {
        const tenantId = dbService.getTenantId() || filters?.hospitalId;
        if (!tenantId) {
            return () => {};
        }

        const endpointMap = {
            prescriptions: `/prescriptions?hospitalId=${encodeURIComponent(tenantId)}`,
            billing: `/billing?hospitalId=${encodeURIComponent(tenantId)}`,
            inventory: `/inventory?hospitalId=${encodeURIComponent(tenantId)}`,
            appointments: `/appointments?hospitalId=${encodeURIComponent(tenantId)}`,
            records: `/records?hospitalId=${encodeURIComponent(tenantId)}`,
        };

        const endpoint = endpointMap[collectionName] || `/${collectionName}?hospitalId=${encodeURIComponent(tenantId)}`;

        return createTableSubscription(
            collectionName,
            async () => {
                const data = await requestJson(endpoint);
                if (Array.isArray(data)) {
                    data.sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));
                }
                return data;
            },
            callback
        );
    },

    // --- DASHBOARD STATS ---
    getDashboardStats: async () => {
        const tenantId = dbService.getTenantId();
        return await requestJson(`/dashboard/stats?hospitalId=${encodeURIComponent(tenantId || '')}`);
    },
};
