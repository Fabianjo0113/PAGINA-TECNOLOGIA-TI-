
import { initializeApp, getApps, FirebaseApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth, setPersistence, browserSessionPersistence, inMemoryPersistence } from "firebase/auth";
import { getStorage } from "firebase/storage";
import { firebaseConfig } from "@/firebase/config"; // Import from the new location

let app: FirebaseApp;

if (!getApps().length) {
  app = initializeApp(firebaseConfig);
} else {
  app = getApps()[0];
}

const auth = getAuth(app);
const db = getFirestore(app);
const storage = getStorage(app);

// Set auth persistence to 'session' on the client side.
// This ensures the user is logged out when they close the browser tab.
if (typeof window !== 'undefined') {
    setPersistence(auth, browserSessionPersistence)
    .catch((error) => {
        console.error("Firebase Auth persistence error:", error);
    });
}


export { db, auth, storage };
