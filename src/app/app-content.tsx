"use client";

import { usePathname } from 'next/navigation';
import { AppShell } from '@/components/app-shell';
import { useAuth } from '@/hooks/use-auth';
import { Loader2 } from 'lucide-react';

export default function AppContent({
    children,
}: {
    children: React.ReactNode;
}) {
    const { user, loading } = useAuth();
    const pathname = usePathname();
    const publicPaths = ['/login', '/signup', '/forgot-password'];
    const isPublicPath = publicPaths.some(path => pathname.startsWith(path));

    if (loading) {
        return (
            <div className="flex h-screen items-center justify-center bg-background">
                <Loader2 className="h-8 w-8 animate-spin" />
            </div>
        );
    }
    
    if (!user && !isPublicPath) {
        // This case is largely handled by the AppShell's useEffect, but serves as a fallback.
        return (
            <div className="flex h-screen items-center justify-center bg-background">
                <Loader2 className="h-8 w-8 animate-spin" />
            </div>
        );
    }

    if (isPublicPath) {
        return <>{children}</>;
    }
    
    // Authenticated users see the AppShell
    return (
        <AppShell>
            {children}
        </AppShell>
    )
}
