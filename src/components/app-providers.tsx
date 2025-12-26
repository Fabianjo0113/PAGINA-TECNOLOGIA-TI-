
"use client";

import { type ReactNode } from 'react';
import { ClientProviders } from './client-providers';

export function AppProviders({ children }: { children: ReactNode }) {
    return (
        <ClientProviders>
            {children}
        </ClientProviders>
    );
}
