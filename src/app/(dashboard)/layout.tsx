"use client";

import React, { type ReactNode } from 'react';
import { AppShell } from '@/components/app-shell';
import './layout.css';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
    
    return (
        <div data-layout="grid">
            <AppShell>
                {children}
            </AppShell>
        </div>
    );
}
