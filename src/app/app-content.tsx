"use client";

import { AppShell } from '@/components/app-shell';
import { useAuth } from '@/hooks/use-auth';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, type ReactNode } from 'react';
import { Loader2 } from 'lucide-react';

const publicPaths = ['/login', '/signup', '/forgot-password'];

export default function AppContent({ children }: { children: ReactNode }) {
    const { user, loading } = useAuth();
    const pathname = usePathname();
    const router = useRouter();

    const isPublicPath = publicPaths.some(path => pathname.startsWith(path));

    useEffect(() => {
        if (loading) return;

        if (!user && !isPublicPath) {
            router.replace('/login');
        }

        if (user && isPublicPath) {
            router.replace('/');
        }
    }, [user, loading, pathname, router, isPublicPath]);
    
    if (loading) {
        return (
            <div className="flex h-screen items-center justify-center bg-background">
                <Loader2 className="h-8 w-8 animate-spin" />
            </div>
        );
    }
    
    if (!user && !isPublicPath) {
        // This state is usually very brief before the redirect kicks in.
        // A full-screen loader prevents a flash of unstyled content.
        return (
            <div className="flex h-screen items-center justify-center bg-background">
                <Loader2 className="h-8 w-8 animate-spin" />
            </div>
        );
    }

    if (isPublicPath) {
        return <>{children}</>;
    }
    
    // If we're here, the user is authenticated and on a private path.
    return (
        <div data-layout="grid">
            <AppShell>
                <main data-area="content">
                    {children}
                </main>
            </AppShell>
        </div>
    );
}
