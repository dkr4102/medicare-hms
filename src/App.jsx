import React, { useEffect } from 'react';
import { BrowserRouter, HashRouter, Routes, Route, useNavigate } from 'react-router-dom';
import WelcomePage from './components/WelcomePage';
import { HospitalLogin, HospitalRegister, PatientLogin, PatientRegister, AdminLogin } from './components/Auth';
import AdminDashboard from './components/AdminDashboard';
import DoctorDashboard from './components/DoctorDashboard';
import ReceptionDashboard from './components/ReceptionDashboard';
import HospitalAdminDashboard from './components/HospitalAdminDashboard';
import PharmacyDashboard from './components/PharmacyDashboard';
import PatientConsultation from './components/PatientConsultation';
import PatientDashboard from './components/PatientDashboard';
import BookAppointment from './components/BookAppointment';
import AppLayout from './components/AppLayout';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import ProtectedRoute from './components/ProtectedRoute';
import PatientProtectedRoute from './components/PatientProtectedRoute';
import './App.css';

// 🚨 DEBUG: Error Boundary Component
class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() { return { hasError: true }; }
  componentDidCatch(error, errorInfo) { console.error("Uncaught error:", error, errorInfo); }
  render() {
    if (this.state.hasError) return <h1 style={{ color: 'red', textAlign: 'center' }}>Critical Error in App (Check Console)</h1>;
    return this.props.children;
  }
}

// 🚨 DEBUG: Route Logger
const RouteLogger = ({ children }) => {
  const navigate = useNavigate();
  useEffect(() => {
    console.log("📍 Current Route:", window.location.pathname);
  }, [navigate]);
  return children;
};

const useHashRouter =
  import.meta.env.VITE_HASH_ROUTER === 'true' ||
  (typeof window !== 'undefined' && window.location.hostname.endsWith('.github.io'));
const RouterComponent = useHashRouter ? HashRouter : BrowserRouter;

function App() {
  console.log("✅ App.jsx Mounted");
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <AuthProvider>
          <RouterComponent>
            <RouteLogger>
              <div className="App">
              <Routes>
                {/* Public Routes */}
                <Route path="/" element={<WelcomePage />} />
                <Route path="/hospital-login" element={<HospitalLogin />} />
                <Route path="/hospital-register" element={<HospitalRegister />} />
                <Route path="/patient-login" element={<PatientLogin />} />
                <Route path="/patient-register" element={<PatientRegister />} />
                <Route path="/admin-login" element={<AdminLogin />} />

                {/* Context-Aware Sidebar Layout */}
                <Route element={<AppLayout />}>

                  {/* System Admin */}
                  <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
                    <Route path="/admin-dashboard" element={<AdminDashboard activeTab="Hospitals" />} />
                    <Route path="/admin-settings" element={<AdminDashboard activeTab="Settings" />} />
                  </Route>

                  {/* Hospital Admin */}
                  <Route element={<ProtectedRoute allowedRoles={['admin', 'hospital_admin']} />}>
                    <Route path="/hospital-admin-dashboard" element={<HospitalAdminDashboard activeTab="Overview" />} />
                    <Route path="/hospital-admin-staff" element={<HospitalAdminDashboard activeTab="Staff Management" />} />
                  </Route>

                  {/* Doctor */}
                  <Route element={<ProtectedRoute allowedRoles={['doctor']} />}>
                    <Route path="/doctor-dashboard" element={<DoctorDashboard activeTab="Appointments" />} />
                    <Route path="/doctor-patients" element={<DoctorDashboard activeTab="My Patients" />} />
                    <Route path="/doctor-records" element={<DoctorDashboard activeTab="Records" />} />
                    <Route path="/doctor-settings" element={<DoctorDashboard activeTab="Settings" />} />
                  </Route>

                  {/* Reception */}
                  <Route element={<ProtectedRoute allowedRoles={['reception']} />}>
                    <Route path="/reception-dashboard" element={<ReceptionDashboard activeTab="Dashboard" />} />
                    <Route path="/reception-appointments" element={<ReceptionDashboard activeTab="Appointments" />} />
                    <Route path="/reception-queue" element={<ReceptionDashboard activeTab="Queue" />} />
                    <Route path="/reception-patients" element={<ReceptionDashboard activeTab="Patients" />} />
                    <Route path="/reception-billing" element={<ReceptionDashboard activeTab="Billing" />} />
                  </Route>

                  {/* Pharmacy */}
                  <Route element={<ProtectedRoute allowedRoles={['pharmacy']} />}>
                    <Route path="/pharmacy-dashboard" element={<PharmacyDashboard activeTab="Dashboard" />} />
                    <Route path="/pharmacy-prescriptions" element={<PharmacyDashboard activeTab="Prescriptions" />} />
                    <Route path="/pharmacy-inventory" element={<PharmacyDashboard activeTab="Inventory" />} />
                    <Route path="/pharmacy-billing" element={<PharmacyDashboard activeTab="Billing" />} />
                  </Route>



                  {/* Patient Routes */}
                  <Route element={<PatientProtectedRoute />}>
                    <Route path="/patient-dashboard" element={<PatientDashboard activeTab="Overview" />} />
                    <Route path="/patient-appointments" element={<PatientDashboard activeTab="Appointments" />} />
                    <Route path="/patient-records" element={<PatientDashboard activeTab="Records" />} />
                    <Route path="/patient-settings" element={<PatientDashboard activeTab="Settings" />} />
                    <Route path="/patient-consultation" element={<PatientConsultation />} />
                    <Route path="/patient-book-appointment" element={<BookAppointment />} />
                  </Route>
                </Route>

              </Routes>
            </div>
          </RouteLogger>
        </RouterComponent>
      </AuthProvider>
    </ThemeProvider>
  </ErrorBoundary>
  );
}

export default App;
