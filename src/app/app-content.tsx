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
    const isDashboardPath = !isPublicPath;

    useEffect(() => {
        if (!loading && !user && !isPublicPath) {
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
    
    // At this point, user is authenticated
    if (userProfile?.role === 'usuario') {
        return (
            <div className="flex h-screen w-full items-center justify-center bg-muted">
                <PendingApprovalPage />
            </div>
        );
    }

    // For all other authenticated users, show the full app shell for dashboard paths
    if (isDashboardPath) {
        return (
            <div data-layout="grid">
                <AppShell>
                    {children}
                </AppShell>
            </div>
        );
    }

    // Fallback for any other case (though should be rare)
    return <>{children}</>;
}
