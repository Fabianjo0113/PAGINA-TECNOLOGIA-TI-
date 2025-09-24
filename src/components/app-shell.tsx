
'use client';

import React, { useEffect, useState, useMemo } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { useToast } from "@/hooks/use-toast";
import { SidebarProvider, Sidebar, SidebarHeader, SidebarContent, SidebarFooter, SidebarMenu, SidebarMenuItem, SidebarMenuButton, SidebarInset, SidebarTrigger, SidebarMenuSub, SidebarMenuSubItem, SidebarMenuSubButton } from '@/components/ui/sidebar';
import { LogOut, FilePlus, LayoutDashboard, Loader2, PackageOpen, List, Home, ChevronDown, FileText, Package, Truck, KeyRound, User as UserIcon, ChevronsLeft, Users, Settings, Bell, Layers, ChevronRight, ShoppingCart, Store, Wrench, ClipboardList, Archive, Landmark, Plane, Briefcase, Wand2, Video, Presentation, Workflow, Calendar, PackageCheck, Contact, BookOpen } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator } from '@/components/ui/dropdown-menu';
import { useCart } from '@/context/cart-context';
import { Badge } from '@/components/ui/badge';
import { getPendingOrdersCount, getUpcomingMaintenanceCount, getPendingRemisionesCount, getTotalEntregaRetiroCount, getUserProfile } from '@/lib/actions';

const ADMIN_EMAIL = 'soporteti.mutualser@gmail.com';

