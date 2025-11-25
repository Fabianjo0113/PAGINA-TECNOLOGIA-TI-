"use client";

import { useAuth } from '@/hooks/use-auth';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, type ReactNode } from 'react';
import { AppShell } from '@/components/app-shell';
import { useIdleTimer } from '@/hooks/use-idle-timer';
import { useToast } from '@/hooks/use-toast';

const publicPaths = ['/login', '/signup', '/forgot-password'];
const IDLE_TIMEOUT = 5 * 60 * 1000; // 5 minutes

export default function AppContent({ children }: { children: ReactNode }) {
    const { user, loading, logout } = useAuth();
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
    
    const isPublic = publicPaths.some(path => pathname.startsWith(path));

    if ((!user && !isPublic) || (user && isPublic)) {
        // Render loading state while redirecting
        return (
             <div className="flex h-screen items-center justify-center bg-background">
                <p>Redirigiendo...</p>
            </div>
        );
    }

    if (isPublic) {
        return <>{children}</>;
    }

    return (
        <AppShell>
            {children}
        </AppShell>
    );
}
