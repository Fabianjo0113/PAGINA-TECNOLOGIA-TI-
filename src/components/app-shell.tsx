
'use client';

import React, { useEffect, useState, useMemo } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { useToast } from "@/hooks/use-toast";
import { SidebarProvider, Sidebar, SidebarHeader, SidebarContent, SidebarMenu, SidebarMenuItem, SidebarMenuButton, SidebarTrigger, SidebarMenuSub, SidebarMenuSubItem, SidebarMenuSubButton, SidebarFooter } from '@/components/ui/sidebar';
import { LogOut, FilePlus, LayoutDashboard, Loader2, PackageOpen, List, Home, ChevronDown, FileText, Package, Truck, KeyRound, User as UserIcon, ChevronsLeft, Users, Settings, Bell, Layers, ChevronRight, ShoppingCart, Store, Wrench, ClipboardList, Archive, Landmark, Plane, Briefcase, Wand2, Video, Presentation, Workflow, Calendar, PackageCheck, Contact, BookOpen, Bot, Users2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator } from '@/components/ui/dropdown-menu';
import { useCart } from '@/context/cart-context';
import { Badge } from '@/components/ui/badge';
import { getPendingOrdersCount, getUpcomingMaintenanceCount, getPendingRemisionesCount, getTotalEntregaRetiroCount, getUserProfile } from '@/lib/actions';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';

const ADMIN_EMAIL = 'soporteti.mutualser@gmail.com';
const COORDINADOR_SOPORTE_ROLE = 'COORDINADOR DE SOPORTE';

