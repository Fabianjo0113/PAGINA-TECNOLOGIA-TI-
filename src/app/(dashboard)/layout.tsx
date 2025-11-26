"use client";

import React, { type ReactNode } from 'react';
import { InventoryProvider } from '@/contexts/inventory-context';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
    return (
        <InventoryProvider>
            {children}
        </InventoryProvider>
    );
}
