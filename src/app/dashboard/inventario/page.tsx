
"use client";

import React from 'react';
import InventarioDashboardPageComponent from '@/components/dashboard/inventario/page';
import { AppShell } from '@/components/app-shell';

export default function InventarioDashboardPage() {
    return (
        <AppShell>
            <InventarioDashboardPageComponent />
        </AppShell>
    );
}
