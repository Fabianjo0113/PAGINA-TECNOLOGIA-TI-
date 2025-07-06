
'use client';

import React, { useEffect, useState, useMemo } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { useToast } from "@/hooks/use-toast";
import { SidebarProvider, Sidebar, SidebarHeader, SidebarContent, SidebarFooter, SidebarMenu, SidebarMenuItem, SidebarMenuButton, SidebarInset, SidebarTrigger, SidebarMenuSub, SidebarMenuSubItem, SidebarMenuSubButton } from '@/components/ui/sidebar';
import { LogOut, FilePlus, LayoutDashboard, Loader2, PackageOpen, List, Home, ChevronDown, FileText, Package, Truck, KeyRound, User as UserIcon, ChevronsLeft, Users, Settings, Bell, Layers, ChevronRight, ShoppingCart, Store, Wrench, ClipboardList, Archive, Landmark, Plane, Briefcase } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator } from '@/components/ui/dropdown-menu';
import { useCart } from '@/context/cart-context';
import { Badge } from '@/components/ui/badge';
import { getPendingOrdersCount, getUpcomingMaintenanceCount, getTotalRemisionesCount, getTotalEntregaRetiroCount } from '@/app/actions';

const ADMIN_EMAIL = 'soporteti.mutualser@gmail.com';

const navConfig = [
  {
    href: '/',
    label: 'Inicio',
    icon: Home,
  },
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
  {
    label: 'Remisiones',
    icon: Truck,
    admin: true,
    subItems: [
      { href: '/remisiones', label: 'Nueva Remisión', icon: FilePlus },
      { href: '/remisiones/historial', label: 'Historial', icon: List },
    ]
  },
  {
    label: 'Inventario',
    icon: Archive,
    subItems: [
      { href: '/inventario', label: 'Listado de Inventario', icon: List },
      { href: '/inventario/nuevo', label: 'Nuevo Equipo', icon: FilePlus },
    ]
  },
  {
    label: 'Financiera',
    icon: Landmark,
    admin: true,
    subItems: [
        { href: '/financiera', label: 'Dashboard Financiero', icon: LayoutDashboard },
        { href: '/financiera/viaticos', label: 'Viáticos', icon: Plane },
        { href: '/financiera/tabla-viaticos', label: 'Tabla de Viáticos', icon: ClipboardList },
    ]
  },
  {
    label: 'e-lab Tienda',
    icon: ShoppingCart,
    admin: true,
    subItems: [
      { href: '/elab', label: 'Tienda', icon: Store },
      { href: '/admin/elab/products', label: 'Gestionar Productos', icon: Wrench },
      { href: '/admin/elab/orders', label: 'Historial de Pedidos', icon: ClipboardList },
    ]
  },
  {
    label: 'Administración',
    icon: Settings,
    admin: true,
    subItems: [
        { href: '/admin/users', label: 'Gestionar Usuarios', icon: Users },
        { href: '/dashboard', label: 'Reportes', icon: LayoutDashboard },
        { href: '/admin/lider-proceso', label: 'Líder de Proceso', icon: Briefcase },
    ]
  }
];

const getDisplayName = (user: User | null): string => {
    if (!user) return 'Usuario';
    if (user.displayName) {
        return user.displayName.toUpperCase();
    }
    if (user.email) {
        // Fallback to email username, capitalized
        return user.email.split('@')[0].toUpperCase();
    }
    return 'USUARIO';
};

const NotificationItem = ({ href, icon: Icon, text, count }: { href: string, icon: React.ElementType, text: string, count: number }) => {
  if (count === 0) return null;
  return (
    <DropdownMenuItem asChild className="cursor-pointer">
      <Link href={href} className="flex justify-between items-center w-full">
        <div className="flex items-center gap-2">
          <Icon className="h-4 w-4 text-muted-foreground" />
          <span>{text}</span>
        </div>
        <Badge variant="secondary">{count}</Badge>
      </Link>
    </DropdownMenuItem>
  );
};


