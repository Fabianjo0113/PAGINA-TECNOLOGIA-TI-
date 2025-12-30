
"use client";

import React, { useEffect, useState, useMemo, useCallback, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import Script from 'next/script';
import { useToast } from "@/hooks/use-toast";
import Image from 'next/image';
import { 
    LogOut, Loader2, Package, Truck, User as UserIcon, Users, Settings, Bell, Wrench, BookOpen, BarChart, ChevronDown, MessageSquare, ShoppingBag, ShoppingCart, KeyRound, FileBarChart, LandPlot, Building, DollarSign, ClipboardCheck, Recycle, Shield, ArrowLeftRight, PackagePlus, PackageMinus, Handshake, Check, Search, Plane } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuGroup } from '@/components/ui/dropdown-menu';
import { Badge } from '@/components/ui/badge';
import { getPendingOrdersCount, getUpcomingMaintenanceCount, getPendingRemisionesCount, getPendingViaticosCount } from '@/lib/actions/notifications';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Input } from './ui/input';
import { navConfig } from '@/lib/nav-config';
import { cn } from '@/lib/utils';
import { Sheet, SheetContent, SheetTrigger } from './ui/sheet';
import { ProfileDialog } from '@/components/profile-dialog';
import { ScrollArea } from './ui/scroll-area';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from './ui/tooltip';
import { useAuth } from '@/hooks/use-auth';
import { ThemeToggle } from './theme-toggle';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { PendingApprovalPage } from './pending-approval-page';
import { FloatingChat } from './floating-chat';
import { FloatingChatButton } from './floating-chat-button';
import { useTheme } from 'next-themes';

