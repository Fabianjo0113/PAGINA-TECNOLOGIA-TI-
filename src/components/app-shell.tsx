
"use client";

import React, { useEffect, useState, useMemo, useCallback, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useToast } from "@/hooks/use-toast";
import { 
    LogOut, Loader2, Package, Truck, User as UserIcon, Users, Settings, Bell, Wrench, BookOpen, BarChart, ChevronDown, MessageSquare, ShoppingBag, ShoppingCart, KeyRound, FileBarChart, LandPlot, Building, DollarSign, ClipboardCheck, Recycle, Shield, ArrowLeftRight, PackagePlus, PackageMinus, Handshake, Check, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuGroup } from '@/components/ui/dropdown-menu';
import { Badge } from '@/components/ui/badge';
import { getPendingOrdersCount, getUpcomingMaintenanceCount, getPendingRemisionesCount } from '@/lib/actions';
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
    if (item.href && item.href !== '/' && path.startsWith(item.href)) {
        return true;
    }
    if (item.href === '/' && path === '/') {
        return true;
    }
    if (item.subItems && Array.isArray(item.subItems)) {
        return item.subItems.some((sub: any) => checkActive(sub, path));
    }
    return false;
};

export function AppShell({ children }: { children: ReactNode }) {
    const { user, userProfile, loading, userPermissions, logout } = useAuth();
    const { theme } = useTheme();
    const pathname = usePathname();
    const router = useRouter();
  
    const [notificationCounts, setNotificationCounts] = useState({ pendingOrders: 0, upcomingMaintenance: 0, pendingRemisiones: 0 });
    const [isNotifLoading, setIsNotifLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [isProfileOpen, setIsProfileOpen] = useState(false);
    const [openMobile, setOpenMobile] = useState(false);
    const [isChatOpen, setIsChatOpen] = useState(false);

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
          const [orders, maintenance, remisiones] = await Promise.all([
            getPendingOrdersCount(),
            getUpcomingMaintenanceCount(),
            getPendingRemisionesCount(),
          ]);
          setNotificationCounts({ pendingOrders: orders, upcomingMaintenance: maintenance, pendingRemisiones: remisiones });
          setIsNotifLoading(false);
        };
        if(user) {
            fetchNotifications();
            const interval = setInterval(fetchNotifications, 60000); // Refresh every minute
            return () => clearInterval(interval);
        }
      }, [user]);

    const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const query = e.target.value;
        setSearchTerm(query);
    };

    const handleLinkClick = (href: string) => {
        setOpenMobile(false);
        router.push(href);
    };

    const NavLink = ({ item, isMobile }: { item: any, isMobile?: boolean }) => {
      const hasSubItems = item.subItems && item.subItems.length > 0;
      const isActive = useMemo(() => checkActive(item, pathname), [item, pathname]);
  
      if (hasSubItems) {
        return (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant={isActive ? "secondary" : "ghost"} className={cn("w-full justify-start gap-2", isMobile && 'text-base h-12')}>
                {item.icon && <item.icon className="h-5 w-5" />}
                <span className="truncate">{item.label}</span>
                <ChevronDown className="ml-auto h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-56" align="start">
              {item.subItems.map((subItem: any, index: number) => (
                <DropdownMenuItem key={index} asChild>
                  <Link href={subItem.href || '#'} onClick={() => handleLinkClick(subItem.href || '#')} className="flex items-center gap-2 cursor-pointer">
                    {subItem.icon && <subItem.icon className="h-4 w-4" />}
                    <span>{subItem.label}</span>
                  </Link>
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        );
      }
  
      return (
        <Button asChild variant={isActive ? "secondary" : "ghost"} className={cn("w-full justify-start gap-2", isMobile && 'text-base h-12')}>
          <Link href={item.href || '#'} onClick={() => handleLinkClick(item.href || '#')}>
            {item.icon && <item.icon className="h-5 w-5" />}
            <span className="truncate">{item.label}</span>
          </Link>
        </Button>
      );
    };
    
    const sidebarContent = (
      <div className="flex flex-col h-full">
           <div className="p-4 border-b">
                <div className="flex items-center gap-3">
                     <Avatar className="h-10 w-10 cursor-pointer" onClick={() => { setIsProfileOpen(true); setOpenMobile(false); }}>
                        <AvatarImage src={userProfile?.photoURL || user?.photoURL || undefined} />
                        <AvatarFallback>{getInitials(user?.displayName)}</AvatarFallback>
                    </Avatar>
                    <div className="flex-1 overflow-hidden">
                        <p className="text-sm font-semibold truncate">{userProfile?.displayName}</p>
                        <p className="text-xs text-muted-foreground capitalize truncate">{userProfile?.role}</p>
                    </div>
                </div>
            </div>
            <ScrollArea className="flex-1">
                <nav className="p-2 space-y-1">
                    {itemsToRender.map((item, index) => <NavLink key={index} item={item} isMobile={openMobile}/>)}
                </nav>
            </ScrollArea>
             <div className="p-4 border-t">
                 <img
                    src="https://i.ibb.co/vCGfnpGW/Recurso-7.png"
                    alt="Logo Gerencia de TI"
                    className="h-12 w-auto mx-auto"
                />
             </div>
        </div>
    );
  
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
    
    return (
        <div className="flex h-screen bg-muted/40">
            <aside className="hidden lg:flex lg:flex-col w-64 border-r bg-background">
                {sidebarContent}
            </aside>
            <div className="flex flex-col flex-1 overflow-hidden">
                <header className="flex h-14 items-center gap-4 border-b bg-background px-4 lg:px-6 sticky top-0 z-30">
                    <Sheet open={openMobile} onOpenChange={setOpenMobile}>
                        <SheetTrigger asChild>
                            <Button size="icon" variant="outline" className="lg:hidden">
                                <MenuIcon className="h-6 w-6" />
                                <span className="sr-only">Toggle Menu</span>
                            </Button>
                        </SheetTrigger>
                        <SheetContent side="left" className="p-0 w-64 flex flex-col">
                            {sidebarContent}
                        </SheetContent>
                    </Sheet>
                    <div className="w-full flex-1">
                        <img src="https://i.ibb.co/VWKHwtkh/logo-mutualser.png" alt="Mutual SER Logo" className="h-9 sm:h-10 w-auto hidden sm:block" />
                    </div>
                     <div className="flex items-center gap-1">
                            <ThemeToggle />
                            <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <Button variant="ghost" size="icon" className="relative h-10 w-10 text-muted-foreground hover:text-foreground">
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
                                </DropdownMenuContent>
                            </DropdownMenu>
                            <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <Button variant="ghost" size="icon" className="h-10 w-10 text-muted-foreground hover:text-foreground">
                                        <Settings className="h-5 w-5" />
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
                <main className="flex-1 overflow-x-hidden overflow-y-auto p-4 sm:p-6">
                    {children}
                </main>
                 <Dialog open={isProfileOpen} onOpenChange={setIsProfileOpen}>
                    <DialogContent className="max-w-4xl">
                        {userProfile && <ProfileDialog user={userProfile} onClose={() => setIsProfileOpen(false)} />}
                    </DialogContent>
                </Dialog>
                <FloatingChat isOpen={isChatOpen} onClose={() => setIsChatOpen(false)} />
                <FloatingChatButton onClick={() => setIsChatOpen(prev => !prev)} />
            </div>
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
