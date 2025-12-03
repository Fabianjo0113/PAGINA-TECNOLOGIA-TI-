
"use client";

import React, { type ReactNode } from 'react';
import AppContent from '../app-content';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
    return (
        <AppContent>
            {children}
        </AppContent>
    );
}
