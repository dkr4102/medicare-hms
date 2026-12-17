import { handleStaticApiRequest, shouldUseStaticBackend } from './staticBrowserBackend';

const API_URL = import.meta.env.VITE_API_URL || '/api'; // Use relative path for local proxy or configured remote backend

// Helper for API calls (automatically falls back to browser store when deployed on static GitHub Pages)
const fetchAPI = async (endpoint, options = {}) => {
    if (shouldUseStaticBackend()) {
        return await handleStaticApiRequest(endpoint, options);
    }

    try {
        const token = localStorage.getItem('token') || localStorage.getItem('patientToken');
        const response = await fetch(`${API_URL}${endpoint}`, {
            headers: {
                'Content-Type': 'application/json',
                // Add Authorization header if token exists
                ...(token ? { 'Authorization': `Bearer ${token}` } : {})
            },
            ...options,
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            throw new Error(errorData.error || `API Error: ${response.statusText}`);
        }

        // Handle empty responses (like 204 No Content)
        if (response.status === 204) return null;

        return await response.json();
    } catch (error) {
        console.error(`API Call Failed (${endpoint}):`, error);
        throw error;
    }
};

export const api = {
    // --- Auth ---
    validateEmailDomain: async (email) => {
        return await fetchAPI('/auth/validate-email', {
            method: 'POST',
            body: JSON.stringify({ email })
        });
    },

    syncFirebaseUser: async (payload) => {
        if (shouldUseStaticBackend()) {
            return await handleStaticApiRequest('/auth/firebase-sync', {
                method: 'POST',
                body: JSON.stringify(payload)
            });
        }
        const res = await fetch(`${API_URL}/auth/firebase-sync`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });
        return await res.json();
    },

    verifyTwoFactorLogin: async (payload) => {
        if (shouldUseStaticBackend()) {
            return await handleStaticApiRequest('/auth/2fa/verify-login', {
                method: 'POST',
                body: JSON.stringify(payload)
            });
        }
        const res = await fetch(`${API_URL}/auth/2fa/verify-login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });
        return await res.json();
    },

    getTwoFactorStatus: async ({ userId, role }) => {
        const params = new URLSearchParams({ userId, role: role || '' });
        return await fetchAPI(`/auth/2fa/status?${params.toString()}`);
    },

    setupTwoFactor: async (payload) => {
        return await fetchAPI('/auth/2fa/setup', {
            method: 'POST',
            body: JSON.stringify(payload)
        });
    },

    enableTwoFactor: async (payload) => {
        return await fetchAPI('/auth/2fa/enable', {
            method: 'POST',
            body: JSON.stringify(payload)
        });
    },

    disableTwoFactor: async (payload) => {
        return await fetchAPI('/auth/2fa/disable', {
            method: 'POST',
            body: JSON.stringify(payload)
        });
    },

    loginAdmin: async (credentials) => {
        try {
            return await fetchAPI('/admin/login', {
                method: 'POST',
                body: JSON.stringify(credentials)
            });
        } catch (error) {
            return { success: false, error: error.message };
        }
    },

    loginUser: async (credentials) => {
        try {
            return await fetchAPI('/users/login', {
                method: 'POST',
                body: JSON.stringify(credentials)
            });
        } catch (error) {
            return { success: false, error: error.message };
        }
    },

    registerUser: async (userData) => {
        return await fetchAPI('/users/register', {
            method: 'POST',
            body: JSON.stringify(userData)
        });
    },

    registerHospitalUser: async (userData) => {
        return await fetchAPI('/users/register', {
            method: 'POST',
            body: JSON.stringify(userData)
        });
    },

    deleteUser: async (id) => {
        return await fetchAPI(`/users/${id}`, {
            method: 'DELETE'
        });
    },

    verifyHospitalAccess: async (accessCode) => {
        try {
            return await fetchAPI('/hospitals/verify', {
                method: 'POST',
                body: JSON.stringify({ password: accessCode })
            });
        } catch (error) {
            return { success: false, error: error.message };
        }
    },

    // --- Hospitals ---
    getHospitals: async () => {
        return await fetchAPI('/hospitals');
    },

    addHospital: async (hospitalData) => {
        return await fetchAPI('/hospitals', {
            method: 'POST',
            body: JSON.stringify(hospitalData)
        });
    },

    removeHospital: async (id) => {
        return await fetchAPI(`/hospitals/${id}`, {
            method: 'DELETE'
        });
    },

    // --- Patients ---
    getPatients: async (hospitalId) => {
        return await fetchAPI(`/patients?hospitalId=${hospitalId}`);
    },

    registerPatient: async (patientData) => {
        // Distinguish between self-registration and staff-registration
        // Staff usually provides hospitalId
        if (patientData.hospitalId) {
            return await fetchAPI('/patients', {
                method: 'POST',
                body: JSON.stringify(patientData)
            });
        } else {
            // Self-service
            return await fetchAPI('/patient/register', {
                method: 'POST',
                body: JSON.stringify(patientData)
            });
        }
    },

    loginPatient: async (credentials) => {
        try {
            return await fetchAPI('/patient/login', {
                method: 'POST',
                body: JSON.stringify(credentials)
            });
        } catch (error) {
            throw error;
        }
    },

    getPatientProfile: async () => {
        return await fetchAPI('/patient/profile');
    },

    updatePatientProfile: async (id, data) => {
        return await fetchAPI(`/patient/profile/${id}`, {
            method: 'PATCH',
            body: JSON.stringify(data)
        });
    },


    // --- Appointments ---
    getAppointments: async (filters) => {
        // Build query string
        const params = new URLSearchParams();
        if (filters.hospitalId) params.append('hospitalId', filters.hospitalId);
        if (filters.doctorId) params.append('doctorId', filters.doctorId);
        if (filters.patientId) params.append('patientId', filters.patientId);

        return await fetchAPI(`/appointments?${params.toString()}`);
    },

    bookAppointment: async (appointmentData) => {
        return await fetchAPI('/appointments', {
            method: 'POST',
            body: JSON.stringify(appointmentData)
        });
    },

    updateAppointmentStatus: async (id, status) => {
        return await fetchAPI(`/appointments/${id}/status`, {
            method: 'PATCH',
            body: JSON.stringify({ status })
        });
    },

    // --- System & Utils ---
    getSystemHealth: async () => {
        try {
            return await fetchAPI('/health');
        } catch (error) {
            return { frontend: 'Online', backend: 'Offline', database: 'Unreachable' };
        }
    },

    getLogs: async () => {
        return await fetchAPI('/logs');
    },

    // --- Placeholders for unimplemented endpoints or specific logic ---
    // These might need real implementation on backend if used heavily

    getDoctors: async (hospitalId) => {
        // Re-use users endpoint filtered by role
        return await fetchAPI(`/users?hospitalId=${hospitalId}&role=doctor`);
    },

    // Helper to generate password (client-side utility, fine to keep)
    generatePassword: () => {
        const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
        let password = "";
        for (let i = 0; i < 8; i++) {
            password += chars.charAt(Math.floor(Math.random() * chars.length));
        }
        return password;
    },

    // Stub for subscriptions (Real-time not supported in this REST implementation yet)
    subscribeToCollection: (collectionName, filters, callback) => {
        console.warn('Real-time subscriptions not supported in REST mode. Polling recommended.');
        return () => { }; // Return empty unsubscribe function
    },

    subscribeToNotifications: (userId, callback) => {
        console.warn('Real-time notifications not supported in REST mode.');
        return () => { };
    },

    // Missing endpoints in server.js but present in original api.js
    // Mapped to potential future endpoints or stubs

    createBill: async (data) => {
        // Assuming backend will support /api/billing
        console.warn("Billing API not fully implemented on backend yet");
        return { success: false, error: "Not implemented" };
    },

    getBilling: async (filters = {}) => {
        const params = new URLSearchParams();
        if (filters.hospitalId) params.append('hospitalId', filters.hospitalId);
        if (filters.patientId) params.append('patientId', filters.patientId);
        return await fetchAPI(`/billing?${params.toString()}`);
    },

    getInventory: async (hospitalId) => {
        return await fetchAPI(`/inventory?hospitalId=${hospitalId}`);
    },

    addPrescription: async (data) => {
        return await fetchAPI('/prescriptions', {
            method: 'POST',
            body: JSON.stringify(data)
        });
    },

    getPrescriptions: async (hospitalId) => {
        return await fetchAPI(`/prescriptions?hospitalId=${hospitalId}`);
    },

    // Dashboard Stats - Calculate from fetched data or stub
    getDashboardStats: async (hospitalId) => {
        try {
            // Rough implementation using available endpoints
            const [appointments, patients] = await Promise.all([
                fetchAPI(`/appointments?hospitalId=${hospitalId}`),
                fetchAPI(`/patients?hospitalId=${hospitalId}`)
            ]);

            return {
                todayAppointments: appointments.filter(a => new Date(a.date).toDateString() === new Date().toDateString()).length,
                totalPatients: patients.length,
                pendingApproval: appointments.filter(a => a.status === 'Pending').length,
                waitingQueue: appointments.filter(a => a.status === 'Waiting').length
            };
        } catch (e) {
            return { todayAppointments: 0, totalPatients: 0, pendingApproval: 0, waitingQueue: 0 };
        }
    },

    // --- Records & Vitals ---
    getRecords: async (filters) => {
        const params = new URLSearchParams();
        if (filters.patientId) params.append('patientId', filters.patientId);
        if (filters.doctorId) params.append('doctorId', filters.doctorId);
        if (filters.hospitalId) params.append('hospitalId', filters.hospitalId);
        if (filters.type) params.append('type', filters.type);
        return await fetchAPI(`/records?${params.toString()}`);
    },

    getVitals: async (patientId) => {
        return await fetchAPI(`/vitals?patientId=${patientId}`);
    },

    sendNotification: async (data) => {
        // Mock notification endpoint or real if backend supports
        return await fetchAPI('/notifications', {
            method: 'POST',
            body: JSON.stringify(data)
        }).catch(() => ({ success: true })); // Fail silently for demo
    },
};