const AppShell = ({ children }: { children: React.ReactNode }) => {
  const pathname = usePathname();
  const router = useRouter();
  const { toast } = useToast();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [openMenus, setOpenMenus] = useState<string | null>(null);
  const { cartCount } = useCart();
  
  const [notificationCounts, setNotificationCounts] = useState({
    pendingOrders: 0,
    upcomingMaintenance: 0,
    totalRemisiones: 0,
    totalEntregaRetiro: 0,
  });
  const [isNotifLoading, setIsNotifLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const isAdmin = useMemo(() => user?.email?.trim().toLowerCase() === ADMIN_EMAIL.toLowerCase(), [user]);

  useEffect(() => {
    if (user && isAdmin) {
      const fetchCounts = async () => {
        setIsNotifLoading(true);
        try {
          const [pendingOrders, upcomingMaintenance, totalRemisiones, totalEntregaRetiro] = await Promise.all([
            getPendingOrdersCount(),
            getUpcomingMaintenanceCount(),
            getTotalRemisionesCount(),
            getTotalEntregaRetiroCount(),
          ]);
          setNotificationCounts({ pendingOrders, upcomingMaintenance, totalRemisiones, totalEntregaRetiro });
        } catch (error) {
          console.error("Failed to fetch notification counts:", error);
        } finally {
          setIsNotifLoading(false);
        }
      };
      fetchCounts();
    } else {
        setIsNotifLoading(false);
    }
  }, [user, isAdmin]);

  const totalNotifications = Object.values(notificationCounts).reduce((sum, count) => sum + count, 0);
  
  const publicRoutes = useMemo(() => ['/login', '/signup', '/forgot-password'], []);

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
    if (activeParent) {
      setOpenMenus(activeParent.label);
    }
  }, [pathname, navItems]);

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
  
  return (
    <SidebarProvider>
      <Sidebar>
        <SidebarHeader className="bg-sidebar items-center justify-center p-4 border-b border-sidebar-border">
           <Link href="/" className="flex items-center gap-2">
            <Image src="https://i.ibb.co/vCGfnpGW/Recurso-7.png" alt="Gerencia TI Logo" width={40} height={40} className="object-contain" />
            <div className="text-lg font-bold text-sidebar-foreground group-data-[collapsible=icon]:hidden">
                Gerencia de T.I.
            </div>
          </Link>
        </SidebarHeader>

        <SidebarContent>
          <SidebarMenu>
            {navItems.map((item) => (
              item && (
                <SidebarMenuItem key={item.label}>
                  {item.subItems ? (
                    <>
                      <SidebarMenuButton onClick={() => toggleMenu(item.label)} isActive={item.href ? getIsActive(item.href) : item.subItems.some(si => getIsActive(si.href))} className="justify-between">
                        <div className="flex gap-2 items-center">
                            <item.icon className="h-4 w-4 shrink-0" />
                            <span className="group-data-[collapsible=icon]:hidden">{item.label}</span>
                        </div>
                        <ChevronDown className={cn("h-4 w-4 shrink-0 transition-transform duration-200 group-data-[collapsible=icon]:hidden", openMenus === item.label && "rotate-180")} />
                      </SidebarMenuButton>
                      <SidebarMenuSub data-state={openMenus === item.label ? 'open' : 'closed'} className="border-sidebar-border/50">
                        {item.subItems.map(subItem => (
                          <SidebarMenuSubItem key={subItem.href}>
                            <SidebarMenuSubButton asChild isActive={getIsActive(subItem.href)}>
                              <Link href={subItem.href}>
                                <subItem.icon/>
                                <span>{subItem.label}</span>
                              </Link>
                            </SidebarMenuSubButton>
                          </SidebarMenuSubItem>
                        ))}
                      </SidebarMenuSub>
                    </>
                  ) : (
                    <SidebarMenuButton asChild isActive={getIsActive(item.href!)}>
                      <Link href={item.href!} className="justify-between">
                        <div className="flex gap-2 items-center">
                          <item.icon className="h-4 w-4 shrink-0" />
                          <span className="group-data-[collapsible=icon]:hidden">{item.label}</span>
                        </div>
                      </Link>
                    </SidebarMenuButton>
                  )}
                </SidebarMenuItem>
              )
            ))}
          </SidebarMenu>
        </SidebarContent>
        <SidebarFooter className="p-2 border-t border-sidebar-border">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="w-full justify-start items-center gap-2 p-2 hover:bg-sidebar-accent/50">
                     <UserIcon className="h-8 w-8 rounded-full bg-primary text-primary-foreground p-1.5"/>
                     <div className="text-left group-data-[collapsible=icon]:hidden">
                        <p className="font-semibold text-sm">{user.displayName || user.email}</p>
                        <p className="text-xs text-sidebar-foreground/70">{isAdmin ? 'Administrador' : 'Auxiliar de TI'}</p>
                     </div>
                </Button>
            </DropdownMenuTrigger>
             <DropdownMenuContent side="right" align="start" className="w-56">
                <DropdownMenuLabel>{user.displayName}</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                    <Link href="/perfil"><UserIcon className="mr-2"/>Mi Perfil</Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                    <Link href="/settings"><Settings className="mr-2"/>Configuración</Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleLogout}>
                    <LogOut className="mr-2"/>Cerrar Sesión
                </DropdownMenuItem>
             </DropdownMenuContent>
          </DropdownMenu>
        </SidebarFooter>
      </Sidebar>
      <div className="relative flex min-h-svh flex-1 flex-col bg-background peer-data-[variant=inset]:min-h-[calc(100svh-theme(spacing.4))] md:peer-data-[variant=inset]:m-2 md:peer-data-[state=collapsed]:peer-data-[variant=inset]:ml-2 md:peer-data-[variant=inset]:ml-0 md:peer-data-[variant=inset]:rounded-xl md:peer-data-[variant=inset]:shadow">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b bg-background/80 backdrop-blur-sm px-6">
            <div className="flex items-center gap-2">
                <SidebarTrigger className="md:hidden" />
                <h1 className="text-xl font-semibold">{navConfig.find(item => getIsActive(item.href || ''))?.label || pathname.split('/').pop()?.replace(/-/g, ' ')}</h1>
            </div>

            <div className="flex items-center gap-4">
                {isAdmin && (
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="relative">
                            <Bell className="h-5 w-5" />
                            {totalNotifications > 0 && !isNotifLoading && (
                            <span className="absolute top-1 right-1 flex h-3 w-3">
                                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
                                <span className="relative inline-flex rounded-full h-3 w-3 bg-primary"></span>
                            </span>
                            )}
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-80">
                        <DropdownMenuLabel>Notificaciones Pendientes</DropdownMenuLabel>
                        <DropdownMenuSeparator />
                        {isNotifLoading ? (
                            <div className="p-2 flex items-center justify-center"><Loader2 className="h-5 w-5 animate-spin"/></div>
                        ) : totalNotifications > 0 ? (
                            <>
                            <NotificationItem href="/admin/elab/orders" icon={ShoppingCart} text="Pedidos Pendientes" count={notificationCounts.pendingOrders} />
                            <NotificationItem href="/actas" icon={Wrench} text="Mantenimientos Próximos" count={notificationCounts.upcomingMaintenance} />
                            <NotificationItem href="/remisiones/historial" icon={Truck} text="Total Remisiones" count={notificationCounts.totalRemisiones} />
                            <NotificationItem href="/actas-entrega-retiro" icon={Package} text="Total Actas Entrega/Retiro" count={notificationCounts.totalEntregaRetiro} />
                            </>
                        ) : (
                            <div className="p-4 text-center text-sm text-muted-foreground">No tienes notificaciones.</div>
                        )}
                      </DropdownMenuContent>
                    </DropdownMenu>
                )}
                 {isAdmin && (
                    <Link href="/cart" className="relative">
                        <Button variant="ghost" size="icon">
                            <ShoppingCart className="h-5 w-5" />
                        </Button>
                        {cartCount > 0 && (
                            <Badge variant="destructive" className="absolute -top-1 -right-1 h-5 w-5 justify-center rounded-full p-0 text-xs">{cartCount}</Badge>
                        )}
                    </Link>
                 )}
            </div>
        </header>
        <main className="flex-1 p-4 sm:p-6 md:p-8">
            {children}
        </main>
      </div>
    </SidebarProvider>
  );
};

export default AppShell;