const navConfig = [
  {
    href: '/',
    label: 'Inicio',
    icon: Home,
    roles: ['ADMINISTRADOR', 'AUXILIAR DE SERVICIO TI', 'FINANCIERA', 'ASISTENTE ADMINISTRATIVO', COORDINADOR_SOPORTE_ROLE]
  },
  {
    label: 'Gestión Documental',
    icon: FileText,
    roles: ['ADMINISTRADOR', 'AUXILIAR DE SERVICIO TI', COORDINADOR_SOPORTE_ROLE],
    subItems: [
      { href: '/actas', label: 'Actas de Mantenimiento', icon: List, roles: ['ADMINISTRADOR', 'AUXILIAR DE SERVICIO TI', COORDINADOR_SOPORTE_ROLE] },
      { href: '/actas-entrega-retiro/historial', label: 'Actas de Entrega y Retiro', icon: Package, roles: ['ADMINISTRADOR', COORDINADOR_SOPORTE_ROLE] },
      { href: '/gestion-actas/informe-tecnico/historial', label: 'Informe Técnico', icon: FileText, roles: ['ADMINISTRADOR', 'AUXILIAR DE SERVICIO TI', COORDINADOR_SOPORTE_ROLE] },
      { href: '/mantenimiento/cronograma', label: 'Programación', icon: Calendar, roles: ['ADMINISTRADOR', 'AUXILIAR DE SERVICIO TI', COORDINADOR_SOPORTE_ROLE] },
    ]
  },
  {
    label: 'Préstamo de Equipos',
    icon: Package,
    roles: ['ADMINISTRADOR', 'AUXILIAR DE SERVICIO TI', COORDINADOR_SOPORTE_ROLE],
    subItems: [
      { href: '/solicitud-prestamo', label: 'Nueva Solicitud', icon: FilePlus, roles: ['ADMINISTRADOR', 'AUXILIAR DE SERVICIO TI', COORDINADOR_SOPORTE_ROLE] },
      { href: '/prestamos/historial', label: 'Historial de Préstamos', icon: List, roles: ['ADMINISTRADOR', 'AUXILIAR DE SERVICIO TI', COORDINADOR_SOPORTE_ROLE] },
      { href: '/prestamos/calendario', label: 'Calendario', icon: Calendar, roles: ['ADMINISTRADOR', 'AUXILIAR DE SERVICIO TI', COORDINADOR_SOPORTE_ROLE] },
      { href: '/prestamos/entregas', label: 'Gestión de Entregas', icon: PackageCheck, roles: ['ADMINISTRADOR', COORDINADOR_SOPORTE_ROLE] },
    ]
  },
  {
    label: 'Financiera',
    icon: Landmark,
    roles: ['ADMINISTRADOR', 'FINANCIERA', 'ASISTENTE ADMINISTRATIVO', COORDINADOR_SOPORTE_ROLE],
    subItems: [
        { href: '/financiera', label: 'Nuevo Viático', icon: Plane, roles: ['ADMINISTRADOR', 'FINANCIERA', 'ASISTENTE ADMINISTRATIVO', COORDINADOR_SOPORTE_ROLE] },
        { href: '/financiera/viaticos/gestion', label: 'Gestión de Viáticos', icon: Wrench, roles: ['ADMINISTRADOR', 'FINANCIERA', COORDINADOR_SOPORTE_ROLE] },
        { href: '/financiera/viaticos/historial', label: 'Historial de Viáticos', icon: ClipboardList, roles: ['ADMINISTRADOR', 'FINANCIERA', 'ASISTENTE ADMINISTRATIVO', COORDINADOR_SOPORTE_ROLE] },
        { href: '/financiera/tabla-viaticos', label: 'Tabla de Viáticos', icon: ClipboardList, roles: ['ADMINISTRADOR', 'FINANCIERA', 'ASISTENTE ADMINISTRATIVO', COORDINADOR_SOPORTE_ROLE] },
    ]
  },
    {
    label: 'Remisiones',
    icon: Truck,
    roles: ['ADMINISTRADOR', COORDINADOR_SOPORTE_ROLE],
    subItems: [
      { href: '/remisiones', label: 'Nueva Remisión', icon: FilePlus, roles: ['ADMINISTRADOR', COORDINADOR_SOPORTE_ROLE] },
      { href: '/remisiones/historial', label: 'Historial', icon: List, roles: ['ADMINISTRADOR', COORDINADOR_SOPORTE_ROLE] },
      { href: '/remisiones/gestion', label: 'Gestión', icon: Wrench, roles: ['ADMINISTRADOR', COORDINADOR_SOPORTE_ROLE] },
    ]
  },
  {
    label: 'e-lab Tienda',
    icon: ShoppingCart,
    roles: ['ADMINISTRADOR', COORDINADOR_SOPORTE_ROLE],
    subItems: [
      { href: '/elab', label: 'Tienda', icon: Store, roles: ['ADMINISTRADOR', COORDINADOR_SOPORTE_ROLE] },
      { href: '/admin/elab/products', label: 'Gestionar Productos', icon: Wrench, roles: ['ADMINISTRADOR', COORDINADOR_SOPORTE_ROLE] },
      { href: '/admin/elab/orders', label: 'Historial de Pedidos', icon: ClipboardList, roles: ['ADMINISTRADOR', COORDINADOR_SOPORTE_ROLE] },
    ]
  },
   {
    label: 'Soporte IA',
    icon: Bot,
    roles: ['ADMINISTRADOR', 'AUXILIAR DE SERVICIO TI', 'FINANCIERA', 'ASISTENTE ADMINISTRATIVO', COORDINADOR_SOPORTE_ROLE],
    subItems: [
      { href: '/knowledge-base', label: 'Base de Conocimiento', icon: BookOpen, roles: ['ADMINISTRADOR', 'AUXILIAR DE SERVICIO TI', 'FINANCIERA', 'ASISTENTE ADMINISTRATIVO', COORDINADOR_SOPORTE_ROLE] },
    ]
  },
  {
    label: 'Curso Inducción',
    icon: BookOpen,
    href: '/curso-induccion',
    roles: ['ADMINISTRADOR', 'AUXILIAR DE SERVICIO TI', 'FINANCIERA', 'ASISTENTE ADMINISTRATIVO', COORDINADOR_SOPORTE_ROLE]
  },
   {
    label: 'Tutoriales',
    icon: Video,
    href: '/tutoriales',
    roles: ['ADMINISTRADOR', 'AUXILIAR DE SERVICIO TI', 'FINANCIERA', 'ASISTENTE ADMINISTRATIVO', COORDINADOR_SOPORTE_ROLE]
  },
  {
    label: 'Utilidades',
    icon: Wand2,
    roles: ['ADMINISTRADOR', 'AUXILIAR DE SERVICIO TI', 'FINANCIERA', 'ASISTENTE ADMINISTRATIVO', COORDINADOR_SOPORTE_ROLE],
    subItems: [
      { href: '/utilidades/generador-nomenclatura', label: 'Generador Nomenclatura', icon: Wand2, roles: ['ADMINISTRADOR', 'AUXILIAR DE SERVICIO TI', 'FINANCIERA', 'ASISTENTE ADMINISTRATIVO', COORDINADOR_SOPORTE_ROLE] },
      { href: '/utilidades/nomenclatura', label: 'Ver Nomenclatura', icon: BookOpen, roles: ['ADMINISTRADOR', 'AUXILIAR DE SERVICIO TI', 'FINANCIERA', 'ASISTENTE ADMINISTRATIVO', COORDINADOR_SOPORTE_ROLE] },
      { href: '/utilidades/telepresencia', label: 'Agenda Telepresencia', icon: Video, roles: ['ADMINISTRADOR', 'AUXILIAR DE SERVICIO TI', 'FINANCIERA', 'ASISTENTE ADMINISTRATIVO', COORDINADOR_SOPORTE_ROLE] },
    ]
  },
   {
    label: 'Presentaciones',
    icon: Presentation,
    href: '/presentacion',
    roles: ['ADMINISTRADOR', 'AUXILIAR DE SERVICIO TI', 'FINANCIERA', 'ASISTENTE ADMINISTRATIVO', COORDINADOR_SOPORTE_ROLE]
  },
  {
    label: 'Administración',
    icon: Settings,
    roles: ['ADMINISTRADOR'],
    subItems: [
        { href: '/admin/users', label: 'Gestionar Usuarios', icon: Users, roles: ['ADMINISTRADOR'] },
        { href: '/admin/planta-personal', label: 'Planta de Personal', icon: Users2, roles: ['ADMINISTRADOR'] },
        { href: '/dashboard', label: 'Reportes', icon: LayoutDashboard, roles: ['ADMINISTRADOR'] },
        { href: '/admin/lider-proceso', label: 'Líder de Proceso', icon: Briefcase, roles: ['ADMINISTRADOR'] },
    ]
  }
];

