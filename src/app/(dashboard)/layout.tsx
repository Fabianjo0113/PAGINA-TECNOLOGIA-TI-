"use client";

import { AppShell } from '@/components/app-shell';
import { useAuth } from '@/hooks/use-auth';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, type ReactNode } from 'react';
import { Loader2 } from 'lucide-react';
import { PendingApprovalPage } from '@/components/pending-approval-page';
import './layout.css';

const publicPaths = ['/login', '/signup', '/forgot-password'];

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
    const { user, userProfile, loading } = useAuth();
    const pathname = usePathname();
    const router = useRouter();

    const isPublicPath = publicPaths.some(path => pathname.startsWith(path));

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
    
    // Although this layout is for the dashboard, a double check for public paths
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

    return (
        <div data-layout="grid">
            <AppShell>
                {children}
            </AppShell>
        </div>
    );
}