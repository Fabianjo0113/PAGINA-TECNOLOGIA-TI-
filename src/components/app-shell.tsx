
'use client';

import React, { useEffect, useState, useMemo } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { useToast } from "@/hooks/use-toast";
import { SidebarProvider, Sidebar, SidebarHeader, SidebarContent, SidebarFooter, SidebarMenu, SidebarMenuItem, SidebarMenuButton, SidebarInset, SidebarTrigger } from '@/components/ui/sidebar';
import { LogOut, FilePlus, LayoutDashboard, Loader2, PackageOpen, List, Home } from 'lucide-react';
import Image from 'next/image';

const ADMIN_EMAIL = 'soporteti.mutualser@gmail.com';

const AppShell = ({ children }: { children: React.ReactNode }) => {
  const pathname = usePathname();
  const router = useRouter();
  const { toast } = useToast();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  // Auth state listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);
  
  // Routes that don't need the sidebar
  const publicRoutes = useMemo(() => ['/login', '/signup'], []);

  // Auth guard effect
  useEffect(() => {
    if (!loading && !user && !publicRoutes.includes(pathname)) {
      router.push('/login');
    }
  }, [loading, user, pathname, router, publicRoutes]);
  
  // Render children directly for public routes
  if (publicRoutes.includes(pathname)) {
    return <>{children}</>;
  }

  // Render loader while auth state is resolving or if user is not yet available
  if (loading || !user) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-background">
        <Loader2 className="h-10 w-10 animate-spin text-primary" />
      </div>
    );
  }

  const handleLogout = async () => {
    await signOut(auth);
    toast({ title: "Sesión Cerrada", description: "Has cerrado sesión exitosamente." });
    router.push('/login');
  };

  const isAdmin = user.email?.trim().toLowerCase() === ADMIN_EMAIL.toLowerCase();

  const navItems = [
    { href: '/', label: 'Menú Principal', icon: Home },
    { href: '/crear-acta', label: 'Acta Mantenimiento', icon: FilePlus },
    { href: '/actas', label: 'Listado Mantenimiento', icon: List, admin: true },
    { href: '/entrega-retiro-equipos', label: 'Acta Entrega/Retiro', icon: PackageOpen, admin: true },
    { href: '/actas-entrega-retiro', label: 'Listado Entrega/Retiro', icon: List, admin: true },
    { href: '/dashboard', label: 'Reporte de Actas', icon: LayoutDashboard, admin: true },
  ].filter(item => !item.admin || isAdmin);
  
  const getIsActive = (href: string) => {
    if (href === '/') {
      return pathname === href;
    }
    // For nested routes, we check if the pathname starts with the href.
    // e.g., /actas/123 should make the /actas link active.
    return pathname.startsWith(href);
  };

  return (
    <SidebarProvider>
      <Sidebar>
        <SidebarHeader>
           <div className="flex h-14 items-center justify-center p-2">
             <Image src="https://soportemutualser.firebaseapp.com/images/mutualser-logo.png" alt="Mutualser Logo" width={120} height={34} className="object-contain group-data-[collapsible=icon]:hidden" unoptimized={true} />
             <Link href="/" className="hidden group-data-[collapsible=icon]:block">
                <Home className="h-6 w-6 text-primary"/>
             </Link>
           </div>
        </SidebarHeader>
        <SidebarContent>
          <SidebarMenu>
            {navItems.map((item) => (
              <SidebarMenuItem key={item.href}>
                <Link href={item.href} passHref legacyBehavior>
                  <SidebarMenuButton isActive={getIsActive(item.href)} tooltip={item.label}>
                    <item.icon />
                    <span>{item.label}</span>
                  </SidebarMenuButton>
                </Link>
              </SidebarMenuItem>
            ))}
          </SidebarMenu>
        </SidebarContent>
        <SidebarFooter>
          <SidebarMenu>
            <SidebarMenuItem>
               <SidebarMenuButton onClick={handleLogout} tooltip="Cerrar Sesión">
                  <LogOut />
                  <span>Cerrar Sesión</span>
                </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarFooter>
      </Sidebar>
      <SidebarInset>
        <header className="sticky top-0 z-10 flex h-14 items-center justify-end border-b bg-background px-4 md:hidden">
          <SidebarTrigger />
        </header>
        {children}
      </SidebarInset>
    </SidebarProvider>
  );
};

export default AppShell;
