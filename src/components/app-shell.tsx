
'use client';

import React, { useEffect, useState, useMemo } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { useToast } from "@/hooks/use-toast";
import { SidebarProvider, Sidebar, SidebarHeader, SidebarContent, SidebarMenu, SidebarMenuItem, SidebarMenuButton, SidebarTrigger, SidebarMenuSub, SidebarMenuSubItem, SidebarMenuSubButton } from '@/components/ui/sidebar';
import { LogOut, FilePlus, LayoutDashboard, Loader2, PackageOpen, List, Home, ChevronDown, FileText, Package, Truck, Settings, Bell, ShoppingCart, Store, Wrench, ClipboardList, Archive, Landmark, Plane, Briefcase, FilePenLine, Presentation, Users, Search, User as UserIcon, Bot } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator } from '@/components/ui/dropdown-menu';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { useCart } from '@/context/cart-context';
import { Badge } from '@/components/ui/badge';
import { getPendingOrdersCount, getUpcomingMaintenanceCount, getTotalRemisionesCount, getTotalEntregaRetiroCount } from '@/app/actions';
import { Input } from '@/components/ui/input';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { FloatingChat } from './floating-chat';


const ADMIN_EMAIL = 'soporteti.mutualser@gmail.com';
const FINANCIERA_EMAIL = 'kaluna@mutualser.org';

const navConfig = [
  { href: '/', label: 'Inicio', icon: Home, adminOnly: false },
  {
    label: 'Proyecto',
    icon: Presentation,
    adminOnly: true, // Only for admin
    subItems: [
      { href: '/presentacion', label: 'Presentación', icon: Presentation, adminOnly: true },
    ]
  },
  {
    label: 'Utilidades',
    icon: Wrench,
    adminOnly: true, // Only for admin
    subItems: [
        { href: '/dashboard', label: 'Reportes y Estadísticas', icon: LayoutDashboard, adminOnly: true },
    ]
  },
  {
    label: 'Gestión de Actas',
    icon: FileText,
    adminOnly: false,
    subItems: [
      { href: '/crear-acta', label: 'Checklist Mantenimiento', icon: FilePlus, adminOnly: false },
      { href: '/entrega-retiro-equipos', label: 'Acta Entrega/Retiro', icon: PackageOpen, adminOnly: true },
      { href: '/actas', label: 'Historial Mantenimiento', icon: List, adminOnly: true },
      { href: '/actas-entrega-retiro', label: 'Historial Entrega/Retiro', icon: List, adminOnly: true },
    ]
  },
  {
    label: 'Inventario y Remisiones',
    icon: Archive,
    adminOnly: false,
    subItems: [
      { href: '/inventario', label: 'Inventario', icon: Archive, adminOnly: false },
      { href: '/remisiones', label: 'Nueva Remisión', icon: FilePlus, adminOnly: true },
      { href: '/remisiones/historial', label: 'Historial Remisiones', icon: List, adminOnly: true }
    ]
  },
  {
    label: 'Financiera',
    icon: Landmark,
    adminOnly: false,
    subItems: [
        { href: '/financiera', label: 'Dashboard', icon: LayoutDashboard, adminOnly: true },
        { href: '/financiera/viaticos', label: 'Nuevo Viático', icon: Plane, adminOnly: false },
        { href: '/financiera/viaticos/historial', label: 'Historial de Viáticos', icon: List, adminOnly: false },
        { href: '/financiera/tabla-viaticos', label: 'Tabla de Viáticos', icon: ClipboardList, adminOnly: false },
    ]
  },
  {
    label: 'e-lab Tienda',
    icon: ShoppingCart,
    adminOnly: true,
    subItems: [
      { href: '/elab', label: 'Tienda', icon: Store, adminOnly: true },
      { href: '/admin/elab/products', label: 'Productos', icon: Wrench, adminOnly: true },
      { href: '/admin/elab/orders', label: 'Pedidos', icon: ClipboardList, adminOnly: true },
    ]
  },
  {
    label: 'Administración',
    icon: Settings,
    adminOnly: true,
    subItems: [
        { href: '/admin/users', label: 'Usuarios', icon: Users, adminOnly: true },
        { href: '/admin/lider-proceso', label: 'Líderes', icon: Briefcase, adminOnly: true },
    ]
  }
];

