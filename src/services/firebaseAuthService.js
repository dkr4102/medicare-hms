import {
    createUserWithEmailAndPassword,
    deleteUser,
    reload,
    sendEmailVerification,
    sendPasswordResetEmail,
    signInWithEmailAndPassword,
    signOut,
    updateProfile,
} from 'firebase/auth';
import { auth } from '../firebase';
import { api } from './api';

const AUTH_ERROR_MESSAGES = {
    'auth/email-already-in-use': 'An account with this email already exists. Please sign in or reset your password.',
    'auth/invalid-email': 'Please enter a valid email address.',
    'auth/weak-password': 'Password must be at least 6 characters long.',
    'auth/user-disabled': 'This Firebase account has been disabled.',
    'auth/user-not-found': 'Invalid email or password.',
    'auth/wrong-password': 'Invalid email or password.',
    'auth/invalid-credential': 'Invalid email or password.',
    'auth/too-many-requests': 'Too many attempts. Please wait a moment or reset your password.',
    'auth/network-request-failed': 'Network error connecting to Firebase Authentication.',
    'auth/operation-not-allowed': 'Email/Password sign-in is not enabled in Firebase Authentication.',
};

export function formatFirebaseAuthError(error) {
    if (!error) return 'Authentication failed';
    if (error.code && AUTH_ERROR_MESSAGES[error.code]) {
        return AUTH_ERROR_MESSAGES[error.code];
    }
    return error.message || 'Authentication failed';
}

export async function checkEmailRealness(email) {
    const clean = String(email || '').trim();
    if (!clean) return { valid: false, reason: 'Email address is required.' };
    return await api.validateEmailDomain(clean);
}

async function checkLegacyAccountForMigration(portal, email, password) {
    try {
        if (portal === 'patient') {
            return await api.loginPatient({ email, password });
        }
        if (portal === 'admin') {
            return await api.loginAdmin({ email, password });
        }
        return await api.loginUser({ email, password });
    } catch {
        return null;
    }
}

async function syncFirebaseTokenToPortal(firebaseUser, portal) {
    const idToken = await firebaseUser.getIdToken();
    const synced = await api.syncFirebaseUser({
        idToken,
        portal,
        name: firebaseUser.displayName || undefined,
    });

    if (synced?.requiresEmailVerification) {
        // Keep auth.currentUser alive temporarily so user can click "Resend" or "I've Verified"
        return {
            success: false,
            requiresEmailVerification: true,
            email: synced.email || firebaseUser.email,
            error: synced.error || 'Please verify your email address before signing in.',
        };
    }

    if (synced?.requiresTwoFactor) {
        await signOut(auth).catch(() => {});
        return {
            success: false,
            requiresTwoFactor: true,
            challengeToken: synced.challengeToken,
            email: synced.email || firebaseUser.email,
            role: synced.role,
            name: synced.name,
        };
    }

    if (!synced?.success) {
        await signOut(auth).catch(() => {});
        throw new Error(synced?.error || 'Account sync failed');
    }

    return {
        success: true,
        token: synced.token,
        user: synced.user,
        emailVerified: firebaseUser.emailVerified,
    };
}

export async function signInWithFirebasePortal({ email, password, portal = 'patient' }) {
    const cleanEmail = String(email || '').trim();
    if (!cleanEmail || !password) {
        throw new Error('Email and password are required.');
    }

    let firebaseUser;
    try {
        const credential = await signInWithEmailAndPassword(auth, cleanEmail, password);
        firebaseUser = credential.user;
    } catch (firebaseErr) {
        const canRetryLegacy =
            firebaseErr?.code === 'auth/invalid-credential' ||
            firebaseErr?.code === 'auth/user-not-found' ||
            firebaseErr?.code === 'auth/wrong-password';

        if (!canRetryLegacy) {
            throw new Error(formatFirebaseAuthError(firebaseErr));
        }

        const legacy = await checkLegacyAccountForMigration(portal, cleanEmail, password);
        if (!legacy?.success || !legacy?.canMigrateToFirebase) {
            throw new Error(formatFirebaseAuthError(firebaseErr));
        }

        const migrated = await createUserWithEmailAndPassword(auth, cleanEmail, password);
        firebaseUser = migrated.user;
        if (legacy.user?.name) {
            await updateProfile(firebaseUser, { displayName: legacy.user.name }).catch(() => {});
        }
    }

    return await syncFirebaseTokenToPortal(firebaseUser, portal);
}

