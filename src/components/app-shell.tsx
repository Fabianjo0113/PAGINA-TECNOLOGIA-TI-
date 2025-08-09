'use client';

import React, { useEffect, useState, useMemo } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { useToast } from "@/hooks/use-toast";
import { SidebarProvider, Sidebar, SidebarHeader, SidebarContent, SidebarFooter, SidebarMenu, SidebarMenuItem, SidebarMenuButton, SidebarTrigger, SidebarMenuSub, SidebarMenuSubItem, SidebarMenuSubButton } from '@/components/ui/sidebar';
import { LogOut, FilePlus, LayoutDashboard, Loader2, PackageOpen, List, Home, ChevronDown, FileText, Package, Truck, Settings, Bell, ShoppingCart, Store, Wrench, ClipboardList, Archive, Landmark, Plane, Briefcase, FileSignature, Presentation, Users, Search, User as UserIcon, Bot, KeyRound, ChevronsLeft, Wand2, BookOpenText, Globe, Palette, Cloud, Mail, Trash2, Calendar, Workflow } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator } from '@/components/ui/dropdown-menu';
import { useCart } from '@/context/cart-context';
import { Badge } from '@/components/ui/badge';
import { getPendingOrdersCount, getUpcomingMaintenanceCount, getTotalRemisionesCount, getTotalEntregaRetiroCount } from '@/app/actions';
import { Input } from '@/components/ui/input';
import { ProfileDialog } from '@/components/profile-dialog';


const ADMIN_EMAIL = 'soporteti.mutualser@gmail.com';
const FINANCIERA_EMAIL = 'kaluna@mutualser.org';

