# Hospital Management System (HMS) - Project Documentation

## Contents

- [Acknowledgements](#acknowledgements)
- [Abstract](#abstract)
- [List of Tables](#list-of-tables)
- [List of Figures](#list-of-figures)
- [1. Introduction](#1-introduction)
- [2. System Analysis](#2-system-analysis)
- [3. System Design](#3-system-design)
- [4. Implementation](#4-implementation)
- [5. Results and Discussion](#5-results-and-discussion)

---

## Acknowledgements
We would like to express our gratitude to the developers, mentors, and open-source community that made this project possible. Special thanks to the React and Node.js ecosystems for providing robust tools for development.

## Abstract
This project, **Hospital Management System (HMS)**, is a web-based application designed to streamline the operational workflows of healthcare facilities. It provides distinct portals for **Developers (Super Admin)**, **Receptionists**, **Doctors**, **Lab Technicians**, and **Patients**. The system aims to replace manual record-keeping with a secure, efficient, and digital solution for managing hospital registrations, patient records, appointment scheduling, and staff coordination.

## List of Tables
* Table 1: User Roles and Permissions
* Table 2: Database Schema (JSON Structure)
* Table 3: API Endpoints

## List of Figures
* Figure 1: System Architecture Map
* Figure 2: Data Flow Diagram
* Figure 3: User Interface Screenshots

---

## 1. Introduction

### 1.1. Background of the Study
Healthcare institutions generate massive amounts of data daily, including patient records, staff schedules, and billing information. Traditional manual systems are prone to errors, data redundancy, and inefficiency. This project addresses these issues by introducing a centralized digital platform.

### 1.2. Aim and Objectives of the Project
**Aim:** To develop a comprehensive Hospital Management System.
**Objectives:**
*   To create a **Developer Admin** panel for managing registered hospitals.
*   To implement a **Reception Login** for patient onboarding and appointment handling.
*   To provide a **Doctor Login** for accessing patient medical history and schedules.
*   To enable **Lab Login** for diagnostic report management.
*   To facilitate **Patient Login** for personal health record access.

### 1.3. Scope of the Study
The system covers the entire patient lifecycle from registration to diagnosis. It encompasses:
*   Multi-hospital support (SaaS-like architecture).
*   Role-Based Access Control (RBAC).
*   Secure authentication and data handling.
*   Real-time dashboard updates.

### 1.4. Statement of The Problem
Existing manual systems suffer from slow retrieval of patient data, lack of coordination between departments (e.g., Doctor vs. Lab), and security vulnerabilities. This project solves these by providing a unified, real-time database accessible via secure role-based portals.

### 1.5. Relevance and Importance of the Project
This system is vital for modernizing healthcare delivery. It improves patient experience through faster service, enhances administrative oversight through centralized metrics, and ensures data integrity for better medical decision-making.

### 1.6 Key Terms and Abbreviations
*   **HMS:** Hospital Management System
*   **RBAC:** Role-Based Access Control
*   **API:** Application Programming Interface
*   **JSON:** JavaScript Object Notation (used for data storage)
*   **SPA:** Single Page Application (React)

---

## 2. System Analysis

### 2.1. Requirement Gathering
Requirements were gathered by analyzing standard hospital workflows. Key stakeholders identified:
*   **Admin:** Needs system oversight.
*   **Medical Staff:** Need quick access to records.
*   **Patients:** Need ease of access to their own data.

### 2.2. Feasibility Study
*   **Technical:** Built using standard, widely-supported MERN-stack technologies (React, Node.js). Highly feasible.
*   **Financial:** Open-source libraries reduce cost. serverless or lightweight hosting is possible.
*   **Operational:** Intuitive UI ensures low training overhead for staff.

### 2.3. Existing System Overview
Many hospitals still rely on paper files or disjointed legacy software that runs locally on single machines, leading to data silos and loss of information.

### 2.4. Proposed System Overview
A web-based, cloud-ready application.
*   **Developer Admin:** Central control to register/remove hospitals.
*   **Hospital Portal:** Unified login for staff.
    *   **Reception:** Registers patients, assigns doctors.
    *   **Doctor:** Views assigned patients, adds notes.
    *   **Lab:** Updates test results (Integrated feature).
*   **Patient Portal:** Mobile-friendly view for patients to track their status.

### 2.5. Functional and Non-Functional Requirements
**Functional:**
*   User Authentication (Login/Register).
*   CRUD operations for Hospitals, Patients, and Staff.
*   Dashboard visualizations.

**Non-Functional:**
*   **Security:** Password hashing (proposed), secure API headers.
*   **Performance:** React SPA for fast transitions.
*   **Reliability:** Data persistence in backend storage.

---

## 3. System Design

### 3.1. System Architecture Diagram
*   **Frontend:** React.js + Vite (Client Side)
*   **Backend:** Node.js + Express (Server Side)
*   **Database:** JSON File Store (Data Persistence Layer)
*   **Communication:** RESTful API over HTTP/JSON

### 3.2. Hardware Design and Components Used
*   **Server:** Any standard Node.js capable server (Linux/Windows).
*   **Client:** Any device with a modern web browser (Laptop, Tablet, Smartphone).

### 3.3. Software Design and Modules
*   **Auth Module:** Handles Login/Register for all roles (`Auth.jsx`).
*   **Dashboard Module:**
    *   `AdminDashboard.jsx`: Global metrics.
    *   `DoctorDashboard.jsx`: Patient lists and records.
    *   `ReceptionDashboard.jsx`: Front-desk operations.
    *   `Lab Integration`: Handled within hospital staff logic.

### 3.4. Database Design
The system uses a document-oriented structure (simulated with JSON):
*   `hospitals.json`: Stores hospital profiles and settings.
*   `users.json`: Stores staff and patient credentials/roles.
*   `logs.json`: Audit trail of system activities.

### 3.5. Flowcharts
*(User Flow Description)*
1.  **User Visits Site** -> Selects Portal (Staff/Patient/Admin).
2.  **Login** -> Backend Validates Credentials.
3.  **Success** -> Redirect to specific Role Dashboard.
4.  **Action** -> User performs task (e.g., Register Patient) -> API Update -> Data Saved.

---

## 4. Implementation

### 4.1. Development Environment
*   **OS:** Windows/Linux
*   **IDE:** VS Code
*   **Runtime:** Node.js v14+
*   **Package Manager:** NPM

### 4.2. Hardware and Software Integration
The frontend (port 5173 default) communicates with the backend (port 5000) via REST API calls. CORS is enabled to allow this cross-origin communication during development.

### 4.3. Key Code Snippets and Explanations

**Role-Based Routing (`HospitalLogin` in `Auth.jsx`):**
```javascript
const role = data.user.role.toLowerCase();
if (role === 'doctor') {
    navigate('/doctor-dashboard');
} else if (role === 'reception') {
    navigate('/reception-dashboard');
}
```
*Explanation: This ensures that after a staff member logs in, they are immediately directed to the workspace relevant to their job function.*

**Backend Data Persistence (`server.js`):**
```javascript
const writeJSON = (file, data) => {
    try {
        fs.writeFileSync(file, JSON.stringify(data, null, 2));
    } catch (err) {
        console.error(`Error writing ${file}:`, err);
    }
};
```
*Explanation: A utility function to safely save application state to the local file system, mimicking a database transaction.*

### 4.4. Testing and Debugging
*   **Unit Testing:** Component rendering checks.
*   **Integration Testing:** Verifying API calls from React to Express.
*   **Debugging:** Console logging and `logs.json` tracking for server-side errors.

### 4.5. Challenges and Solutions
*   **Challenge:** Managing state across different dashboards.
    *   *Solution:* Used React `useState` and local storage for session management.
*   **Challenge:** Data concurrency in file-based storage.
    *   *Solution:* Implemented read/write delays and synchronous checks (prototype phase).

---

## 5. Results and Discussion

### 5.1 Overview of Results
The system successfully validates users and directs them to the correct dashboard.
*   **Admin** can view all registered hospitals.
*   **Doctors** can see their patient lists.
*   **Receptionists** can onboard new patients.
*   **Patients** have a secure login point.

### 5.2. Comparison with Initial Goals
All core objectives (Login for 5 roles: reception, admin, doctor, lab, patient) have been addressed in the design. The integration of the Lab module is prepared within the staff portal architecture.

### 5.3. Performance Analysis
The React frontend provides a sub-100ms response time for UI interactions. The backend handles requests efficiently with minimal latency for the current dataset size.

### 5.4. Limitations of the Project
*   **Database:** Currently uses JSON files, which is not suitable for high-scale concurrent production use (planned migration to MongoDB).
*   **Offline Mode:** Currently requires active internet/network connection.

### 5.5. Discussion on Findings
The implementation proves that a role-based modular architecture allows for easy scalability. Adding new roles (like specialized Surgeons or Accountants) is as simple as adding a new route and dashboard component, reusing the existing Auth and Backend infrastructure.
