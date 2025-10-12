
"use client";

import React, { useEffect, useState, useMemo } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { useToast } from "@/hooks/use-toast";
import { SidebarProvider, Sidebar, SidebarHeader, SidebarContent, SidebarFooter, SidebarMenu, SidebarMenuItem, SidebarMenuSub, SidebarMenuSubItem, SidebarMenuSubButton, SidebarTrigger, SidebarInset, SidebarMenuButton } from '@/components/ui/sidebar';
import { LogOut, FilePlus, LayoutDashboard, Loader2, PackageOpen, List, Home, ChevronDown, FileText, Package, Truck, KeyRound, User as UserIcon, ChevronsLeft, Users, Settings, Bell, Layers, ChevronRight, ShoppingCart, Store, Wrench, ClipboardCheck, Archive, Landmark, Plane, Briefcase, Wand2, Video, Presentation, Calendar, PackageCheck, Bot, BookOpen, BarChart, FileDiff, MessageSquare, ListPlus, Phone, ArrowRight, ArrowLeft, FileStack, FileBarChart, Sun, Moon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator } from '@/components/ui/dropdown-menu';
import { useCart } from '@/context/cart-context';
import { Badge } from '@/components/ui/badge';
import { getPendingOrdersCount, getUpcomingMaintenanceCount, getPendingRemisionesCount, getTotalEntregaRetiroCount, getUserProfile } from '@/lib/actions';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Input } from './ui/input';
import { Search } from 'lucide-react';
import { navConfig } from '@/lib/nav-config';
import { useTheme } from 'next-themes';


const ADMIN_EMAIL = 'soporteti.mutualser@gmail.com';
const COORDINADOR_SOPORTE_ROLE = 'COORDINADOR DE SOPORTE';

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

const ThemeToggleButton = () => {
    const { theme, setTheme } = useTheme();

    return (
        <Button
            variant="ghost"
            size="icon"
            onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}
            className="flex flex-col items-center gap-1 h-auto py-0 px-2 text-sidebar-foreground/80 hover:text-white hover:bg-transparent transition-transform hover:-translate-y-0.5"
        >
            <div className="h-5 w-5 flex items-center justify-center">
                 <Sun className="h-5 w-5 rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
                 <Moon className="absolute h-5 w-5 rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
            </div>
            <span>Tema</span>
            <span className="sr-only">Toggle theme</span>
        </Button>
    )
}

const MobileThemeToggleButton = () => {
     const { theme, setTheme } = useTheme();
     return (
        <Button
            variant="ghost"
            size="icon"
            onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}
        >
            <Sun className="h-5 w-5 rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
            <Moon className="absolute h-5 w-5 rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
            <span className="sr-only">Toggle theme</span>
        </Button>
     )
}


