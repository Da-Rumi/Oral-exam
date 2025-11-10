import { initializeApp, getApps, getApp, FirebaseApp } from 'firebase/app';
import { getAuth, setPersistence, indexedDBLocalPersistence, browserLocalPersistence, inMemoryPersistence } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getAnalytics, isSupported, Analytics } from 'firebase/analytics';

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyBrCQD1bxngJwgT8UJPfU_pcoeECc9uUCU",
  authDomain: "medical-flashcards-abedd.firebaseapp.com",
  projectId: "medical-flashcards-abedd",
  storageBucket: "medical-flashcards-abedd.firebasestorage.app",
  messagingSenderId: "753831454676",
  appId: "1:753831454676:web:3f0d4954e70cd3456bd841",
  measurementId: "G-D5KT4DLRXG"
};

// Initialize Firebase
let app: FirebaseApp;
let analytics: Analytics | null = null;

if (typeof window !== 'undefined') {
  // Only run on client-side
  app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
  
  // Initialize analytics only in production and on client-side
  if (process.env.NODE_ENV === 'production') {
    isSupported().then((supported) => {
      if (supported) {
        analytics = getAnalytics(app);
      }
    }).catch(error => {
      console.error('Firebase Analytics initialization error:', error);
    });
  }
} else {
  // For server-side rendering
  app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
}

// Initialize services
export const auth = getAuth(app);

// Ensure auth persistence is set (client-side) with robust fallbacks
if (typeof window !== 'undefined') {
  setPersistence(auth, indexedDBLocalPersistence)
    .catch(() => setPersistence(auth, browserLocalPersistence))
    .catch(() => setPersistence(auth, inMemoryPersistence))
    .catch(() => {});
}
export const db = getFirestore(app);

export { analytics };
export default app;
