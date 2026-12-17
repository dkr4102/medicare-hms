import React, { createContext, useState, useContext, useEffect } from 'react';
import {
    checkEmailVerifiedAndCompleteLogin,
    signInWithFirebasePortal,
    signOutFirebase,
    verifyTwoFactorChallenge,
} from '../services/firebaseAuthService';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [token, setToken] = useState(localStorage.getItem('token') || localStorage.getItem('patientToken') || null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    useEffect(() => {
        const storedUser = localStorage.getItem('user') || localStorage.getItem('patientUser');
        const storedToken = localStorage.getItem('token') || localStorage.getItem('patientToken');

        if (storedUser) {
            try {
                setUser(JSON.parse(storedUser));
            } catch {
                localStorage.removeItem('user');
                localStorage.removeItem('patientUser');
            }
        }
        if (storedToken) {
            setToken(storedToken);
        }
    }, []);

    const persistPortalSession = (sessionUser, sessionToken, portal) => {
        if (portal === 'patient') {
            localStorage.setItem('patientToken', sessionToken);
            localStorage.setItem('patientUser', JSON.stringify(sessionUser));
        } else {
            localStorage.removeItem('patientToken');
            localStorage.removeItem('patientUser');
        }
        localStorage.setItem('token', sessionToken);
        localStorage.setItem('user', JSON.stringify(sessionUser));
        setUser(sessionUser);
        setToken(sessionToken);
    };

    const runAuthAction = async (fn, portal) => {
        setLoading(true);
        setError(null);
        try {
            const data = await fn();
            if (data?.success) {
                persistPortalSession(data.user, data.token, portal);
            } else if (data?.error) {
                setError(data.error);
            }
            return data;
        } catch (err) {
            const message = err?.message || 'Authentication failed';
            setError(message);
            return { success: false, error: message };
        } finally {
            setLoading(false);
        }
    };

    const loginWithPortal = (email, password, portal = 'patient') =>
        runAuthAction(() => signInWithFirebasePortal({ email, password, portal }), portal);

    const completeVerifiedEmailLogin = (portal = 'patient') =>
        runAuthAction(() => checkEmailVerifiedAndCompleteLogin(portal), portal);

    const completeTwoFactorLogin = (challengeToken, code, portal = 'patient') =>
        runAuthAction(() => verifyTwoFactorChallenge({ challengeToken, code }), portal);

    const login = async (email, password) => {
        const res = await loginWithPortal(email, password, 'patient');
        return Boolean(res?.success);
    };

    const logout = () => {
        signOutFirebase();
        setUser(null);
        setToken(null);
        setError(null);
        localStorage.removeItem('patientToken');
        localStorage.removeItem('patientUser');
        localStorage.removeItem('token');
        localStorage.removeItem('user');
    };

    return (
        <AuthContext.Provider
            value={{
                user,
                token,
                loading,
                error,
                setError,
                login,
                loginWithPortal,
                completeVerifiedEmailLogin,
                completeTwoFactorLogin,
                logout,
                setUser,
                setToken,
            }}
        >
            {children}
        </AuthContext.Provider>
    );
};

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => useContext(AuthContext);
