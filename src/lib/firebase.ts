
import { initializeApp, getApps, FirebaseApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth } from "firebase/auth";

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

// Log the environment variables being used for Firebase config (for debugging purposes)
// In a real production app, be cautious about logging sensitive keys,
// but NEXT_PUBLIC_ variables are client-accessible anyway.
console.log("Firebase Init: Attempting to use Project ID:", process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID);
console.log("Firebase Init: Attempting to use API Key (first 5 chars):", process.env.NEXT_PUBLIC_FIREBASE_API_KEY?.substring(0,5) + "...");


let app: FirebaseApp;

if (!firebaseConfig.apiKey || firebaseConfig.apiKey.trim() === "") {
  const errorMessage = "Firebase apiKey is not set. Please check your .env.local file and ensure NEXT_PUBLIC_FIREBASE_API_KEY is correctly configured. Restart your server after changes.";
  console.error("Firebase Init Error:", errorMessage);
  throw new Error(errorMessage);
}

if (!firebaseConfig.projectId || firebaseConfig.projectId.trim() === "") {
  const errorMessage = "Firebase projectId is not set. Please check your .env.local file and ensure NEXT_PUBLIC_FIREBASE_PROJECT_ID is correctly configured. Restart your server after changes.";
  console.error("Firebase Init Error:", errorMessage);
  throw new Error(errorMessage);
}

if (!getApps().length) {
  app = initializeApp(firebaseConfig);
  console.log("Firebase App Initialized successfully with Project ID:", firebaseConfig.projectId);
} else {
  app = getApps()[0];
  console.log("Firebase App already initialized with Project ID:", firebaseConfig.projectId);
}

const db = getFirestore(app);
const auth = getAuth(app);

export { db, auth };
