const admin = require("firebase-admin");
const serviceAccount = require("./serviceAccountKey.json");

// Initialize Firebase Admin
if (!admin.apps.length) {
    admin.initializeApp({
        credential: admin.credential.cert(serviceAccount),
    });
}

const db = admin.firestore();

async function findDoctorAndSeed() {
    try {
        console.log("🔍 Searching for doctors...");
        const snapshot = await db.collection("users").where("role", "==", "doctor").get();

        if (snapshot.empty) {
            console.log("❌ No doctors found!");
            return;
        }

        let doctorId = null;
        let doctorName = "";

        snapshot.forEach(doc => {
            const data = doc.data();
            console.log(`Found Doctor: ${data.name} (ID: ${doc.id})`);
            if (data.name.toLowerCase().includes("darsh")) {
                doctorId = doc.id;
                doctorName = data.name;
            }
        });

        if (!doctorId) {
            // Fallback to first doctor
            const firstDoc = snapshot.docs[0];
            doctorId = firstDoc.id;
            doctorName = firstDoc.data().name;
            console.log(`⚠️ 'Dr. Darsh' not found. Using first doctor found: ${doctorName}`);
        } else {
            console.log(`✅ Found Target Doctor: ${doctorName} (ID: ${doctorId})`);
        }

        // Create a seed appointment
        const newAppointment = {
            patientId: "test-patient-id",
            patientName: "Test Patient (Demo)",
            doctorId: doctorId,
            doctorName: doctorName,
            date: new Date().toISOString().split('T')[0],
            time: "10:00 AM",
            status: "Approved",
            reason: "General Checkup (Debug)",
            createdAt: admin.firestore.FieldValue.serverTimestamp(),
            age: 30,
            gender: "Male"
        };

        const res = await db.collection("appointments").add(newAppointment);
        console.log(`✅ Created Test Appointment with ID: ${res.id}`);

    } catch (error) {
        console.error("Error:", error);
    }
}

findDoctorAndSeed();
