import { dbService } from './db_service';

// --- APPOINTMENT SERVICE ---
// Unified service for real-time appointment management
// Wraps dbService to provide domain-specific methods for Patient, Reception, and Doctor

export const appointmentService = {
    // 1. CREATE APPOINTMENT (Patient -> Reception)
    createAppointmentFromPatient: async (data, patientProfile) => {
        console.log("Appointment Service: Creating appointment for patient:", patientProfile.name);
        console.log("Appointment Service: Doctor ID:", data.doctorId);
        console.log("Appointment Service: Initial Status:", data.status);

        const payload = {
            ...data,
            patientId: patientProfile.id,
            patientName: patientProfile.name,
            patientPhone: patientProfile.phone || data.mobile, // Ensure phone is captured
            mobile: patientProfile.phone || data.mobile,
            status: 'Pending', // Initial status - MUST BE PENDING
            createdFrom: 'patient',
            createdAt: new Date().toISOString(), // Fallback for sorting if serverTimestamp isn't used immediately
            date: data.date,
            time: data.time
        };

        console.log("Appointment Service: Final Payload Status:", payload.status);
        console.log("Appointment Service: Final Payload Doctor ID:", payload.doctorId);

        try {
            // Use dbService for Firestore interaction
            const response = await dbService.createAppointment(payload);
            console.log("Appointment Service: Created successfully, ID:", response.id);
            return response;
        } catch (error) {
            console.error("Appointment Service: Creation Failed:", error);
            throw error;
        }
    },

    // 2. SUBSCRIBE TO RECEPTION APPOINTMENTS (Real-time)
    subscribeToReceptionAppointments: (hospitalId, callback) => {
        console.log("Appointment Service: Subscribing to reception appointments for Hospital:", hospitalId);
        // Subscribe to ALL appointments for this hospital
        return dbService.subscribeToAppointments({ hospitalId }, (data) => {
            // Optional: Client-side filtering or sorting if needed, but dbService handles most
            callback(data);
        });
    },

    // 3. SUBSCRIBE TO DOCTOR APPOINTMENTS (Real-time)
    subscribeToDoctorAppointments: (hospitalId, doctorId, callback) => {
        console.log(`Appointment Service: Subscribing for Doctor ${doctorId} at Hospital ${hospitalId}`);
        // Include 'Pending' so doctors can see and approve new appointment requests
        const doctorStatuses = ['Pending', 'Approved', 'Confirmed', 'Waiting', 'In Consultation', 'Completed'];

        return dbService.subscribeToAppointments({
            hospitalId,
            doctorId,
            status: doctorStatuses
        }, (appointments) => {
            console.log(`Appointment Service: Doctor ${doctorId} received ${appointments.length} appointments`);
            appointments.forEach(apt => {
                console.log(`  - Appointment ${apt.id}: Doctor=${apt.doctorId}, Status=${apt.status}, Patient=${apt.patientName}`);
            });
            callback(appointments);
        });
    },

    // 4. APPROVE APPOINTMENT (Reception/Doctor Action)
    approveAppointment: async (id, doctorId, doctorName, time, appointmentData = {}) => {
        console.log(`Appointment Service: Approving ${id}`);
        try {
            const updates = {
                doctorId, // Assign/Confirm Doctor
                doctorName,
                time: time, // Confirm time
                status: 'Approved',
                approvedBy: appointmentData.approvedBy || 'reception',
                approvedAt: new Date().toISOString()
            };

            const result = await dbService.updateAppointmentStatus(id, 'Approved', updates);

            // Send notification to patient
            if (appointmentData.patientId) {
                await dbService.sendNotification({
                    recipientId: appointmentData.patientId,
                    title: "Appointment Approved ✅",
                    message: `Your appointment with Dr. ${doctorName} on ${appointmentData.date || 'scheduled date'} at ${time} has been approved.`,
                    type: 'success'
                });
                console.log(`Appointment Service: Notification sent to patient ${appointmentData.patientId}`);
            }

            return result;
        } catch (error) {
            console.error("Appointment Service: Approval Failed:", error);
            throw error;
        }
    },

    // 5. REJECT APPOINTMENT
    rejectAppointment: async (id, reason = '', appointmentData = {}) => {
        console.log(`Appointment Service: Rejecting ${id}`);
        try {
            const result = await dbService.updateAppointmentStatus(id, 'Rejected', {
                rejectionReason: reason,
                rejectedAt: new Date().toISOString()
            });

            // Send notification to patient
            if (appointmentData.patientId) {
                await dbService.sendNotification({
                    recipientId: appointmentData.patientId,
                    title: "Appointment Rejected ❌",
                    message: `Your appointment with Dr. ${appointmentData.doctorName || 'the doctor'} has been rejected. ${reason ? 'Reason: ' + reason : 'Please contact reception for more details.'}`,
                    type: 'error'
                });
                console.log(`Appointment Service: Rejection notification sent to patient ${appointmentData.patientId}`);
            }

            return result;
        } catch (error) {
            console.error("Appointment Service: Rejection Failed:", error);
            throw error;
        }
    },

    // 6. UPDATE STATUS (Doctor/General Action - e.g. 'In Consultation', 'Completed')
    updateStatus: async (id, status, notes = '') => {
        console.log(`Appointment Service: Updating ${id} to ${status}`);
        try {
            const updates = {
                notes: notes,
                updatedAt: new Date().toISOString()
            };
            return await dbService.updateAppointmentStatus(id, status, updates);
        } catch (error) {
            console.error("Status Update Failed:", error);
            throw error;
        }
    },

    // 7. GET DOCTORS (Helper for booking)
    getDoctors: async () => {
        return await dbService.getDoctors();
    }
};