const AppShell = ({ children }: { children: React.ReactNode }) => {
  const pathname = usePathname();
  const router = useRouter();
  const { toast } = useToast();
  const [user, setUser] = useState<User | null>(null);
  const [userRole, setUserRole] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  
  const [openMenus, setOpenMenus] = useState<string[]>([]);
  
  const { cartCount } = useCart();
  
  const [notificationCounts, setNotificationCounts] = useState({
    pendingOrders: 0,
    upcomingMaintenance: 0,
    pendingRemisiones: 0,
  });
  const [isNotifLoading, setIsNotifLoading] = useState(true);
  const [userDisplayName, setUserDisplayName] = useState('');
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (currentUser) {
        setUser(currentUser);
        setUserDisplayName(currentUser.displayName || currentUser.email || 'Usuario');
        const profile = await getUserProfile(currentUser.uid);
        setUserRole(profile?.cargo || 'Unknown');
      } else {
        setUser(null);
        setUserRole(null);
      }
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const getFilteredSubItems = (subItems: any[]) => {
      if (!searchTerm) return subItems;
      const lowercasedFilter = searchTerm.toLowerCase();
      return subItems.filter(sub => sub.label.toLowerCase().includes(lowercasedFilter));
  };


  useEffect(() => {
    if (user) {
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
  }, [user]);

  const totalNotifications = Object.values(notificationCounts).reduce((sum, count) => sum + count, 0);
  
  const publicRoutes = useMemo(() => ['/login', '/signup', '/forgot-password'], []);

  const getIsActive = (href: string, exact = false) => {
    if (exact) {
        return pathname === href;
    }
    if (href === '/') return pathname === href;
    return pathname.startsWith(href);
  };
  
  const toggleMenu = (label: string) => {
    setOpenMenus(prev => 
      prev.includes(label) 
        ? prev.filter(m => m !== label) 
        : [...prev, label]
    );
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
               <div className="p-3 relative">
                <Search className="absolute left-6 top-1/2 -translate-y-1/2 h-4 w-4 text-sidebar-foreground/50"/>
                <Input 
                  placeholder="Buscar en el menú..."
                  className="bg-sidebar-accent border-sidebar-border h-9 pl-8 text-sm placeholder:text-sidebar-foreground/50"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
            </SidebarHeader>

            <SidebarContent>
            <SidebarMenu>
              {navConfig.map((item, index) => {
                const filteredSubItems = item.subItems ? getFilteredSubItems(item.subItems) : [];
                
                const hasVisibleSubItems = item.subItems && filteredSubItems.length > 0;
                const shouldShowParent = !searchTerm || (item.label.toLowerCase().includes(searchTerm.toLowerCase())) || hasVisibleSubItems;

                if (!shouldShowParent) return null;

                if (item.subItems) {
                    return (
                        <SidebarMenuSub key={index} open={openMenus.includes(item.label) || !!searchTerm}>
                          <SidebarMenuSubButton onClick={() => toggleMenu(item.label)} className={cn("w-full", item.subItems?.some(sub => getIsActive(sub.href)) && "bg-sidebar-accent")}>
                                {item.icon && <item.icon />}
                                <span>{item.label}</span>
                                <ChevronDown className={cn("ml-auto h-4 w-4 shrink-0 transition-transform duration-200", openMenus.includes(item.label) && "rotate-180")} />
                            </SidebarMenuSubButton>
                            <SidebarMenuSubItem>
                                {filteredSubItems.map((sub, subIndex) => (
                                    <Link href={sub.href} key={subIndex}>
                                        <SidebarMenuSubButton isActive={pathname === sub.href}>
                                        {sub.icon && <sub.icon />}
                                        <span>{sub.label}</span>
                                        </SidebarMenuSubButton>
                                    </Link>
                                ))}
                            </SidebarMenuSubItem>
                        </SidebarMenuSub>
                    );
                }
                
                if (item.href) {
                  return (
                    <SidebarMenuItem key={index}>
                       <Link href={item.href} passHref>
                          <SidebarMenuButton isActive={pathname === item.href}>
                              {item.icon && <item.icon />}
                              <span>{item.label}</span>
                          </SidebarMenuButton>
                      </Link>
                    </SidebarMenuItem>
                  );
                }
                
                return null;
              })}
            </SidebarMenu>
            </SidebarContent>
             <SidebarFooter className="p-4 border-t border-sidebar-border">
                <Image src="https://i.ibb.co/VWKHwtkh/logo-mutualser.png" alt="Mutualser Logo" width={150} height={40} className="object-contain mx-auto" />
            </SidebarFooter>
        </Sidebar>
        <div className="flex flex-1 flex-col min-w-0">
            <header className="sticky top-0 z-20 flex h-auto min-h-20 flex-wrap items-center justify-between border-b bg-sidebar-accent px-6 text-sidebar-foreground">
                <div className="flex items-center gap-4">
                    <SidebarTrigger className="md:hidden" />
                    <div className="hidden md:block">
                        <Link href="/">
                          <Image src="https://i.ibb.co/WpzHbwty/LOGO-CON-FONDO.png" alt="Logo Mutualser" width={150} height={50} className="object-contain" />
                        </Link>
                    </div>
                </div>

                <div className="flex items-center gap-4 flex-wrap justify-end">
                    <div className="hidden md:flex items-center gap-5 text-xs font-semibold text-sidebar-foreground/80">
                        
                        <Link href="/cart" className="relative flex flex-col items-center gap-1 transition-transform hover:-translate-y-0.5 hover:text-white">
                            <ShoppingCart className="h-5 w-5" />
                            <span>Carrito</span>
                            {cartCount > 0 && (
                                <Badge variant="destructive" className="absolute -top-2 -right-2 h-5 w-5 justify-center rounded-full p-0">{cartCount}</Badge>
                            )}
                        </Link>
                        
                        <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <button className="relative flex flex-col items-center gap-1 transition-transform hover:-translate-y-0.5 outline-none hover:text-white">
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

                         <ThemeToggleButton />

                        <Button onClick={handleLogout} variant="ghost" className="flex flex-col items-center gap-1 h-auto py-0 px-2 text-sidebar-foreground/80 hover:text-white hover:bg-transparent transition-transform hover:-translate-y-0.5">
                            <LogOut className="h-5 w-5" />
                            <span>Salir</span>
                        </Button>
                        
                    </div>
                    <div className="md:hidden flex items-center gap-2">
                        
                        <Link href="/cart" className="relative">
                            <Button variant="ghost" size="icon">
                                <ShoppingCart className="h-5 w-5" />
                            </Button>
                            {cartCount > 0 && (
                                <Badge variant="destructive" className="absolute -top-1 -right-1 h-4 w-4 justify-center rounded-full p-0 text-xs">{cartCount}</Badge>
                            )}
                        </Link>
                        
                        <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="relative">
                                <Bell className="h-5 w-5" />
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

                        <MobileThemeToggleButton />
                        
                        <Button onClick={handleLogout} variant="ghost" size="icon">
                            <LogOut className="h-5 w-5" />
                        </Button>
                    </div>
                </div>
            </header>
            <main className="flex-1 p-4 sm:p-6 md:p-8 bg-background overflow-y-auto">
                {children}
            </main>
        </div>
      </SidebarProvider>
    </div>
  );
};

export default AppShell;