export async function checkEmailVerifiedAndCompleteLogin(portal = 'patient') {
    const currentUser = auth.currentUser;
    if (!currentUser) {
        throw new Error('Session expired. Please sign in with your email and password again.');
    }

    await reload(currentUser);
    if (!currentUser.emailVerified) {
        throw new Error('Email is still unverified. Click the verification link in your inbox (or Spam folder) first.');
    }

    // Force refresh ID token so email_verified=true claim updates in the JWT
    await currentUser.getIdToken(true);
    return await syncFirebaseTokenToPortal(currentUser, portal);
}

export async function resendVerificationForCurrentUser() {
    const currentUser = auth.currentUser;
    if (!currentUser) {
        throw new Error('Please sign in first to resend the verification email.');
    }
    try {
        await sendEmailVerification(currentUser);
        return { success: true, email: currentUser.email };
    } catch (firebaseErr) {
        throw new Error(formatFirebaseAuthError(firebaseErr));
    }
}

export async function verifyTwoFactorChallenge({ challengeToken, code }) {
    const cleanCode = String(code || '').replace(/[\s-]+/g, '');
    if (!/^\d{6}$/.test(cleanCode)) {
        throw new Error('Enter the 6-digit code from your authenticator app.');
    }
    const res = await api.verifyTwoFactorLogin({ challengeToken, code: cleanCode });
    if (!res?.success) {
        throw new Error(res?.error || 'Invalid 2FA verification code.');
    }
    return res;
}

async function createFirebaseUserAndSync({ email, password, displayName, onBackendSave }) {
    const cleanEmail = String(email || '').trim();
    const cleanName = String(displayName || '').trim();
    if (!cleanEmail || !password) {
        throw new Error('Email and password are required.');
    }
    if (password.length < 6) {
        throw new Error('Password must be at least 6 characters long for Firebase Authentication.');
    }

    // Pre-verify email deliverability / real Google or official domain MX servers before account creation
    const domainCheck = await checkEmailRealness(cleanEmail);
    if (!domainCheck?.valid) {
        throw new Error(domainCheck?.reason || 'Please use a valid, real email address.');
    }

    let credential;
    try {
        credential = await createUserWithEmailAndPassword(auth, cleanEmail, password);
    } catch (firebaseErr) {
        throw new Error(formatFirebaseAuthError(firebaseErr));
    }

    const firebaseUser = credential.user;
    if (cleanName) {
        await updateProfile(firebaseUser, { displayName: cleanName }).catch(() => {});
    }

    let verificationSent = false;
    try {
        await sendEmailVerification(firebaseUser);
        verificationSent = true;
    } catch {
        verificationSent = false;
    }

    try {
        const backendResult = await onBackendSave(firebaseUser.uid);
        await signOut(auth).catch(() => {});
        return {
            success: true,
            verificationSent,
            domainProvider: domainCheck.provider,
            result: backendResult,
        };
    } catch (backendErr) {
        await deleteUser(firebaseUser).catch(() => {});
        await signOut(auth).catch(() => {});
        throw backendErr;
    }
}

export async function registerPatientWithFirebase({ name, email, phone, password }) {
    return await createFirebaseUserAndSync({
        email,
        password,
        displayName: name,
        onBackendSave: async (firebaseUid) => {
            const res = await api.registerPatient({
                name: String(name || '').trim(),
                email: String(email || '').trim(),
                phone,
                firebaseUid,
            });
            if (res && res.success === false) {
                throw new Error(res.error || 'Failed to save patient profile');
            }
            return res;
        },
    });
}

export async function registerStaffWithFirebase({ hospitalId, name, email, role, password }) {
    return await createFirebaseUserAndSync({
        email,
        password,
        displayName: name,
        onBackendSave: async (firebaseUid) => {
            const res = await api.registerUser({
                hospitalId,
                name: String(name || '').trim(),
                email: String(email || '').trim(),
                role,
                firebaseUid,
            });
            if (res && res.success === false) {
                throw new Error(res.error || 'Failed to save hospital staff profile');
            }
            return res;
        },
    });
}

export async function sendFirebasePasswordReset(email) {
    const cleanEmail = String(email || '').trim();
    if (!cleanEmail) {
        throw new Error('Please enter your registered email address first.');
    }
    try {
        await sendPasswordResetEmail(auth, cleanEmail);
        return { success: true };
    } catch (firebaseErr) {
        throw new Error(formatFirebaseAuthError(firebaseErr));
    }
}

export async function signOutFirebase() {
    await signOut(auth).catch(() => {});
}
