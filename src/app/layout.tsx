
"use client";

import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { Toaster } from '@/components/ui/toaster';
import { ThemeProvider } from '@/components/theme-provider';
import { AppProviders } from '@/components/app-providers';
import { usePathname } from 'next/navigation';
import { AppShell } from '@/components/app-shell';
import { useAuth } from '@/hooks/use-auth';
import { Loader2 } from 'lucide-react';

const inter = Inter({ subsets: ['latin'] });

// This component now contains the logic from AppContent
function RootContent({ children }: { children: React.ReactNode }) {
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
    
    // This case is largely handled by the AppShell's useEffect, but serves as a fallback.
    if (!user && !isPublicPath) {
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
    );
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es" suppressHydrationWarning>
      <body className={inter.className}>
        <ThemeProvider
          attribute="class"
          defaultTheme="light"
          enableSystem
          disableTransitionOnChange
        >
            <AppProviders>
              <RootContent>
                {children}
              </RootContent>
            </AppProviders>
            <Toaster />
        </ThemeProvider>
      </body>
    </html>
  );
}
