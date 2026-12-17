# Appointment Auto-Approval & Doctor Visibility Debug Guide

## Issue Summary
1. Appointments showing as "APPROVED" instead of "PENDING" after patient booking
2. Appointments not visible to the correct doctor
3. Appointments appearing in wrong doctor's dashboard

## Code Analysis - What SHOULD Be Happening

### 1. Patient Books Appointment
**File:** `src/components/BookAppointment.jsx`

```javascript
const appointmentData = {
    patientId: patient.id,
    patientName: patient.name,
    patientPhone: patient.phone,
    doctorId: doctor.id,        // ✅ Correct doctor ID
    doctorName: doctor.name,
    hospitalId: doctor.hospitalId,
    date,
    time: timeSlot,
    status: 'Pending'           // ✅ Starts as Pending
};
```

### 2. Appointment Service Creates Appointment
**File:** `src/services/appointmentService.js`

```javascript
const payload = {
    ...data,
    status: 'Pending',  // ✅ Forced to Pending
    createdFrom: 'patient'
};
```

### 3. DB Service Stores Appointment
**File:** `src/services/db_service.js`

```javascript
{
    ...data,
    tenantId,
    status: data.status || 'Pending',  // ✅ Preserves Pending status
    createdAt: serverTimestamp()
}
```

### 4. Doctor Dashboard Subscribes
**File:** `src/components/DoctorDashboard.jsx`

```javascript
appointmentService.subscribeToDoctorAppointments(
    user?.hospitalId,  // Hospital filter
    user?.id,          // ✅ Doctor ID filter
    (data) => setAppointments(data)
);
```

### 5. Appointment Service Filters
**File:** `src/services/appointmentService.js`

```javascript
dbService.subscribeToAppointments({
    hospitalId,
    doctorId,  // ✅ Filters by specific doctor
    status: ['Pending', 'Approved', 'Confirmed', 'Waiting', 'In Consultation', 'Completed']
}, callback);
```

### 6. DB Service Applies Filters
**File:** `src/services/db_service.js`

```javascript
// Filters by hospital
q = query(collection(db, 'appointments'), where('tenantId', '==', hospitalId));

// Filters by doctor
if (filters.doctorId) {
    q = query(q, where('doctorId', '==', filters.doctorId));  // ✅ Only this doctor's appointments
}

// Filters by status
if (filters.status) {
    q = query(q, where('status', 'in', statuses));
}
```

## Debugging Additions

I've added comprehensive console logging to track the entire flow:

### 1. Appointment Creation Logs
```javascript
console.log("Appointment Service: Doctor ID:", data.doctorId);
console.log("Appointment Service: Initial Status:", data.status);
console.log("Appointment Service: Final Payload Status:", payload.status);
console.log("DB Service: Creating appointment with data:", {...});
console.log("DB Service: Final appointment document status:", appointmentDoc.status);
```

### 2. Doctor Subscription Logs
```javascript
console.log(`Appointment Service: Subscribing for Doctor ${doctorId} at Hospital ${hospitalId}`);
console.log(`Appointment Service: Doctor ${doctorId} received ${appointments.length} appointments`);
// Logs each appointment with its doctorId and status
```

### 3. Query Filter Logs
```javascript
console.log("DB Service: subscribeToAppointments called with filters:", filters);
console.log("DB Service: Filtering by doctorId:", filters.doctorId);
console.log("DB Service: Filtering by status:", statuses);
console.log(`DB Service: Query returned ${data.length} appointments`);
```

## How to Debug

### Step 1: Open Browser Console
1. Open your browser's Developer Tools (F12)
2. Go to the Console tab
3. Clear the console

