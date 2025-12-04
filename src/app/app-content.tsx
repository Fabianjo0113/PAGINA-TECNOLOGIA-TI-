
"use client";

import { AppShell } from '@/components/app-shell';
import { useAuth } from '@/hooks/use-auth';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, type ReactNode } from 'react';
import { Loader2 } from 'lucide-react';
import './(dashboard)/layout.css';
import { PendingApprovalPage } from '@/components/pending-approval-page';

const publicPaths = ['/login', '/signup', '/forgot-password'];

export default function AppContent({ children }: { children: ReactNode }) {
    const { user, userProfile, loading } = useAuth();
    const pathname = usePathname();
    const router = useRouter();

    const isPublicPath = publicPaths.some(path => pathname.startsWith(path));

    useEffect(() => {
        if (loading) return;

        if (!user && !isPublicPath) {
            router.replace('/login');
        }

    }, [user, loading, pathname, router, isPublicPath]);

    if (loading || (!user && !isPublicPath)) {
        return (
            <div className="flex h-screen items-center justify-center bg-background">
                <Loader2 className="h-8 w-8 animate-spin" />
            </div>
        );
    }
    
    if (isPublicPath) {
        return <>{children}</>;
    }

    if (userProfile?.role === 'usuario' && pathname !== '/') {
        router.replace('/');
        return (
             <div className="flex h-screen items-center justify-center bg-background">
                <Loader2 className="h-8 w-8 animate-spin" />
            </div>
        );
    }
    
    // For default 'usuario' role, we show the app shell but the page content will be restricted
    return (
        <div data-layout="grid">
            <AppShell>
                {children}
            </AppShell>
        </div>
    );
}