const navConfig = [
  {
    href: '/',
    label: 'Inicio',
    icon: Home,
    adminOnly: false,
  },
  {
    label: 'Mantenimiento',
    icon: Wrench,
    adminOnly: false,
    subItems: [
        { href: '/inventario/general', label: 'Inventario', icon: Archive, adminOnly: false },
        { href: '/crear-acta', label: 'Acta de Mantenimiento', icon: FilePlus, adminOnly: false },
        { href: '/actas', label: 'Actas y Programación', icon: List, adminOnly: true },
        { href: '/mantenimiento/cronograma', label: 'Cronograma', icon: Calendar, adminOnly: true },
        { href: '/mantenimiento/listado', label: 'Listado de Mantenimientos', icon: List, adminOnly: true },
    ]
  },
  {
    label: 'Gestión de Actas',
    icon: FileText,
    adminOnly: true,
    subItems: [
      { href: '/entrega-retiro-equipos', label: 'Acta Entrega/Retiro', icon: PackageOpen, adminOnly: true },
      { href: '/actas-entrega-retiro', label: 'Historial Entrega/Retiro', icon: List, adminOnly: true },
      { href: '/gestion-actas/informe-tecnico', label: 'Informe Técnico', icon: FileSignature, adminOnly: true },
      { href: '/gestion-actas/informe-tecnico/historial', label: 'Historial de Informes', icon: List, adminOnly: true },
    ]
  },
  {
    label: 'Curso de Inducción',
    icon: BookOpenText,
    adminOnly: false,
    subItems: [
        { href: '/curso-induccion/sistemas', label: 'Inducción de Sistemas', icon: FileSignature, adminOnly: false },
        { href: '/curso-induccion/dominio', label: 'Ingreso al Dominio', icon: Globe, adminOnly: false },
        { href: '/curso-induccion/contrasena', label: 'Cambio de Contraseña', icon: KeyRound, adminOnly: false },
        { href: '/curso-induccion/jira', label: 'Centro de Servicio (Jira)', icon: Wrench, adminOnly: false },
        { href: '/curso-induccion/marca', label: 'Personalización de Marca', icon: Palette, adminOnly: false },
        { href: '/curso-induccion/onedrive/conceptos', label: 'OneDrive', icon: Cloud, adminOnly: false },
        { href: '/curso-induccion/outlook/agregar-cuenta', label: 'Outlook', icon: Mail, adminOnly: false },
    ]
  },
  {
    label: 'Tutoriales',
    icon: BookOpenText,
    adminOnly: true,
    subItems: [
        { href: '/tutoriales/jira', label: 'Crear Caso en Jira', icon: Wrench, adminOnly: true },
        { href: '/tutoriales/eliminar-fondo-oscuro', label: 'Eliminar Fondo Oscuro', icon: Trash2, adminOnly: true },
    ]
  },
  {
    label: 'Presentación del Proyecto',
    icon: Presentation,
    adminOnly: true,
    subItems: [
        { href: '/presentacion', label: 'General', icon: LayoutDashboard, adminOnly: true },
        { href: '/presentacion/auxiliares', label: 'Auxiliares', icon: Users, adminOnly: true },
        { href: '/presentacion/flujo', label: 'Flujo General', icon: Workflow, adminOnly: true },
    ]
  },
  {
    label: 'Utilidades',
    icon: Wrench,
    adminOnly: true, // Only for admin
    subItems: [
        { href: '/dashboard', label: 'Reportes y Estadísticas', icon: LayoutDashboard, adminOnly: true },
        { href: '/admin/reportes/encuestas-satisfaccion', label: 'Informe de Satisfacción', icon: FileText, adminOnly: true },
        { href: '/utilidades/nomenclatura', label: 'Nomenclatura de Equipos', icon: FileSignature, adminOnly: true },
        { href: '/utilidades/generador-nomenclatura', label: 'Generador de Nomenclatura', icon: Wand2, adminOnly: true },
        { href: '/utilidades/telepresencia', label: 'Agenda Telepresencia', icon: Calendar, adminOnly: true },
        { href: '/knowledge-base', label: 'Base de Conocimiento', icon: Bot, adminOnly: true },
    ]
  },
  {
    label: 'Remisiones',
    icon: Truck,
    adminOnly: true,
    subItems: [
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
    const filterNav = (config: typeof navConfig, userRole: 'admin' | 'financiera' | 'basic') => {
      let allowedSections: string[] = [];
      if (userRole === 'admin') {
          return config; // Admin sees all
      }
      if (userRole === 'financiera') {
          allowedSections = ['Financiera'];
      }
      if (userRole === 'basic') {
          allowedSections = ['Gestión de Actas', 'Inventario y Remisiones', 'Financiera', 'Inicio', 'Curso de Inducción'];
      }

      return config
        .filter(section => {
          if (userRole === 'admin') return true;
          if (userRole === 'financiera') return section.label === 'Financiera';
          if (userRole === 'basic') {
            return ['Gestión de Actas', 'Inventario y Remisiones', 'Financiera', 'Inicio', 'Curso de Inducción'].includes(section.label) || section.href === '/';
          }
          return !section.adminOnly;
        })
        .map(section => ({
          ...section,
          subItems: section.subItems?.filter(subItem => {
            if (userRole === 'admin') return true;
            if (userRole === 'financiera') return true; // all financiera items are basic
            if (userRole === 'basic') {
              // Basic user sees all items except admin-only ones
              return !subItem.adminOnly;
            }
            return false;
          })
        }))
        .filter(section => (section.subItems && section.subItems.length > 0) || section.href);
    };

    if (isAdmin) {
        return filterNav(navConfig, 'admin');
    }
    if (isFinanciera) {
        return filterNav(navConfig, 'financiera');
    }
    // Basic User
    return filterNav(navConfig, 'basic');
  }, [isAdmin, isFinanciera, isBasicUser]);

  const getIsActive = (href: string) => {
    if (href === '/') return pathname === href;
    if (href.endsWith('/general')) return pathname.startsWith('/inventario');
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
    if (loading) return;

    if (!user && !publicRoutes.includes(pathname)) {
        router.push('/login');
    } else if (user && (pathname === '/login' || pathname === '/signup')) {
        router.push('/');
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
            <div className="bg-white rounded-full p-1.5">
                <UserIcon className="h-6 w-6 text-[hsl(var(--sidebar-background))]" />
            </div>
            <div>
                <p className="font-bold text-sm leading-tight">Soporte TI</p>
                <p className="text-xs opacity-80">{user.email}</p>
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
            <Link href="/dashboard" className="flex flex-col items-center gap-1 hover:text-white">
                <LayoutDashboard className="h-5 w-5" />
                <span className="text-xs font-medium">Reportes</span>
            </Link>
            <div className="flex flex-col items-center gap-1 text-sidebar-foreground/50 cursor-not-allowed">
                <KeyRound className="h-5 w-5" />
                <span className="text-xs font-medium">Permisos</span>
            </div>
        </div>

        <div className="p-3">
          <Input placeholder="Buscar" className="bg-white/90 text-black placeholder:text-gray-500 h-9" />
        </div>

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
                            <span>{item.label}</span>
                        </div>
                        <ChevronDown className={cn("h-4 w-4 shrink-0 transition-transform duration-200", openMenus === item.label && "rotate-180")} />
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
                          <span>{item.label}</span>
                        </div>
                      </Link>
                    </SidebarMenuButton>
                  )}
                </SidebarMenuItem>
              )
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
        <header className="sticky top-0 z-20 flex h-20 items-center justify-between border-b bg-gray-50 px-6 shadow-sm">
            {/* Left Group */}
            <div className="flex items-center gap-6">
                <SidebarTrigger className="md:hidden" />
                <div className="flex items-center gap-4 bg-white p-2 rounded-lg shadow-sm">
                     <Image src="https://i.ibb.co/VWKHwtkh/logo-mutualser.png" alt="Mutualser Logo" width={140} height={40} className="object-contain h-10" />
                    <Image src="https://i.ibb.co/4wfyS71N/Recurso-6.png" alt="Gerencia de T.I. Logo" width={140} height={40} className="object-contain h-10" />
                </div>
            </div>
            
            {/* Center Group - Welcome Message */}
            <div className="hidden md:block">
                <p className="font-semibold uppercase text-primary">
                    Hola, {getDisplayName(user)}
                </p>
            </div>


            {/* Right Group */}
            <div className="flex items-center gap-4">
                 {/* Desktop Menu */}
                <div className="hidden md:flex items-center gap-5 text-xs font-semibold text-primary">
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
                        <ProfileDialog>
                            <DropdownMenuItem onSelect={(e) => e.preventDefault()} className="cursor-pointer">
                                <UserIcon className="mr-2 h-4 w-4" />
                                <span>Mi perfil</span>
                            </DropdownMenuItem>
                        </ProfileDialog>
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
