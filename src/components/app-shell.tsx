
'use client';

import React, { useEffect, useState, useMemo } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { useToast } from "@/hooks/use-toast";
import { SidebarProvider, Sidebar, SidebarHeader, SidebarContent, SidebarFooter, SidebarMenu, SidebarMenuItem, SidebarMenuButton, SidebarInset, SidebarTrigger, SidebarMenuSub, SidebarMenuSubItem, SidebarMenuSubButton } from '@/components/ui/sidebar';
import { LogOut, FilePlus, LayoutDashboard, Loader2, PackageOpen, List, Home, ChevronDown, FileText, Package, Truck } from 'lucide-react';
import { cn } from '@/lib/utils';

const ADMIN_EMAIL = 'soporteti.mutualser@gmail.com';

const navConfig = [
  { href: '/', label: 'Menú Principal', icon: Home },
  {
    label: 'Actas Mantenimiento',
    icon: FileText,
    subItems: [
      { href: '/crear-acta', label: 'Nueva Acta', icon: FilePlus },
      { href: '/actas', label: 'Listado Actas', icon: List, admin: true },
    ]
  },
  {
    label: 'Actas Entrega/Retiro',
    icon: Package,
    admin: true,
    subItems: [
      { href: '/entrega-retiro-equipos', label: 'Nueva Acta', icon: PackageOpen },
      { href: '/actas-entrega-retiro', label: 'Listado Actas', icon: List, admin: true },
    ]
  },
  { href: '/dashboard', label: 'Reporte de Actas', icon: LayoutDashboard, admin: true },
  {
    label: 'Remisiones',
    icon: Truck,
    admin: true,
    subItems: [
      { href: '/remisiones', label: 'Nueva Remisión', icon: FilePlus },
      { href: '/remisiones/historial', label: 'Historial', icon: List },
    ]
  }
];


const AppShell = ({ children }: { children: React.ReactNode }) => {
  const pathname = usePathname();
  const router = useRouter();
  const { toast } = useToast();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [openMenus, setOpenMenus] = useState<string | null>(null);

  // Auth state listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);
  
  const publicRoutes = useMemo(() => ['/login', '/signup'], []);

  const isAdmin = user?.email?.trim().toLowerCase() === ADMIN_EMAIL.toLowerCase();

  const navItems = useMemo(() => {
    return navConfig
        .filter(item => !item.admin || isAdmin) 
        .map(item => {
            if (item.subItems) {
                const filteredSubItems = item.subItems.filter(sub => !sub.admin || isAdmin);
                if (filteredSubItems.length === 0) return null;
                return { ...item, subItems: filteredSubItems };
            }
            return item;
        })
        .filter(Boolean) as (typeof navConfig[number] & { subItems?: typeof navConfig[number]['subItems'] })[];
  }, [isAdmin]);

  const getIsActive = (href: string) => {
    if (href === '/') return pathname === href;
    return pathname.startsWith(href);
  };
  
  useEffect(() => {
    const activeParent = navItems.find(item => 
        item?.subItems?.some(sub => getIsActive(sub.href))
    );
    if (activeParent && openMenus !== activeParent.label) {
      setOpenMenus(activeParent.label);
    }
  }, [pathname, navItems, openMenus]);

  const toggleMenu = (label: string) => {
    setOpenMenus(prev => 
        prev === label ? null : label
    );
  };

  useEffect(() => {
    if (!loading && !user && !publicRoutes.includes(pathname)) {
      router.push('/login');
    }
  }, [loading, user, pathname, router, publicRoutes]);
  
  if (publicRoutes.includes(pathname)) {
    return <>{children}</>;
  }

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
  
  // For the main menu page, we don't render the sidebar, as it has its own layout.
  if (pathname === '/') {
    return <>{children}</>;
  }


  return (
    <SidebarProvider>
      <Sidebar>
        <SidebarHeader>
           <div className="flex h-14 items-center justify-center p-2">
             <Link href="/">
                <Image src="https://firebasestorage.googleapis.com/v0/b/soportemutualser.appspot.com/o/images%2Fmutualser-logo-light.png?alt=media" alt="Mutualser Logo" width={120} height={34} className="object-contain group-data-[collapsible=icon]:hidden" />
                <Home className="hidden h-6 w-6 text-primary group-data-[collapsible=icon]:block"/>
             </Link>
           </div>
        </SidebarHeader>
        <SidebarContent>
          <SidebarMenu>
            {navItems.map((item) => (
              item && (
                <SidebarMenuItem key={item.label}>
                  {item.subItems ? (
                    <>
                      <SidebarMenuButton onClick={() => toggleMenu(item.label)} tooltip={item.label} isActive={item.subItems.some(si => getIsActive(si.href))}>
                        <item.icon />
                        <span>{item.label}</span>
                        <ChevronDown className={cn("ml-auto h-4 w-4 shrink-0 transition-transform duration-200", openMenus === item.label && "rotate-180")} />
                      </SidebarMenuButton>
                      <SidebarMenuSub data-state={openMenus === item.label ? 'open' : 'closed'}>
                        {item.subItems.map(subItem => (
                          <SidebarMenuSubItem key={subItem.href}>
                            <SidebarMenuSubButton asChild isActive={getIsActive(subItem.href)}>
                              <Link href={subItem.href}>
                                <subItem.icon className="h-4 w-4" />
                                <span>{subItem.label}</span>
                              </Link>
                            </SidebarMenuSubButton>
                          </SidebarMenuSubItem>
                        ))}
                      </SidebarMenuSub>
                    </>
                  ) : (
                    <SidebarMenuButton asChild isActive={getIsActive(item.href!)} tooltip={item.label}>
                      <Link href={item.href!}>
                        <item.icon />
                        <span>{item.label}</span>
                      </Link>
                    </SidebarMenuButton>
                  )}
                </SidebarMenuItem>
              )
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
        <main className="p-4 sm:p-6 md:p-8">
            {children}
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
};

export default AppShell;
