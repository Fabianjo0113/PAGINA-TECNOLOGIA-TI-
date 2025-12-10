"use client";

import { useFirebase } from '@/firebase/provider';
import { type ReactNode } from 'react';
import './(dashboard)/layout.css';

export default function AppContent({ children }: { children: ReactNode }) {
    // The main app logic is now in AppShell. This component just provides the Firebase context.
    return (
        <FirebaseProvider>
            {children}
        </FirebaseProvider>
    );
}
