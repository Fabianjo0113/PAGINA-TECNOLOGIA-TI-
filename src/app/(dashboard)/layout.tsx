"use client";

import React, { useEffect, type ReactNode } from 'react';
import { useAuth } from '@/hooks/use-auth';
import { usePathname, useRouter } from 'next/navigation';
import { AppShell } from '@/components/app-shell';
// import { useIdleTimer } from '@/hooks/use-idle-timer';
import { useToast } from '@/hooks/use-toast';
import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { InventoryProvider } from '@/contexts/inventory-context';
import './layout.css';


const publicPaths = ['/login', '/signup', '/forgot-password', '/survey/take', '/'];
// const IDLE_TIMEOUT = 15 * 60 * 1000; // 15 minutes

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
    const { user, userProfile, loading, logout } = useAuth();
    const pathname = usePathname();
    const router = useRouter();
    const { toast } = useToast();

    // const handleIdle = () => {
    //     if (user) {
    //         logout();
    //         toast({
    //             title: "Sesión Cerrada por Inactividad",
    //             description: "Por favor, inicia sesión de nuevo para continuar.",
    //         });
    //     }
    // };

    // useIdleTimer({ onIdle: handleIdle, timeout: IDLE_TIMEOUT });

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
            <div data-layout="grid">
                <AppShell />
                <main data-area="content">
                    {children}
                </main>
            </div>
        </InventoryProvider>
    );
}
