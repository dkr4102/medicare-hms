import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';

const ProtectedRoute = ({ allowedRoles }) => {
    // 1. Check for User Session (LocalStorage is used in this app based on previous files)
    const userString = localStorage.getItem('user');
    const user = userString ? JSON.parse(userString) : null;

    // 2. Not Logged In -> Redirect to Login
    if (!user) {
        return <Navigate to="/hospital-login" replace />;
    }

    // 3. Role Check (if roles are specified)
    if (allowedRoles && allowedRoles.length > 0) {
        const userRole = user.role ? user.role.toLowerCase() : '';
        const hasPermission = allowedRoles.some(role => role.toLowerCase() === userRole);

        console.log(`[ProtectedRoute] User: ${user.email}, Role: ${userRole}, Allowed: ${allowedRoles}, Access: ${hasPermission ? 'GRANTED' : 'DENIED'}`);

        if (!hasPermission) {
            console.warn(`[ProtectedRoute] Access Denied. Redirecting to home.`);
            return <Navigate to="/" replace />;
        }
    }

    // 4. Authorized -> Render Component
    return <Outlet />;
};

export default ProtectedRoute;
