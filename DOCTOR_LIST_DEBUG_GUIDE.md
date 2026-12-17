# Doctor List Not Showing - Debug Guide

## Issue

In the Book Appointment page, the "Select Doctor" dropdown is not showing all registered doctors from the hospital.

## Debugging Steps Added

I've added comprehensive console logging to track the entire doctor loading flow. Here's what to check:

### Step 1: Open Browser Console

1. Open the Book Appointment page
2. Press F12 to open Developer Tools
3. Go to the Console tab
4. Look for these log messages:

### Step 2: Check Console Logs

**Expected Log Sequence:**

```
BookAppointment: Loading doctors...
DB Service: getDoctors called, tenantId: [hospitalId or undefined]
DB Service: Filtering doctors by hospitalId: [hospitalId] OR DB Service: Fetching all doctors (global view)
DB Service: Found X doctors
  - Doctor: Dr. Name1, ID: DOC-123, Hospital: HOSP-001, Specialization: Cardiology
  - Doctor: Dr. Name2, ID: DOC-456, Hospital: HOSP-001, Specialization: Neurology
  ...
BookAppointment: Received X doctors from service
BookAppointment: Enhanced doctors: [array of doctor objects]
BookAppointment: Departments: ["Cardiology", "Neurology", ...]
BookAppointment: Filtering doctors by dept: [selected department or empty]
BookAppointment: Total doctors: X
BookAppointment: Filtered doctors: X
```

### Step 3: Diagnose Based on Logs

#### Scenario A: "Found 0 doctors"
**Problem:** No doctors in the database
**Solution:** 
1. Check Firestore → `users` collection
2. Verify there are documents with `role: "doctor"`
3. Add doctors through the admin panel or hospital registration

#### Scenario B: "Found 1 doctor" (but you have more)
**Problem:** Query is filtering by hospitalId and only finding doctors from one hospital
**Possible Causes:**
1. Patient has a `hospitalId` set in their profile
2. Doctors are registered with different `hospitalId` values
3. Query is using wrong hospitalId

**Solution:**
Check the log: "DB Service: Filtering doctors by hospitalId: [hospitalId]"
- If you see a hospitalId, the patient is being treated as hospital staff
- Patients should see "DB Service: Fetching all doctors (global view)"

#### Scenario C: "Total doctors: X, Filtered doctors: 0"
**Problem:** Department filter is excluding all doctors
**Possible Causes:**
1. Selected department doesn't match any doctor's specialization
2. Doctor's `specialization` or `dept` field is empty or different

**Solution:**
1. Check the log: "BookAppointment: Filtering doctors by dept: [department]"
2. Check doctor objects: verify `dept` or `specialization` field matches
3. Try selecting "All Specializations" in the department dropdown

#### Scenario D: "Received X doctors" but dropdown shows fewer
**Problem:** Dropdown rendering issue or key conflicts
**Solution:**
1. Check if doctor objects have unique `id` fields
2. Check if `doc.name` is defined for all doctors
3. Check browser console for React warnings

## Quick Fixes to Try

### Fix 1: Force Global View for Patients

If patients are being filtered by hospitalId, we can force global view:

```javascript
// In db_service.js, getDoctors method
getDoctors: async () => {
    // Always fetch all doctors for patients
    const q = query(collection(db, 'users'), where('role', '==', 'doctor'));
    const snap = await getDocs(q);
    return snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
}
```

### Fix 2: Check Patient Profile

Check if patient has hospitalId set:
```javascript
// In browser console
JSON.parse(localStorage.getItem('user'))
// or
JSON.parse(localStorage.getItem('patientUser'))
```

If patient has `hospitalId`, it might be filtering doctors.

### Fix 3: Verify Doctor Data Structure

Check Firestore directly:
1. Open Firebase Console
2. Go to Firestore Database
3. Open `users` collection
4. Find documents where `role === "doctor"`
5. Verify each doctor has:
   - `id` field
   - `name` field
   - `hospitalId` field
   - `specialization` or `dept` field
   - `role: "doctor"`

### Fix 4: Clear Department Filter

Make sure "All Specializations" is selected in the department dropdown. If a specific department is selected, only doctors from that department will show.

## Common Issues & Solutions

### Issue 1: Only One Doctor Showing

**Cause:** Only one doctor registered in the system
**Solution:** Register more doctors through admin panel

**Cause:** Doctors registered with different hospitalId
**Solution:** 
- Either register doctors with same hospitalId
- Or remove hospitalId filter for patients (use global view)

### Issue 2: No Doctors Showing

**Cause:** No doctors in database
**Solution:** Add doctors through admin/hospital registration

**Cause:** Patient has wrong hospitalId
**Solution:** 
- Remove hospitalId from patient profile
- Or ensure patient's hospitalId matches doctors' hospitalId

### Issue 3: Doctors Disappear When Selecting Department

**Cause:** Department name mismatch
**Solution:**
- Check doctor's `specialization` or `dept` field
- Ensure it matches the department dropdown options
- Use consistent naming (e.g., "Cardiology" not "cardiology")

## Testing Checklist

- [ ] Open Book Appointment page
- [ ] Check browser console for logs
- [ ] Verify "Found X doctors" shows correct count
- [ ] Check if tenantId is undefined (should be for patients)
- [ ] Verify "Total doctors" matches "Found X doctors"
- [ ] Try selecting "All Specializations"
- [ ] Check "Filtered doctors" count
- [ ] Verify dropdown shows all doctors
- [ ] Check Firestore for doctor documents
- [ ] Verify doctor data structure is correct

## Expected Behavior

### For Patients:
- Should see ALL doctors from ALL hospitals
- Query: `where('role', '==', 'doctor')` (no hospitalId filter)
- Can filter by department/specialization
- Can search and select any doctor

### For Hospital Staff:
- Should see only doctors from their hospital
- Query: `where('hospitalId', '==', tenantId) AND where('role', '==', 'doctor')`
- Can filter by department
- Can only book with doctors from same hospital

## Next Steps

1. **Check Console Logs**: Open the page and review all console logs
2. **Share Logs**: If issue persists, share the console logs
3. **Check Firestore**: Verify doctor data in Firestore
4. **Test Filters**: Try different department selections
5. **Verify Data**: Ensure doctors have correct fields

The detailed logs will show exactly where the issue is occurring in the data flow!
