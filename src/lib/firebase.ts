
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

let app: FirebaseApp;

if (!firebaseConfig.apiKey || firebaseConfig.apiKey.trim() === "") {
  console.error("Firebase apiKey is not set. Please check your .env.local file and ensure NEXT_PUBLIC_FIREBASE_API_KEY is correctly configured.");
  throw new Error(
    "Firebase apiKey is not set. Please check your .env.local file and ensure NEXT_PUBLIC_FIREBASE_API_KEY is correctly configured."
  );
}

if (!firebaseConfig.projectId || firebaseConfig.projectId.trim() === "") {
  console.error("Firebase projectId is not set. Please check your .env.local file and ensure NEXT_PUBLIC_FIREBASE_PROJECT_ID is correctly configured.");
  throw new Error(
    "Firebase projectId is not set. Please check your .env.local file and ensure NEXT_PUBLIC_FIREBASE_PROJECT_ID is correctly configured."
  );
}

if (!getApps().length) {
  app = initializeApp(firebaseConfig);
} else {
  app = getApps()[0];
}

const db = getFirestore(app);
const auth = getAuth(app);

export { db, auth };