### Step 2: Book an Appointment as Patient
1. Login as a patient
2. Go to Book Appointment
3. Select a specific doctor (note the doctor's name)
4. Book the appointment
5. Check console logs for:
   ```
   Appointment Service: Doctor ID: [should show doctor's ID]
   Appointment Service: Initial Status: Pending
   Appointment Service: Final Payload Status: Pending
   DB Service: Creating appointment with data: {doctorId: "...", status: "Pending"}
   DB Service: Final appointment document status: Pending
   ```

### Step 3: Login as the Selected Doctor
1. Logout from patient account
2. Login as the doctor you selected in Step 2
3. Go to Doctor Dashboard → Appointments
4. Check console logs for:
   ```
   Appointment Service: Subscribing for Doctor [doctor-id] at Hospital [hospital-id]
   DB Service: subscribeToAppointments called with filters: {hospitalId: "...", doctorId: "...", status: [...]}
   DB Service: Filtering by doctorId: [doctor-id]
   DB Service: Query returned X appointments
   Appointment Service: Doctor [doctor-id] received X appointments
     - Appointment [id]: Doctor=[doctor-id], Status=Pending, Patient=[patient-name]
   ```

### Step 4: Check for Issues

#### Issue A: Status Shows "Approved" Instead of "Pending"
**Check console logs:**
- If "Final Payload Status" shows "Approved" → Something is overriding the status before creation
- If "Final appointment document status" shows "Approved" → DB Service is changing it
- If both show "Pending" but UI shows "Approved" → Display issue, not data issue

**Possible causes:**
1. Browser cache showing old data
2. Another process updating the status
3. Firestore rules auto-updating status

#### Issue B: Appointment Not Visible to Correct Doctor
**Check console logs:**
- Look at "Filtering by doctorId" - does it match the logged-in doctor?
- Look at "Query returned X appointments" - is it 0 when it should have appointments?
- Look at appointment details - does "Doctor=[doctor-id]" match the logged-in doctor?

**Possible causes:**
1. Doctor ID mismatch during booking
2. Doctor ID not stored correctly in Firestore
3. Query filter using wrong doctor ID
4. Multiple doctor accounts with similar names but different IDs

#### Issue C: Appointment Appears in Wrong Doctor's Dashboard
**Check console logs:**
- Look at the appointment details logged
- Compare "Doctor=[doctor-id]" with the logged-in doctor's ID
- If they don't match, the appointment was booked for a different doctor

**Possible causes:**
1. Doctor selection in booking form not working correctly
2. Multiple doctors with same name but different IDs
3. Doctor object not being set correctly in BookAppointment

## Expected Console Output (Correct Flow)

### When Patient Books:
```
Appointment Service: Creating appointment for patient: John Doe
Appointment Service: Doctor ID: DOC-123456
Appointment Service: Initial Status: Pending
Appointment Service: Final Payload Status: Pending
Appointment Service: Final Payload Doctor ID: DOC-123456
DB Service: Creating appointment with data: {doctorId: "DOC-123456", patientId: "PT-789", status: "Pending", tenantId: "HOSP-001"}
DB Service: Final appointment document status: Pending
DB Service: Appointment created with ID: APT-XYZ
Appointment Service: Created successfully, ID: APT-XYZ
```

### When Doctor Logs In:
```
Appointment Service: Subscribing for Doctor DOC-123456 at Hospital HOSP-001
DB Service: subscribeToAppointments called with filters: {hospitalId: "HOSP-001", doctorId: "DOC-123456", status: Array(6)}
DB Service: tenantId from localStorage: HOSP-001
DB Service: Filtering by hospitalId/tenantId: HOSP-001
DB Service: Filtering by status: ["Pending", "Approved", "Confirmed", "Waiting", "In Consultation", "Completed"]
DB Service: Filtering by doctorId: DOC-123456
DB Service: Query returned 1 appointments
Appointment Service: Doctor DOC-123456 received 1 appointments
  - Appointment APT-XYZ: Doctor=DOC-123456, Status=Pending, Patient=John Doe
```

## Quick Fixes to Try

### Fix 1: Clear Browser Cache
Sometimes old data is cached. Try:
1. Hard refresh (Ctrl+Shift+R or Cmd+Shift+R)
2. Clear browser cache
3. Try in incognito/private window

### Fix 2: Verify Doctor IDs Match
1. In BookAppointment, add this before booking:
   ```javascript
   console.log("Selected Doctor Object:", doctor);
   console.log("Doctor ID being sent:", doctor.id);
   ```
2. In DoctorDashboard, add this:
   ```javascript
   console.log("Logged in Doctor ID:", user?.id);
   ```
3. Compare the IDs - they must match exactly

### Fix 3: Check Firestore Data Directly
1. Open Firebase Console
2. Go to Firestore Database
3. Open the `appointments` collection
4. Find the appointment document
5. Verify:
   - `status` field = "Pending"
   - `doctorId` field = correct doctor's ID
   - `tenantId` field = correct hospital ID

## Files Modified

1. `src/services/appointmentService.js` - Added detailed logging
2. `src/services/db_service.js` - Added query filter logging

## No Logic Changes

All the logging additions are for debugging only. The actual logic remains unchanged:
- Status is still set to "Pending" on creation
- Doctor filter is still applied correctly
- No auto-approval code exists

The logs will help identify WHERE the issue is occurring in the data flow.
