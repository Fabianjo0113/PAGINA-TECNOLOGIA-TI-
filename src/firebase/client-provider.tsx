
"use client";

import React, { createContext, useContext, useState, useEffect, ReactNode, useMemo } from 'react';
import { initializeApp, getApps, type FirebaseApp } from 'firebase/app';
import { getAuth, type Auth } from 'firebase/auth';
import { getFirestore, type Firestore } from 'firebase/firestore';
import { AuthProvider, useAuth as useFirebaseAuth } from '@/hooks/use-auth';
import { firebaseConfig } from './config';

interface FirebaseContextType {
    app: FirebaseApp | null;
    auth: Auth | null;
    firestore: Firestore | null;
}

const FirebaseContext = createContext<FirebaseContextType | undefined>(undefined);

export function FirebaseProvider({ children }: { children: React.ReactNode }) {
    const [firebaseInstances, setFirebaseInstances] = useState<FirebaseContextType>({
        app: null,
        auth: null,
        firestore: null,
    });

    useEffect(() => {
        let app: FirebaseApp;
        if (!getApps().length) {
            app = initializeApp(firebaseConfig);
        } else {
            app = getApps()[0];
        }

        const auth = getAuth(app);
        const firestore = getFirestore(app);

        setFirebaseInstances({ app, auth, firestore });
    }, []);

    // The AuthProvider needs to be inside the FirebaseProvider
    // so it can access the auth instance if needed.
    return (
        <FirebaseContext.Provider value={firebaseInstances}>
            <AuthProvider>
                {children}
            </AuthProvider>
        </FirebaseContext.Provider>
    );
}

export function useFirebase() {
    const context = useContext(FirebaseContext);
    if (context === undefined) {
        throw new Error("useFirebase must be used within a FirebaseProvider");
    }
    return context;
}

// This is the main provider for your app layout
export function FirebaseClientProvider({ children }: { children: React.ReactNode }) {
  return (
    <FirebaseProvider>
      {children}
    </FirebaseProvider>
  );
}

// Re-export useAuth from the new location for convenience
export const useAuth = useFirebaseAuth;
