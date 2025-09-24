
"use client";

import './globals.css';
import { Toaster } from "@/components/ui/toaster";
import AppShell from '@/components/app-shell';
import { CartProvider } from '@/context/cart-context';
import { usePathname } from 'next/navigation';
import { CartSidePanel } from '@/components/cart-side-panel';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { HomePageHeader } from '@/components/home-page-header';
import { FloatingChat } from '@/components/floating-chat';

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const pathname = usePathname();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const [isChatOpen, setIsChatOpen] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const publicRoutes = ['/login', '/signup', '/forgot-password'];
  const isPublicRoute = publicRoutes.includes(pathname);
  
  // Define routes that should NOT use the main AppShell because they have a unique layout.
  // The logic is now more precise to only exclude the exact paths.
  const isHomePage = pathname === '/';
  
  useEffect(() => {
    if (!loading && !user && !isPublicRoute) {
        router.push('/login');
    }
  }, [loading, user, isPublicRoute, router]);
  
  if (loading) {
      return (
          <html lang="es">
              <body className="font-body antialiased">
                  <div className="flex items-center justify-center min-h-screen">
                      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
                  </div>
              </body>
          </html>
      );
  }

  // Determine whether to show the AppShell (sidebar + topbar)
  const shouldShowAppShell = !isPublicRoute && !isHomePage;

  return (
    <html lang="es">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=PT+Sans:wght@400;700&display=swap" rel="stylesheet" />
      </head>
      <body className="font-body antialiased">
        <CartProvider>
          {shouldShowAppShell ? (
            <AppShell>{children}</AppShell>
          ) : (
            <>
              {isHomePage && <HomePageHeader />}
              {children}
            </>
          )}
          <CartSidePanel />
          <FloatingChat isOpen={isChatOpen} onClose={() => setIsChatOpen(false)} />
        </CartProvider>
        <Toaster />
      </body>
    </html>
  );
}
