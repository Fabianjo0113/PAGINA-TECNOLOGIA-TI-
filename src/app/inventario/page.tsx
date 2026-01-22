
"use client";

import React from 'react';
import { InventarioPageComponent } from '@/components/inventario-page-component';
import { AppShell } from '@/components/app-shell';

export default function InventarioPage() {
    return (
        <AppShell>
            <InventarioPageComponent />
        </AppShell>
    );
}