const getDisplayName = (user: User | null): string => {
    if (!user) return 'Usuario';
    if (user.displayName) {
        return user.displayName.toUpperCase();
    }
    if (user.email) {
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
  const [loading, setLoading] = useState(true);
  const [openMenus, setOpenMenus] = useState<string | null>(null);
  const { cartCount } = useCart();
  
  const [notificationCounts, setNotificationCounts] = useState({
    pendingOrders: 0,
    upcomingMaintenance: 0,
    pendingRemisiones: 0,
  });
  const [isNotifLoading, setIsNotifLoading] = useState(true);
  const [userDisplayName, setUserDisplayName] = useState('');

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (currentUser) {
        setUser(currentUser);
        setUserDisplayName(currentUser.displayName || currentUser.email || 'Usuario');
        const profile = await getUserProfile(currentUser.uid);
        if (currentUser.email?.toLowerCase() === ADMIN_EMAIL) {
            setUserRole('ADMINISTRADOR');
        } else {
            setUserRole(profile?.cargo || 'Unknown');
        }
      } else {
        setUser(null);
        setUserRole(null);
      }
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const navItems = useMemo(() => {
    if (userRole === null) return [];
    
    return navConfig.filter(item => {
        if (!item.roles) return true;
        return item.roles.includes(userRole);
    }).map(item => {
        if (item.subItems) {
            const filteredSubItems = item.subItems.filter(subItem => 
                !subItem.roles || (userRole && subItem.roles.includes(userRole))
            );
            return { ...item, subItems: filteredSubItems };
        }
        return item;
    }).filter(item => {
        return item.href || (item.subItems && item.subItems.length > 0);
    });
  }, [userRole]);


  useEffect(() => {
    if (user && userRole === 'ADMINISTRADOR') {
      const fetchCounts = async () => {
        setIsNotifLoading(true);
        try {
          const [pendingOrders, upcomingMaintenance, remisionesCount] = await Promise.all([
            getPendingOrdersCount(),
            getUpcomingMaintenanceCount(),
            getPendingRemisionesCount(),
          ]);
          setNotificationCounts({ 
            pendingOrders, 
            upcomingMaintenance, 
            pendingRemisiones: remisionesCount, 
          });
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
  }, [user, userRole]);

  const totalNotifications = Object.values(notificationCounts).reduce((sum, count) => sum + count, 0);
  
  const publicRoutes = useMemo(() => ['/login', '/signup', '/forgot-password'], []);

  const getIsActive = (href: string, exact = false) => {
    if (exact) {
        return pathname === href;
    }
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
    setOpenMenus(openMenus === label ? null : label);
  };

  useEffect(() => {
    if (!loading && !user && !publicRoutes.includes(pathname)) {
      router.push('/login');
    }
  }, [loading, user, pathname, router, publicRoutes]);
  
  if (loading || userRole === null) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-background">
        <Loader2 className="h-10 w-10 animate-spin text-primary" />
      </div>
    );
  }

  if (publicRoutes.includes(pathname)) {
    return <>{children}</>;
  }

  if (!user) {
    return null; // Should be redirected by useEffect
  }

  const handleLogout = async () => {
    await signOut(auth);
    toast({ title: "Sesión Cerrada", description: "Has cerrado sesión exitosamente." });
    router.push('/login');
  };
  
  return (
     <div className="relative flex min-h-svh w-full">
      <SidebarProvider>
        <Sidebar>
            <SidebarHeader>
              <div className="flex justify-between items-center p-3 text-sidebar-foreground border-b border-sidebar-border">
                <div className='flex items-center gap-3'>
                    <Link href="/perfil" className="bg-white rounded-full p-0.5 cursor-pointer hover:ring-2 hover:ring-primary transition-all">
                        <Avatar className="h-8 w-8">
                          <AvatarImage src={user.photoURL ?? undefined} />
                          <AvatarFallback>{getDisplayName(user).substring(0, 2)}</AvatarFallback>
                        </Avatar>
                    </Link>
                    <div>
                        <p className="font-bold text-sm leading-tight">{userDisplayName}</p>
                        <p className="text-xs opacity-80">{userRole}</p>
                    </div>
                </div>
              </div>
            </SidebarHeader>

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
        </Sidebar>
        <div className="w-full">
            <header className="sticky top-0 z-20 flex h-auto min-h-20 flex-wrap items-center justify-between border-b bg-white/95 backdrop-blur-sm px-6">
                <div className="flex items-center gap-6">
                    <SidebarTrigger className="md:hidden" />
                </div>
                
                <div className="hidden md:block">
                   
                </div>


                <div className="flex items-center gap-4 flex-wrap justify-end">
                    <div className="hidden md:flex items-center gap-5 text-xs font-semibold text-primary/80">
                        {userRole === 'ADMINISTRADOR' && (
                        <Link href="/cart" className="relative flex flex-col items-center gap-1 transition-transform hover:-translate-y-0.5">
                            <ShoppingCart className="h-5 w-5" />
                            <span>Carrito</span>
                            {cartCount > 0 && (
                                <Badge variant="destructive" className="absolute -top-2 -right-2 h-5 w-5 justify-center rounded-full p-0">{cartCount}</Badge>
                            )}
                        </Link>
                        )}
                        {userRole === 'ADMINISTRADOR' && (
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
                    </div>
                    <div className="md:hidden flex items-center gap-2">
                        {userRole === 'ADMINISTRADOR' && (
                            <Link href="/cart" className="relative">
                                <Button variant="ghost" size="icon">
                                    <ShoppingCart className="h-5 w-5 text-gray-600" />
                                </Button>
                                {cartCount > 0 && (
                                    <Badge variant="destructive" className="absolute -top-1 -right-1 h-4 w-4 justify-center rounded-full p-0 text-xs">{cartCount}</Badge>
                                )}
                            </Link>
                        )}
                        {userRole === 'ADMINISTRADOR' && (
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
            <main className="flex-1 p-4 sm:p-6 md:p-8 bg-gray-50">
                {children}
            </main>
        </div>
      </SidebarProvider>
    </div>
  );
};

export default AppShell;

    