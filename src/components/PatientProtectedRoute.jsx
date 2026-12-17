import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const PatientProtectedRoute = () => {
    const { token, loading } = useAuth();

    // If auth state is still loading, maybe return null or a spinner
    // But since context initializes synchronously from localStorage, 
    // token should be available immediately if present.
    // loading state in AuthContext is mainly for login/async actions.

    // However, if token is null, we redirect.
    if (!token) {
        return <Navigate to="/patient-login" replace />;
    }

    return <Outlet />;
};

export default PatientProtectedRoute;