const getInitials = (name?: string | null): string => {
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

const checkActive = (item: any, path: string): boolean => {
    if (item.href && path.startsWith(item.href) && (item.href !== '/' || path === '/')) {
        return true;
    }
    if (item.subItems && Array.isArray(item.subItems)) {
        return item.subItems.some((sub: any) => checkActive(sub, path));
    }
    return false;
};

const NavItem = ({ item, level = 0, openMenuKey, setOpenMenuKey }: { item: any; level: number; openMenuKey: string | null; setOpenMenuKey: (key: string | null) => void; }) => {
    const pathname = usePathname();
    const currentKey = `${level}-${item.label}`;
    const isActive = useMemo(() => checkActive(item, pathname), [item, pathname]);
    const hasSubItems = item.subItems && item.subItems.length > 0;
    const isExpanded = openMenuKey === currentKey;

    const handleMouseEnter = () => {
        if (hasSubItems) {
            setOpenMenuKey(currentKey);
        }
    };
    
    const handleMouseLeave = () => {
       if (hasSubItems) {
         setOpenMenuKey(null);
       }
    };

    if (hasSubItems) {
        return (
            <div className="grupo-menu" onMouseEnter={handleMouseEnter} onMouseLeave={handleMouseLeave}>
                <div
                    className={cn('item item-padre', isActive && 'activo', isExpanded && 'rotado')}
                >
                    <span className="truncate flex-grow">{item.label}</span>
                    {item.icon && <item.icon className="icon h-5 w-5 shrink-0" />}
                </div>
                <div className={cn('submenu', isExpanded && 'abierto')}>
                    <div className="flex flex-wrap gap-1 p-2">
                        {item.subItems.map((subItem: any, index: number) => (
                           <NavItem key={`${currentKey}-${index}`} item={subItem} level={level + 1} openMenuKey={openMenuKey} setOpenMenuKey={setOpenMenuKey} />
                        ))}
                    </div>
                </div>
            </div>
        );
    }

    return (
        <Link key={currentKey} href={item.href || '#'} className={cn('item item-hijo', isActive && 'activo')}>
             <span className="truncate">{item.label}</span>
             {item.icon && <item.icon className="icon h-5 w-5 shrink-0" />}
        </Link>
    );
};

export function AppShell({ children }: { children: ReactNode }) {
    const { user, userProfile, loading, userPermissions, logout } = useAuth();
    const { theme } = useTheme();
    const pathname = usePathname();
    const router = useRouter();
  
    const [notificationCounts, setNotificationCounts] = useState({ pendingOrders: 0, upcomingMaintenance: 0, pendingRemisiones: 0, pendingViaticos: 0 });
    const [isNotifLoading, setIsNotifLoading] = useState(true);
    const [isProfileOpen, setIsProfileOpen] = useState(false);
    const [openMobile, setOpenMobile] = useState(false);
    const [isChatOpen, setIsChatOpen] = useState(false);
    const [openMenuKey, setOpenMenuKey] = useState<string | null>(null);
    
    const publicRoutes = ['/login', '/signup', '/forgot-password'];
    const isPublicRoute = publicRoutes.includes(pathname);
    
    useEffect(() => {
        if (!loading && !user && !isPublicRoute) {
            router.replace('/login');
        }
    }, [user, loading, router, pathname, isPublicRoute]);
  
    const hasPermission = useCallback((permissionId: string) => {
      if (!permissionId) return true;
      if(userProfile?.role === 'admin') return true;
      return userPermissions.has(permissionId);
    }, [userPermissions, userProfile]);
  
    const filterNavItems = useCallback((items: any[]): any[] => {
      return items.reduce((acc: any[], item: any) => {
        const hasDirectPermission = !item.permissions || hasPermission(item.permissions);
  
        if (item.subItems) {
          const accessibleSubItems = filterNavItems(item.subItems);
          if (accessibleSubItems.length > 0) {
            acc.push({ ...item, subItems: accessibleSubItems });
          } else if (hasDirectPermission && item.href) {
              acc.push({ ...item, subItems: [] });
          }
        } else if (hasDirectPermission) {
          acc.push(item);
        }
        return acc;
      }, []);
    }, [hasPermission]);
    
    const itemsToRender = useMemo(() => {
        if (!userProfile || (userPermissions.size === 0 && userProfile.role !== 'admin')) return [];
        return filterNavItems(navConfig);
    }, [userProfile, userPermissions, filterNavItems]);

    useEffect(() => {
        const fetchNotifications = async () => {
          setIsNotifLoading(true);
          const [orders, maintenance, remisiones, viaticos] = await Promise.all([
            getPendingOrdersCount(),
            getUpcomingMaintenanceCount(),
            getPendingRemisionesCount(),
            getPendingViaticosCount(),
          ]);
          setNotificationCounts({ pendingOrders: orders, upcomingMaintenance: maintenance, pendingRemisiones: remisiones, pendingViaticos: viaticos });
          if (typeof window !== 'undefined' && (window as any).actualizarNotificaciones) {
            (window as any).actualizarNotificaciones(viaticos);
          }
          setIsNotifLoading(false);
        };
        if(user) {
            fetchNotifications();
            const interval = setInterval(fetchNotifications, 60000); // Refresh every minute
            return () => clearInterval(interval);
        }
      }, [user]);

    const renderNavItems = (items: any[], level = 0) => {
        return items.map((item, index) => (
            <NavItem 
                key={`${level}-${item.label}-${index}`} 
                item={item} 
                level={level} 
                openMenuKey={openMenuKey}
                setOpenMenuKey={setOpenMenuKey}
            />
        ));
    };
    
    if (loading) {
        return (
            <div className="flex h-screen items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin" />
            </div>
        );
    }
  
    if (isPublicRoute) {
        return <main className="h-screen">{children}</main>;
    }
    
    if (!user) {
        return <div className="flex h-screen items-center justify-center"><Loader2 className="h-8 w-8 animate-spin" /></div>;
    }

    if (userProfile?.role === 'usuario') {
        return <PendingApprovalPage />;
    }
    
    const sidebarContent = (
      <TooltipProvider>
        <div className="logo-area">
          <Link href="/dashboard">
            <Image src="https://i.ibb.co/VWKHwtkh/logo-mutualser.png" alt="Mutual SER Logo" width={140} height={40} className="mx-auto" />
          </Link>
        </div>
        <Script id="menu-toggle-script">
          {`
            function actualizarNotificaciones(cantidad) {
                const badge = document.getElementById('notificacion-aprobaciones');
                if (!badge) return;
                
                if (cantidad > 0) {
                    badge.style.display = 'flex';
                    badge.innerText = cantidad > 9 ? '+9' : cantidad;
                } else {
                    badge.style.display = 'none';
                }
            }
          `}
        </Script>
        <ScrollArea className="h-[calc(100vh-80px)]">
          <nav className="menu-items">
            <div className="grupo-menu" onMouseEnter={() => setOpenMenuKey('0-Aprobaciones')} onMouseLeave={() => setOpenMenuKey(null)}>
                <div className={cn("item item-padre", pathname.startsWith('/financiera/viaticos') && 'activo', openMenuKey === '0-Aprobaciones' && 'rotado')}>
                    <span className="truncate flex-grow">Aprobaciones</span>
                    <span id="notificacion-aprobaciones" className="badge-notificacion">{notificationCounts.pendingViaticos}</span>
                </div>
                <div className={cn("submenu", openMenuKey === '0-Aprobaciones' && "abierto")}>
                    <div className="flex flex-wrap gap-1 p-2">
                        <Link href="/financiera/viaticos/gestion" className="item-hijo" style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
                            Pendientes
                            <span className="badge-mini">{notificationCounts.pendingViaticos}</span>
                        </Link>
                        <Link href="/financiera/viaticos/historial" className="item-hijo">Histórico</Link>
                    </div>
                </div>
            </div>
            {renderNavItems(itemsToRender)}
          </nav>
        </ScrollArea>
      </TooltipProvider>
    );

    return (
        <div className="layout-maestro">
            <aside className="sidebar-menu hidden lg:flex">
                {sidebarContent}
            </aside>
            <main className="area-trabajo">
                <header className="top-bar">
                    <Sheet open={openMobile} onOpenChange={setOpenMobile}>
                        <SheetTrigger asChild>
                            <Button size="icon" variant="outline" className="lg:hidden">
                                <MenuIcon className="h-6 w-6" />
                            </Button>
                        </SheetTrigger>
                        <SheetContent side="left" className="p-0 w-64 flex flex-col bg-white text-gray-800 border-r-0">
                           {sidebarContent}
                        </SheetContent>
                    </Sheet>
                     <div className="flex items-center gap-2">
                        <ThemeToggle />
                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="icon" className="relative h-10 w-10 text-gray-500 hover:text-gray-900 hover:bg-gray-100">
                                    <Bell className="h-5 w-5" />
                                    {!isNotifLoading && Object.values(notificationCounts).reduce((a, b) => a + b, 0) > 0 &&
                                    <Badge variant="destructive" className="absolute top-1.5 right-1.5 h-5 w-5 justify-center p-0 text-[10px]">
                                        {Object.values(notificationCounts).reduce((a, b) => a + b, 0)}
                                    </Badge>
                                    }
                                </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-80">
                                <DropdownMenuLabel>Notificaciones</DropdownMenuLabel>
                                <DropdownMenuSeparator />
                                <NotificationItem href="/admin/elab/orders" icon={ShoppingCart} text="Pedidos Pendientes" count={notificationCounts.pendingOrders} />
                                <NotificationItem href="/inventario" icon={Wrench} text="Mantenimientos Próximos" count={notificationCounts.upcomingMaintenance} />
                                <NotificationItem href="/remisiones/gestion" icon={Truck} text="Remisiones Pendientes" count={notificationCounts.pendingRemisiones} />
                                <NotificationItem href="/financiera/viaticos/gestion" icon={Plane} text="Viáticos por Aprobar" count={notificationCounts.pendingViaticos} />
                            </DropdownMenuContent>
                        </DropdownMenu>
                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                 <Button variant="ghost" className="flex items-center gap-2 hover:bg-gray-100 p-1 rounded-full">
                                    <Avatar className="h-8 w-8">
                                        <AvatarImage src={userProfile?.photoURL || user?.photoURL || undefined} alt={user?.displayName || 'Avatar'} />
                                        <AvatarFallback>{getInitials(user?.displayName)}</AvatarFallback>
                                    </Avatar>
                                     <ChevronDown className="h-4 w-4 text-gray-500" />
                                </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                                <DropdownMenuLabel>{userProfile?.displayName}</DropdownMenuLabel>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem onSelect={() => setIsProfileOpen(true)}>Mi Perfil</DropdownMenuItem>
                                <DropdownMenuItem onClick={() => logout()}>Cerrar Sesión</DropdownMenuItem>
                            </DropdownMenuContent>
                        </DropdownMenu>
                    </div>
                </header>
                <div id="workspace" className="contenido-pagina">
                    {children}
                </div>
            </main>
             <Dialog open={isProfileOpen} onOpenChange={setIsProfileOpen}>
                <DialogContent className="max-w-4xl">
                    {userProfile && <ProfileDialog user={userProfile} onClose={() => setIsProfileOpen(false)} />}
                </DialogContent>
            </Dialog>
            <FloatingChat isOpen={isChatOpen} onClose={() => setIsChatOpen(false)} />
            <FloatingChatButton onClick={() => setIsChatOpen(prev => !prev)} />
        </div>
    );
}

function MenuIcon(props: React.SVGProps<SVGSVGElement>) {
    return (
        <svg
        {...props}
        xmlns="http://www.w3.org/2000/svg"
        width="24"
        height="24"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        >
        <line x1="4" x2="20" y1="12" y2="12" />
        <line x1="4" x2="20" y1="6" y2="6" />
        <line x1="4" x2="20" y1="18" y2="18" />
        </svg>
    )
}
