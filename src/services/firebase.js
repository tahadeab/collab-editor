/**
 * Firebase service layer for Collab Editor.
 *
 * Handles initialization, Firestore path conventions, and shared helpers.
 * Firebase is only activated when the required environment variables are
 * provided; otherwise the application runs in self-contained local demo mode
 * (see hooks/useLocalStorageDB.js) so it works out of the box.
 */
import { initializeApp } from 'firebase/app';
import { getAuth, signInAnonymously, onAuthStateChanged } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

export const firebaseConfig = {
    apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
    authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
    projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
    storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
    appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

export const appId = import.meta.env.VITE_APP_ID || 'collab-editor';

/**
 * Returns true when every required Firebase variable is present and the
 * application is not running with placeholder/demo values.
 */
export const isFirebaseConfigured = () =>
    Boolean(
        firebaseConfig.apiKey &&
            firebaseConfig.authDomain &&
            firebaseConfig.projectId &&
            firebaseConfig.appId &&
            !String(firebaseConfig.apiKey).includes('DEMO')
    );

/** Lazily initialized Firebase handles (undefined until init). */
let app = null;
let db = null;
let auth = null;

export function initFirebase() {
    if (!isFirebaseConfigured()) return { app: null, db: null, auth: null };
    if (app) return { app, db, auth };
    try {
        app = initializeApp(firebaseConfig);
        db = getFirestore(app);
        auth = getAuth(app);
    } catch (error) {
        console.error('Firebase initialization error:', error);
    }
    return { app, db, auth };
}

/** Signs the user in anonymously and returns a cleanup function. */
export function signInAnonymous(auth) {
    return onAuthStateChanged(auth, async (user) => {
        if (!user) {
            try {
                await signInAnonymously(auth);
            } catch (error) {
                console.error('Firebase anonymous sign-in failed:', error);
            }
        }
    });
}

/** Build the document path under the app-scoped Firestore hierarchy. */
export function getDocPath(userId, docId, isPublic) {
    if (isPublic) {
        return `artifacts/${appId}/public/data/documents/${docId}`;
    }
    return `artifacts/${appId}/users/${userId}/documents/${docId}`;
}

export function getDocsCollectionPath(userId, isPublic) {
    if (isPublic) {
        return `artifacts/${appId}/public/data/documents`;
    }
    return `artifacts/${appId}/users/${userId}/documents`;
}

/** Firestore timestamp helper. */
export function nowIso() {
    return new Date().toISOString();
}
