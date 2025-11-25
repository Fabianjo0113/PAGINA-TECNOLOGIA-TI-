"use client";

import { AppShell } from '@/components/app-shell';
import { useAuth } from '@/hooks/use-auth';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, type ReactNode } from 'react';

const publicPaths = ['/login', '/signup', '/forgot-password'];

export default function DashboardLayout({ children }: { children: ReactNode }) {
    const { user, loading } = useAuth();
    const pathname = usePathname();
    const router = useRouter();

    useEffect(() => {
        if (loading) return;

        const isPublicPath = publicPaths.some(path => pathname.startsWith(path));

        if (!user && !isPublicPath) {
            router.replace('/login');
        }

        if (user && isPublicPath) {
            router.replace('/');
        }
    }, [user, loading, pathname, router]);
    
    if (loading || !user) {
        return (
            <div className="flex h-screen items-center justify-center bg-background">
                <p>Cargando...</p>
            </div>
        );
    }
    
    return (
        <AppShell>
            {children}
        </AppShell>
    );
}
