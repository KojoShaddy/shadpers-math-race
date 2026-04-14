import { initializeApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "AIzaSyDATTQuU0fK5nu0ne4FsYvFTe9NY-anZuY",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "shadpers-math-racer.firebaseapp.com",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "shadpers-math-racer",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "shadpers-math-racer.firebasestorage.app",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "1078544632178",
  appId: import.meta.env.VITE_FIREBASE_APP_ID || "1:1078544632178:web:d080b7fb44c473710cb5eb",
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || "G-2N7HDD0MNY"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
