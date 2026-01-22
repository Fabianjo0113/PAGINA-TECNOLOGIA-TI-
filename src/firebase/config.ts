// This file was created to centralize the Firebase configuration.
// It is used by other Firebase-related modules to initialize the app.

export const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: "portal-gestion-integral.firebaseapp.com",
  projectId: "portal-gestion-integral",
  storageBucket: "portal-gestion-integral.appspot.com",
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};
