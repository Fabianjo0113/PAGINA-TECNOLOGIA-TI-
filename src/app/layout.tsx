
"use client";

import './globals.css';
import { Inter } from 'next/font/google';
import { Toaster } from '@/components/ui/toaster';
import { ThemeProvider } from '@/components/theme-provider';
import { AppProviders } from '@/components/app-providers';
import { AppShell } from '@/components/app-shell';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/hooks/use-auth';
import { Loader2 } from 'lucide-react';

const inter = Inter({ subsets: ['latin'] });

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const publicRoutes = ['/login', '/signup', '/forgot-password'];
  const isPublicRoute = publicRoutes.includes(pathname);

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
             {isPublicRoute ? (
              <main className="flex h-screen items-center justify-center p-4">
                {children}
              </main>
            ) : (
              <AppShell>{children}</AppShell>
            )}
            <Toaster />
          </AppProviders>
        </ThemeProvider>
      </body>
    </html>
  );
}

