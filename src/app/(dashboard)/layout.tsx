"use client";

import React, { type ReactNode } from 'react';
import { InventoryProvider } from '@/contexts/inventory-context';
import { AppShell } from '@/components/app-shell';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
    return (
        <InventoryProvider>
            <AppShell>
                {children}
            </AppShell>
        </InventoryProvider>
    );
}
