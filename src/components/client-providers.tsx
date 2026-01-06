
"use client";

import { type ReactNode } from 'react';
import { ClientProviders } from './client-providers';
import { InventoryProvider } from '@/contexts/inventory-context';

export function AppProviders({ children }: { children: ReactNode }) {
    return (
        <InventoryProvider>
            <ClientProviders>
                {children}
            </ClientProviders>
        </InventoryProvider>
    );
}
