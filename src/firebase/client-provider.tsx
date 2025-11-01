"use client";

import React from 'react';
import { AuthProvider } from '@/hooks/use-auth';
import { FirebaseProvider } from './provider';
import { CartProvider } from '@/context/cart-context';

// This is the main provider for your app layout
export function FirebaseClientProvider({ children }: { children: React.ReactNode }) {
  return (
    <FirebaseProvider>
      <AuthProvider>
        <CartProvider>
          {children}
        </CartProvider>
      </AuthProvider>
    </FirebaseProvider>
  );
}
