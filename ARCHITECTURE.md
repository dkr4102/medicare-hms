# HMS Multi-Tenant Architecture & Workflow

## 1. Firestore Schema Strategy

All documents include `tenantId` (Hospital ID) for strict data isolation.

### Collections:

#### `appointments`
- `tenantId`: String (Isolation Key)
- `patientId`: String
- `patientName`: String
- `doctorId`: String
- `doctorName`: String
- `date`: String (YYYY-MM-DD)
- `time`: String
- `reason`: String
- `status`: Enum ("Pending Approval", "Approved", "Rejected", "Waiting", "In Consultation", "Completed")
- `createdAt`: Timestamp

#### `billing` (Unified Billing)
- `tenantId`: String
- `patientId`: String
- `appointmentId`: String
- `type`: Enum ("consultation", "pharmacy", "lab")
- `amount`: Number
- `status`: Enum ("Unpaid", "Paid")
- `sourceId`: String (ID of prescription, lab request, or appointment)
- `createdAt`: Timestamp
- `paidAt`: Timestamp (optional)

#### `prescriptions`
- `tenantId`: String
- `patientId`: String
- `doctorId`: String
- `appointmentId`: String
- `medicines`: Array of Objects { name, dosage, frequency, duration }
- `diagnosis`: String
- `status`: Enum ("Pending", "Dispensed", "Partial", "Rejected")
- `createdAt`: Timestamp

#### `lab_requests`
- `tenantId`: String
- `patientId`: String
- `doctorId`: String
- `appointmentId`: String
- `testName`: String
- `status`: Enum ("Pending", "Processing", "Completed", "Rejected")
- `reportUrl`: String (URL to storage)
- `createdAt`: Timestamp

---

## 2. Multi-Tenant Workflow

### Step 1: Patient Booking
- Patient books via `BookAppointment.jsx`.
- Appointment created with status **"Pending Approval"**.
- Visible **ONLY** to Reception.

### Step 2: Reception Approval
- Reception views "Pending Approval" requests.
- **Actions**: Approve (Sets status to "Approved"), Reject (Sets status to "Rejected"), or Reschedule (Updates date/time).
- Upon **Approve**, the appointment becomes visible in the **Doctor's Clinical Queue**.

### Step 3: Check-in (Queue System)
- When patient arrives, Reception clicks "Check-in".
- Status changes to **"Waiting"**.
- This updates the live queue visible to Doctor and Patient.

### Step 4: Medical Consultation
- Doctor starts session (Status: **"In Consultation"**).
- Doctor completes session:
  - Generates **Consultation Fee** (Billing).
  - (Optional) Creates **Prescription** (Triggers Pharmacy notification & Bill).
  - (Optional) Requests **Lab Test** (Triggers Lab notification & Bill).
- Status changes to **"Completed"**.

### Step 5: Pharmacy & Lab Fulfilment
- **Pharmacy**: Sees "Pending" prescriptions. Dispenses medication -> Updates Billing status.
- **Lab**: Sees "Pending" requests. Uploads report -> Updates Billing status.

### Step 6: Payment (Unified Billing)
- Reception sees all Unpaid bills (Consultation + Pharmacy + Lab).
- Reception records payment -> Status syncs globally to Patient and Admin.

---

## 3. Real-time Implementation
All dashboards use `firebase/firestore` `onSnapshot` through a centralized `db_service.js`:
- `subscribeToAppointments`: Filters by `tenantId` and `status`.
- `subscribeToBilling`: Filters by `tenantId` and `patientId`.
- `subscribeToNotifications`: Real-time alerts tray for all roles.