const getInitials = (name: string | null | undefined) => {
    if (!name) return 'U';
    return name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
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
  const [isChatOpen, setIsChatOpen] = useState(false);
  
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
  const isFinanciera = useMemo(() => user?.email?.trim().toLowerCase() === FINANCIERA_EMAIL.toLowerCase(), [user]);
  const isBasicUser = useMemo(() => !isAdmin && !isFinanciera, [isAdmin, isFinanciera]);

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
    if (isFinanciera) {
      const financieraSection = navConfig.find(item => item.label === 'Financiera');
      return financieraSection ? [financieraSection] : [];
    }

    if (isBasicUser) {
        const viaticosSection = navConfig.find(item => item.label === 'Financiera');
        if (viaticosSection) {
            return [{
                ...viaticosSection,
                subItems: viaticosSection.subItems.filter(sub => sub.href === '/financiera/viaticos' || sub.href === '/financiera/tabla-viaticos')
            }];
        }
        return [];
    }

    // Admin sees everything
    return navConfig
        .filter(item => !item.adminOnly || isAdmin) 
        .map(item => {
            if (item.subItems) {
                const filteredSubItems = item.subItems.filter(sub => !sub.adminOnly || isAdmin);
                if (filteredSubItems.length === 0) return null;
                return { ...item, subItems: filteredSubItems };
            }
            return item;
        })
        .filter(Boolean) as (typeof navConfig[number] & { subItems?: typeof navConfig[number]['subItems'] })[];
  }, [isAdmin, isFinanciera, isBasicUser]);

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
  
  const getPageTitle = () => {
    if (pathname === '/') return 'Inicio';
    
    const allItems = navItems.flatMap(item => item.subItems ? item.subItems : [item]);
    
    const bestMatch = allItems
      .filter(item => item && item.href && pathname.startsWith(item.href))
      .sort((a, b) => b.href.length - a.href.length)[0];
      
    return bestMatch?.label || 'Inicio';
  };

  const pageTitle = getPageTitle();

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
      <Sidebar collapsible="icon">
        <SidebarHeader className="p-4">
          <Link href="/">
              <Image src="https://i.ibb.co/vCGfnpGW/Recurso-7.png" alt="Gerencia TI Logo" width={100} height={40} className="object-contain group-data-[collapsible=icon]:hidden" data-ai-hint="logo"/>
              <Image src="https://i.ibb.co/sxPm1Kj/logo-ti.png" alt="Gerencia TI Logo" width={32} height={32} className="object-contain hidden group-data-[collapsible=icon]:block" data-ai-hint="logo"/>
          </Link>
        </SidebarHeader>
        <SidebarContent>
          <SidebarMenu>
            {navItems.map((item) => (
              <SidebarMenuItem key={item.label}>
                {item.subItems ? (
                  <>
                    <SidebarMenuButton 
                      onClick={() => toggleMenu(item.label)} 
                      isActive={item.subItems.some(si => getIsActive(si.href))} 
                      className="justify-between"
                      tooltip={item.label}
                    >
                      <div className="flex gap-3 items-center">
                          <item.icon className="h-5 w-5 shrink-0" />
                          <span className="group-data-[collapsible=icon]:hidden">{item.label}</span>
                      </div>
                      <ChevronDown className={cn("h-4 w-4 shrink-0 transition-transform duration-200 group-data-[collapsible=icon]:hidden", openMenus === item.label && "rotate-180")} />
                    </SidebarMenuButton>
                    <SidebarMenuSub data-state={openMenus === item.label ? 'open' : 'closed'}>
                      {item.subItems.map(subItem => (
                        <SidebarMenuSubItem key={subItem.href}>
                          <SidebarMenuSubButton asChild isActive={getIsActive(subItem.href)}>
                            <Link href={subItem.href}>
                              <span>{subItem.label}</span>
                            </Link>
                          </SidebarMenuSubButton>
                        </SidebarMenuSubItem>
                      ))}
                    </SidebarMenuSub>
                  </>
                ) : (
                  <SidebarMenuButton asChild isActive={getIsActive(item.href!)} tooltip={item.label}>
                    <Link href={item.href!} className="flex gap-3 items-center">
                      <item.icon className="h-5 w-5 shrink-0" />
                      <span className="group-data-[collapsible=icon]:hidden">{item.label}</span>
                    </Link>
                  </SidebarMenuButton>
                )}
              </SidebarMenuItem>
            ))}
          </SidebarMenu>
        </SidebarContent>
      </Sidebar>

      <div className="flex-1 flex flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-sidebar-border bg-sidebar text-sidebar-foreground px-6 shadow-sm">
            <div className="flex items-center gap-2">
                <SidebarTrigger className="md:hidden" />
                <h1 className="text-lg font-semibold">{pageTitle}</h1>
            </div>
            
            <div className="flex items-center gap-4">
              <div className="relative hidden sm:block">
                  <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-sidebar-foreground/60" />
                  <Input placeholder="Buscar..." className="pl-8 h-9 w-40 lg:w-64 bg-sidebar-border border-sidebar-border placeholder:text-sidebar-foreground/60 focus:bg-sidebar-accent" />
              </div>
              
              {isAdmin && (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon" className="relative hover:bg-sidebar-accent">
                      <Bell className="h-5 w-5" />
                       {totalNotifications > 0 && !isNotifLoading && (
                          <span className="absolute -top-0.5 -right-0.5 flex h-3 w-3">
                              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
                              <span className="relative inline-flex rounded-full h-3 w-3 bg-primary"></span>
                          </span>
                        )}
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-64">
                    <DropdownMenuLabel>Notificaciones</DropdownMenuLabel>
                    <DropdownMenuSeparator />
                     {isNotifLoading ? (
                        <div className="p-2 flex items-center justify-center">
                          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
                        </div>
                      ) : totalNotifications > 0 ? (
                        <>
                          <NotificationItem href="/admin/elab/orders" icon={ShoppingCart} text="Pedidos Pendientes" count={notificationCounts.pendingOrders} />
                          <NotificationItem href="/actas" icon={Wrench} text="Mantenimientos Próximos" count={notificationCounts.upcomingMaintenance} />
                          <NotificationItem href="/remisiones/historial" icon={Truck} text="Total Remisiones" count={notificationCounts.totalRemisiones} />
                          <NotificationItem href="/actas-entrega-retiro" icon={Package} text="Total Actas Entrega/Retiro" count={notificationCounts.totalEntregaRetiro} />
                        </>
                      ) : (
                        <div className="px-2 py-4 text-center text-sm text-muted-foreground">
                          No tienes notificaciones.
                        </div>
                      )}
                  </DropdownMenuContent>
                </DropdownMenu>
              )}

               {isAdmin && (
                  <Link href="/cart" className="relative">
                      <Button variant="ghost" size="icon" className="hover:bg-sidebar-accent">
                          <ShoppingCart className="h-5 w-5" />
                      </Button>
                      {cartCount > 0 && (
                          <Badge variant="destructive" className="absolute -top-1 -right-1 h-4 w-4 justify-center rounded-full p-0 text-xs">{cartCount}</Badge>
                      )}
                  </Link>
                )}

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="relative h-8 w-8 rounded-full hover:bg-sidebar-accent">
                    <Avatar className="h-8 w-8">
                       <AvatarImage src={user.photoURL ?? undefined} alt={user.displayName || 'Avatar'} />
                      <AvatarFallback>{getInitials(user.displayName)}</AvatarFallback>
                    </Avatar>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuLabel>
                    <p className="text-sm font-medium leading-none">{user.displayName}</p>
                    <p className="text-xs leading-none text-muted-foreground">{user.email}</p>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                   <DropdownMenuItem asChild className="cursor-pointer">
                     <Link href="/perfil"><UserIcon className="mr-2 h-4 w-4" /><span>Mi Perfil</span></Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild className="cursor-pointer">
                    <Link href="/dashboard"><LayoutDashboard className="mr-2 h-4 w-4" /><span>Reportes</span></Link>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={handleLogout} className="cursor-pointer text-destructive focus:text-destructive">
                    <LogOut className="mr-2 h-4 w-4" />
                    <span>Cerrar Sesión</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
        </header>
        <main className="flex-1 bg-muted/30 p-4 sm:p-6 md:p-8 overflow-auto">
            {children}
        </main>
        
        <FloatingChat isOpen={isChatOpen} onClose={() => setIsChatOpen(false)} />
        <TooltipProvider>
            <Tooltip>
                <TooltipTrigger asChild>
                    <Button
                        onClick={() => setIsChatOpen(true)}
                        className="fixed bottom-6 right-6 h-16 w-16 rounded-full shadow-lg z-40 bg-card hover:bg-muted p-2 transition-transform hover:scale-110"
                        aria-label="Abrir Asistente de TI"
                    >
                        <Image src="https://i.ibb.co/PZmsLqqZ/logo-chat.png" alt="Asistente de TI" width={56} height={56} className="object-contain" />
                    </Button>
                </TooltipTrigger>
                <TooltipContent side="left">
                    <p>Asistente de TI</p>
                </TooltipContent>
            </Tooltip>
        </TooltipProvider>

      </div>
    </SidebarProvider>
  );
};

export default AppShell;
