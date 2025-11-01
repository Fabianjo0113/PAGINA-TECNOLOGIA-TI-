"use client";

import { useAuth } from '@/hooks/use-auth';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, type ReactNode } from 'react';

const publicPaths = ['/login', '/signup', '/forgot-password'];

export default function AppContent({ children }: { children: ReactNode }) {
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
    
    if (loading) {
        return (
            <div className="flex h-screen items-center justify-center bg-background">
                <p>Cargando...</p>
            </div>
        );
    }
    
    const isPublicPath = publicPaths.some(path => pathname.startsWith(path));

    if (!user && !isPublicPath) {
        // Still loading or redirecting
        return (
            <div className="flex h-screen items-center justify-center bg-background">
                <p>Redirigiendo a inicio de sesión...</p>
            </div>
        );
    }

    if (user && isPublicPath) {
        // Still loading or redirecting
         return (
            <div className="flex h-screen items-center justify-center bg-background">
                <p>Redirigiendo a la aplicación...</p>
            </div>
        );
    }

    return <>{children}</>;
}
