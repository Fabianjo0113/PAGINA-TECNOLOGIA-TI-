"use client";

import React from 'react';
import './layout.css';

// This layout component is now much simpler.
// The core logic for auth checks and shell rendering is handled by AppContent.
// This component mainly provides the CSS for the dashboard layout.
export default function DashboardLayout({ children }: { children: React.ReactNode }) {
    return <>{children}</>;
}
