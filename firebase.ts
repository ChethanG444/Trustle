// Firebase configuration and initialization
import { initializeApp, getApps, FirebaseApp } from 'firebase/app';
import { getFirestore, Firestore, connectFirestoreEmulator } from 'firebase/firestore';
import { getAuth, Auth, connectAuthEmulator } from 'firebase/auth';

// Firebase configuration
// These values should be set via environment variables in production
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || '',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || '',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || '',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || '',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '',
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || ''
};

// Check if we have a valid Firebase config
const hasValidConfig = firebaseConfig.apiKey && firebaseConfig.projectId;

// Initialize Firebase (avoid multiple initializations)
let app: FirebaseApp | null = null;
let db: Firestore | null = null;
let auth: Auth | null = null;

if (hasValidConfig) {
  try {
    if (getApps().length === 0) {
      app = initializeApp(firebaseConfig);
      
      // Check if we should use emulators (for local development)
      const useEmulators = import.meta.env.VITE_USE_FIREBASE_EMULATORS === 'true';
      
      if (useEmulators) {
        // Connect to Firebase emulators for local development
        db = getFirestore(app);
        auth = getAuth(app);
        
        // Only connect if not already connected
        try {
          connectFirestoreEmulator(db, 'localhost', 8080);
          connectAuthEmulator(auth, 'http://localhost:9099', { disableWarnings: true });
        } catch (error) {
          // Already connected, ignore
          console.log('Emulators already connected or not available');
        }
      } else {
        db = getFirestore(app);
        auth = getAuth(app);
      }
    } else {
      app = getApps()[0];
      db = getFirestore(app);
      auth = getAuth(app);
    }
  } catch (error) {
    console.error('Firebase initialization error:', error);
    console.warn('Firebase is not configured. Please set up your .env file with Firebase credentials.');
  }
} else {
  console.warn('Firebase configuration is missing. Please set up your .env file with Firebase credentials.');
  console.warn('The app will still run, but Firebase features will not work.');
}

// Export with null checks - components should handle these gracefully
export { db, auth, app };
export default { db, auth, app };

