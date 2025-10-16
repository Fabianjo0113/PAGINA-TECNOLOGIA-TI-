"use client";

import React from 'react';
import { AuthProvider } from '@/hooks/use-auth';
import { FirebaseProvider } from './provider';

// This is the main provider for your app layout
export function FirebaseClientProvider({ children }: { children: React.ReactNode }) {
  return (
    <FirebaseProvider>
      <AuthProvider>
          {children}
      </AuthProvider>
    </FirebaseProvider>
  );
}
