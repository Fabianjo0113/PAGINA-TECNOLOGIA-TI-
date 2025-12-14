"use client";

import { AuthProvider } from '@/hooks/use-auth';
import { FirebaseProvider } from '@/firebase/provider';
import { ThemeProvider } from './theme-provider';
import { type ReactNode } from 'react';

export function AppProviders({ children }: { children: ReactNode }) {
    return (
        <ThemeProvider attribute="class" defaultTheme="light" enableSystem disableTransitionOnChange>
            <FirebaseProvider>
                <AuthProvider>
                    {children}
                </AuthProvider>
            </FirebaseProvider>
        </ThemeProvider>
    );
}
