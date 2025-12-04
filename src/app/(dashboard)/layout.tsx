"use client";

import React, { type ReactNode } from 'react';
import { AppShell } from '@/components/app-shell';
import { useAuth } from '@/hooks/use-auth';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { Loader2 } from 'lucide-react';
import './layout.css';
import { PendingApprovalPage } from '@/components/pending-approval-page';


export default function DashboardLayout({ children }: { children: React.ReactNode }) {
    const { user, userProfile, loading } = useAuth();
    const router = useRouter();

    useEffect(() => {
        if (!loading && !user) {
            router.replace('/login');
        }
    }, [user, loading, router]);
    
    if (loading || !user) {
         return (
            <div className="flex h-screen items-center justify-center bg-background">
                <Loader2 className="h-8 w-8 animate-spin" />
            </div>
        );
    }
    
    // For default 'usuario' role, show only the pending approval page without the AppShell
    if (userProfile?.role === 'usuario') {
        return (
            <div className="flex h-screen w-full items-center justify-center bg-muted">
                <PendingApprovalPage />
            </div>
        );
    }

    return (
        <div data-layout="grid">
            <AppShell>
                {children}
            </AppShell>
        </div>
    );
}