const navConfig = [
  {
    href: '/',
    label: 'Inicio',
    icon: Home,
    roles: ['ADMINISTRADOR', 'AUXILIAR DE SERVICIO TI', 'FINANCIERA', 'ASISTENTE ADMINISTRATIVO']
  },
  {
    label: 'Mantenimiento',
    icon: Wrench,
    roles: ['ADMINISTRADOR', 'AUXILIAR DE SERVICIO TI'],
    subItems: [
      { href: '/mantenimiento/cronograma', label: 'Cronograma', icon: Calendar },
      { href: '/mantenimiento', label: 'Buscar Acta', icon: FileText },
    ]
  },
  {
    label: 'Gestión Documental',
    icon: FileText,
    roles: ['ADMINISTRADOR', 'AUXILIAR DE SERVICIO TI'],
    subItems: [
      { href: '/actas', label: 'Actas Mantenimiento', icon: List },
      { href: '/actas-entrega-retiro', label: 'Actas Entrega/Retiro', icon: List },
      { href: '/remisiones/historial', label: 'Remisiones', icon: List },
      { href: '/gestion-actas/informe-tecnico/historial', label: 'Informes Técnicos', icon: List },
    ]
  },
  {
    label: 'Préstamo de Equipos',
    icon: Package,
    roles: ['ADMINISTRADOR', 'AUXILIAR DE SERVICIO TI'],
    subItems: [
      { href: '/solicitud-prestamo', label: 'Nueva Solicitud', icon: FilePlus },
      { href: '/prestamos/historial', label: 'Historial de Préstamos', icon: List },
      { href: '/prestamos/calendario', label: 'Calendario', icon: Calendar },
      { href: '/prestamos/entregas', label: 'Gestión de Entregas', icon: PackageCheck },
    ]
  },
  {
    label: 'Financiera',
    icon: Landmark,
    roles: ['ADMINISTRADOR', 'FINANCIERA', 'ASISTENTE ADMINISTRATIVO'],
    subItems: [
        { href: '/financiera', label: 'Nuevo Viático', icon: Plane },
        { href: '/financiera/viaticos/gestion', label: 'Gestión de Viáticos', icon: Wrench },
        { href: '/financiera/viaticos/historial', label: 'Historial de Viáticos', icon: ClipboardList },
        { href: '/financiera/tabla-viaticos', label: 'Tabla de Viáticos', icon: ClipboardList },
    ]
  },
  {
    label: 'e-lab Tienda',
    icon: ShoppingCart,
    roles: ['ADMINISTRADOR'],
    subItems: [
      { href: '/elab', label: 'Tienda', icon: Store },
      { href: '/admin/elab/products', label: 'Gestionar Productos', icon: Wrench },
      { href: '/admin/elab/orders', label: 'Historial de Pedidos', icon: ClipboardList },
    ]
  },
  {
    label: 'Curso Inducción',
    icon: BookOpen,
    href: '/curso-induccion',
    roles: ['ADMINISTRADOR', 'AUXILIAR DE SERVICIO TI', 'FINANCIERA', 'ASISTENTE ADMINISTRATIVO']
  },
   {
    label: 'Tutoriales',
    icon: Video,
    href: '/tutoriales',
    roles: ['ADMINISTRADOR', 'AUXILIAR DE SERVICIO TI', 'FINANCIERA', 'ASISTENTE ADMINISTRATIVO']
  },
  {
    label: 'Utilidades',
    icon: Wand2,
    roles: ['ADMINISTRADOR', 'AUXILIAR DE SERVICIO TI'],
    subItems: [
      { href: '/utilidades/generador-nomenclatura', label: 'Generador Nomenclatura', icon: Wand2 },
      { href: '/utilidades/nomenclatura', label: 'Ver Nomenclatura', icon: BookOpen },
      { href: '/utilidades/telepresencia', label: 'Agenda Telepresencia', icon: Video },
    ]
  },
   {
    label: 'Presentaciones',
    icon: Presentation,
    href: '/presentacion',
    roles: ['ADMINISTRADOR', 'AUXILIAR DE SERVICIO TI', 'FINANCIERA', 'ASISTENTE ADMINISTRATIVO']
  },
  {
    label: 'Administración',
    icon: Settings,
    roles: ['ADMINISTRADOR'],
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
  const [userRole, setUserRole] = useState<string | null>(null);
  const [userDisplayName, setUserDisplayName] = useState('');
  const [loading, setLoading] = useState(true);
  const [openMenus, setOpenMenus] = useState<string | null>(null);
  const { cartCount } = useCart();
  
  const [notificationCounts, setNotificationCounts] = useState({
    pendingOrders: 0,
    upcomingMaintenance: 0,
    pendingRemisiones: 0,
    totalEntregaRetiro: 0,
  });
  const [isNotifLoading, setIsNotifLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        const isUserAdmin = currentUser.email?.trim().toLowerCase() === ADMIN_EMAIL.toLowerCase();
        if (isUserAdmin) {
            setUserRole('ADMINISTRADOR');
            setUserDisplayName(currentUser.displayName || currentUser.email || '');
        } else {
            const profile = await getUserProfile(currentUser.uid);
            setUserRole(profile?.cargo || 'Unknown');
            setUserDisplayName(profile?.displayName || currentUser.displayName || '');
        }
      } else {
        setUserRole(null);
        setUserDisplayName('');
      }
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const isAdmin = useMemo(() => userRole === 'ADMINISTRADOR', [userRole]);

  const navItems = useMemo(() => {
    if (isAdmin) {
      return navConfig; // Admins see everything
    }
    if (!userRole) {
      return [];
    }
    return navConfig
        .filter(item => item.roles && item.roles.includes(userRole))
        .map(item => {
            if (item.subItems) {
                return {
                    ...item,
                    subItems: item.subItems.filter(subItem => 
                        !subItem.roles || subItem.roles.includes(userRole)
                    )
                };
            }
            return item;
        })
        .filter(item => !item.subItems || item.subItems.length > 0); // Remove empty menus
  }, [userRole, isAdmin]);

  useEffect(() => {
    if (user && isAdmin) {
      const fetchCounts = async () => {
        setIsNotifLoading(true);
        try {
          const [pendingOrders, upcomingMaintenance, pendingRemisiones, totalEntregaRetiro] = await Promise.all([
            getPendingOrdersCount(),
            getUpcomingMaintenanceCount(),
            getPendingRemisionesCount(),
            getTotalEntregaRetiroCount(),
          ]);
          setNotificationCounts({ pendingOrders, upcomingMaintenance, pendingRemisiones, totalEntregaRetiro });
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
        <SidebarHeader className="bg-white items-center justify-center py-2">
           <Link href="/">
              <Image src="https://i.ibb.co/VWKHwtkh/logo-mutualser.png" alt="Mutualser Logo" width={140} height={40} className="object-contain" />
           </Link>
        </SidebarHeader>

        <div className="flex justify-between items-center p-2 text-sidebar-foreground">
          <div className='flex items-center gap-3'>
            <Link href="/perfil" className="bg-white rounded-full p-1.5 cursor-pointer hover:ring-2 hover:ring-primary transition-all">
                <UserIcon className="h-6 w-6 text-[hsl(var(--sidebar-background))]" />
            </Link>
            <div>
                <p className="font-bold text-sm leading-tight">{userDisplayName.toUpperCase()}</p>
                <p className="text-xs opacity-80">{userRole}</p>
            </div>
          </div>
          <button className='opacity-70 hover:opacity-100'>
             <ChevronsLeft className="h-5 w-5" />
          </button>
        </div>
        
        <div className="flex justify-around items-center text-center text-sidebar-foreground p-3 border-y border-sidebar-border/50">
            <Link href="/" className="flex flex-col items-center gap-1 hover:text-white">
                <Home className="h-5 w-5" />
                <span className="text-xs font-medium">Inicio</span>
            </Link>
             {isAdmin && (
              <Link href="/dashboard" className="flex flex-col items-center gap-1 hover:text-white">
                  <LayoutDashboard className="h-5 w-5" />
                  <span className="text-xs font-medium">Reportes</span>
              </Link>
             )}
            <div className="flex flex-col items-center gap-1 text-sidebar-foreground/50 cursor-not-allowed">
                <Contact className="h-5 w-5" />
                <span className="text-xs font-medium">Contacto</span>
            </div>
        </div>

        <div className="p-3">
          <Input placeholder="Buscar" className="bg-white/90 text-black placeholder:text-gray-500 h-9" />
        </div>

        <SidebarContent>
          <SidebarMenu>
            {navItems.map((item, index) => (
              <SidebarMenuItem key={index}>
                {item.subItems && item.subItems.length > 0 ? (
                  <SidebarMenuSub open={openMenus === item.label}>
                    <SidebarMenuSubButton asChild>
                      <button onClick={() => toggleMenu(item.label)} className={cn("w-full", getIsActive(item.href || '') || item.subItems.some(sub => getIsActive(sub.href)) ? "bg-sidebar-accent" : "")}>
                          <item.icon />
                          <span>{item.label}</span>
                           <ChevronRight className={cn("ml-auto h-4 w-4 shrink-0 transition-transform duration-200", openMenus === item.label && "rotate-90")} />
                      </button>
                    </SidebarMenuSubButton>
                    <SidebarMenuSubItem>
                      {item.subItems.map((sub, subIndex) => (
                         <SidebarMenuSubItem key={subIndex} asChild>
                            <Link href={sub.href}>
                                <SidebarMenuSubButton isActive={pathname === sub.href}>
                                    <sub.icon />
                                    <span>{sub.label}</span>
                                </SidebarMenuSubButton>
                            </Link>
                         </SidebarMenuSubItem>
                      ))}
                    </SidebarMenuSubItem>
                  </SidebarMenuSub>
                ) : item.href ? (
                  <Link href={item.href} passHref>
                      <SidebarMenuButton isActive={pathname === item.href}>
                          <item.icon />
                          <span>{item.label}</span>
                      </SidebarMenuButton>
                  </Link>
                ) : null}
              </SidebarMenuItem>
            ))}
          </SidebarMenu>
        </SidebarContent>
        <SidebarFooter className="p-4 mt-auto">
          <SidebarMenu>
            <SidebarMenuItem>
               <SidebarMenuButton onClick={handleLogout} tooltip="Cerrar Sesión" className="mt-2">
                  <LogOut />
                  <span>Cerrar Sesión</span>
                </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarFooter>
      </Sidebar>
      <div className="relative flex min-h-svh flex-1 flex-col bg-background peer-data-[variant=inset]:min-h-[calc(100svh-theme(spacing.4))] md:peer-data-[variant=inset]:m-2 md:peer-data-[state=collapsed]:peer-data-[variant=inset]:ml-2 md:peer-data-[variant=inset]:ml-0 md:peer-data-[variant=inset]:rounded-xl md:peer-data-[variant=inset]:shadow">
        <header className="sticky top-0 z-20 flex h-auto min-h-20 flex-wrap items-center justify-between border-b bg-gray-50 px-6 shadow-sm">
            {/* Left Group */}
            <div className="flex items-center gap-6">
                <SidebarTrigger className="md:hidden" />
                <div className="hidden md:flex items-center gap-2 bg-white p-2 rounded-lg shadow-sm">
                    <Image src="https://i.ibb.co/4wfyS71/Recurso-6.png" alt="Gerencia de T.I. Logo" width={140} height={40} className="object-contain" />
                </div>
            </div>
            
            {/* Center Group - Welcome Message */}
            <div className="hidden md:block">
                <p className="font-semibold uppercase text-[#5cb85c]">
                    Hola, {getDisplayName(user)}
                </p>
            </div>


            {/* Right Group */}
            <div className="flex items-center gap-4 flex-wrap justify-end">
                 {/* Desktop Menu */}
                <div className="hidden md:flex items-center gap-5 text-xs font-semibold" style={{ color: '#5cb85c' }}>
                    {isAdmin && (
                      <Link href="/cart" className="relative flex flex-col items-center gap-1 transition-transform hover:-translate-y-0.5">
                          <ShoppingCart className="h-5 w-5" />
                          <span>Carrito</span>
                          {cartCount > 0 && (
                              <Badge variant="destructive" className="absolute -top-2 -right-2 h-5 w-5 justify-center rounded-full p-0">{cartCount}</Badge>
                          )}
                      </Link>
                    )}
                    <button className="flex flex-col items-center gap-1 transition-transform hover:-translate-y-0.5" disabled>
                        <Users className="h-5 w-5" />
                        <div className="flex items-center">
                            <span>Colaborador</span>
                            <ChevronDown className="h-3 w-3 ml-0.5" />
                        </div>
                    </button>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <button className="flex flex-col items-center gap-1 transition-transform hover:-translate-y-0.5 outline-none">
                            <Settings className="h-5 w-5" />
                            <span>Configuración</span>
                        </button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="text-foreground">
                        <DropdownMenuLabel>Configuración</DropdownMenuLabel>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem asChild className="cursor-pointer">
                           <Link href="/perfil">
                               <UserIcon className="mr-2 h-4 w-4" />
                              <span>Mi perfil</span>
                           </Link>
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                    {isAdmin && (
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <button className="relative flex flex-col items-center gap-1 transition-transform hover:-translate-y-0.5 outline-none">
                              <Bell className="h-5 w-5" />
                              <span>Notificaciones</span>
                              {totalNotifications > 0 && !isNotifLoading && (
                                <Badge variant="destructive" className="absolute -top-1 right-1 h-5 w-5 justify-center rounded-full p-0 text-xs">{totalNotifications}</Badge>
                              )}
                              {isNotifLoading && (
                                <span className="absolute -top-1 right-1 flex h-3 w-3">
                                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
                                    <span className="relative inline-flex rounded-full h-3 w-3 bg-primary/80"></span>
                                </span>
                              )}
                            </button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-64 text-foreground">
                            <DropdownMenuLabel>Notificaciones Pendientes</DropdownMenuLabel>
                            <DropdownMenuSeparator />
                            {isNotifLoading ? (
                              <div className="p-2 flex items-center justify-center">
                                <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
                              </div>
                            ) : totalNotifications > 0 ? (
                              <>
                                <NotificationItem href="/admin/elab/orders" icon={ShoppingCart} text="Pedidos Pendientes" count={notificationCounts.pendingOrders} />
                                <NotificationItem href="/actas" icon={Wrench} text="Mantenimientos Próximos" count={notificationCounts.upcomingMaintenance} />
                                <NotificationItem href="/remisiones/gestion" icon={Truck} text="Remisiones Pendientes" count={notificationCounts.pendingRemisiones} />
                              </>
                            ) : (
                              <div className="px-2 py-4 text-center text-sm text-muted-foreground">
                                No tienes notificaciones.
                              </div>
                            )}
                          </DropdownMenuContent>
                        </DropdownMenu>
                    )}
                    <button className="flex flex-col items-center gap-1 transition-transform hover:-translate-y-0.5" disabled>
                        <Layers className="h-5 w-5" />
                        <span>Más</span>
                    </button>
                    <button onClick={handleLogout} className="flex flex-col items-center gap-1 transition-transform hover:-translate-y-0.5">
                        <LogOut className="h-5 w-5" />
                        <span>Salir</span>
                    </button>
                </div>

                {/* Mobile Menu */}
                <div className="md:hidden flex items-center gap-2">
                     {isAdmin && (
                        <Link href="/cart" className="relative">
                            <Button variant="ghost" size="icon">
                                <ShoppingCart className="h-5 w-5 text-gray-600" />
                            </Button>
                            {cartCount > 0 && (
                                <Badge variant="destructive" className="absolute -top-1 -right-1 h-4 w-4 justify-center rounded-full p-0 text-xs">{cartCount}</Badge>
                            )}
                        </Link>
                     )}
                    {isAdmin && (
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon" className="relative">
                                  <Bell className="h-5 w-5 text-gray-600" />
                                  {totalNotifications > 0 && !isNotifLoading && (
                                    <Badge variant="destructive" className="absolute -top-1 -right-1 h-4 w-4 justify-center rounded-full p-0 text-xs">{totalNotifications}</Badge>
                                  )}
                              </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-64 text-foreground">
                            <DropdownMenuLabel>Notificaciones Pendientes</DropdownMenuLabel>
                            <DropdownMenuSeparator />
                            {isNotifLoading ? (
                              <div className="p-2 flex items-center justify-center">
                                <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
                              </div>
                            ) : totalNotifications > 0 ? (
                              <>
                                <NotificationItem href="/admin/elab/orders" icon={ShoppingCart} text="Pedidos Pendientes" count={notificationCounts.pendingOrders} />
                                <NotificationItem href="/actas" icon={Wrench} text="Mantenimientos Próximos" count={notificationCounts.upcomingMaintenance} />
                                <NotificationItem href="/remisiones/gestion" icon={Truck} text="Remisiones Pendientes" count={notificationCounts.pendingRemisiones} />
                              </>
                            ) : (
                              <div className="px-2 py-4 text-center text-sm text-muted-foreground">
                                No tienes notificaciones.
                              </div>
                            )}
                          </DropdownMenuContent>
                        </DropdownMenu>
                    )}
                    <Button onClick={handleLogout} variant="ghost" size="icon">
                        <LogOut className="h-5 w-5 text-gray-600" />
                    </Button>
                </div>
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
