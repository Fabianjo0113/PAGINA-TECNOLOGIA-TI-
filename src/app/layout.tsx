
"use client";

import './globals.css';
import { Inter } from 'next/font/google';
import { Toaster } from '@/components/ui/toaster';
import { ThemeProvider } from '@/components/theme-provider';
import { AppProviders } from '@/components/app-providers';
import { usePathname } from 'next/navigation';
import { AppShell } from '@/components/app-shell';
import React from 'react';

const inter = Inter({ subsets: ['latin'] });

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const noShellRoutes = ['/login', '/signup', '/forgot-password'];
  const useShell = !noShellRoutes.includes(pathname);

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
              {useShell ? <AppShell>{children}</AppShell> : children}
            </AppProviders>
            <Toaster />
        </ThemeProvider>
      </body>
    </html>
  );
}
