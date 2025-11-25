"use client";

import React, { useEffect, type ReactNode } from 'react';
import { useAuth } from '@/hooks/use-auth';
import { usePathname, useRouter } from 'next/navigation';
import { AppShell } from '@/components/app-shell';
import { Loader2 } from 'lucide-react';
import { InventoryProvider } from '@/contexts/inventory-context';
import './layout.css';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
    const { user, loading, logout } = useAuth();
    const router = useRouter();

    useEffect(() => {
        if (loading) return;
        if (!user) {
            router.replace('/login');
        }
    }, [user, loading, router, logout]);
    
    if (loading || !user) {
        return (
            <div className="flex h-screen items-center justify-center bg-background">
                <Loader2 className="h-10 w-10 animate-spin text-primary" />
            </div>
        );
    }
    
    return (
        <InventoryProvider>
            <AppShell>
                <main data-area="content" className="p-4 sm:p-6 lg:p-8">
                  {children}
                </main>
            </AppShell>
        </InventoryProvider>
    );
}
