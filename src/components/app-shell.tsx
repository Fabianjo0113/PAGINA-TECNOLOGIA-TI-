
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
import { getPendingOrdersCount, getUpcomingMaintenanceCount, getPendingRemisionesCount } from '@/lib/actions/notifications';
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

export function AppShell({ children }: { children: ReactNode }) {
    const { user, userProfile, loading, userPermissions, logout } = useAuth();
    const { theme } = useTheme();
    const pathname = usePathname();
    const router = useRouter();
  
    const [notificationCounts, setNotificationCounts] = useState({ pendingOrders: 0, upcomingMaintenance: 0, pendingRemisiones: 0 });
    const [isNotifLoading, setIsNotifLoading] = useState(true);
    const [isProfileOpen, setIsProfileOpen] = useState(false);
    const [openMobile, setOpenMobile] = useState(false);
    const [isChatOpen, setIsChatOpen] = useState(false);
    const [openCategories, setOpenCategories] = useState<Set<string>>(new Set());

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
        const activeCategories = new Set<string>();
        const findActive = (items: any[], parentKey: string = '') => {
            items.forEach(item => {
                const currentKey = parentKey ? `${parentKey}-${item.label}` : item.label;
                if (item.subItems && checkActive(item, pathname)) {
                    activeCategories.add(currentKey);
                    findActive(item.subItems, currentKey);
                }
            });
        };
        findActive(itemsToRender);
        setOpenCategories(activeCategories);
    }, [pathname, itemsToRender]);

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

    const handleCategoryClick = (categoryKey: string) => {
        setOpenCategories(prev => {
            const newSet = new Set(prev);
            if (newSet.has(categoryKey)) {
                newSet.delete(categoryKey);
            } else {
                newSet.add(categoryKey);
            }
            return newSet;
        });
    };

    const renderNavItems = (items: any[], parentKey: string = '', level: number = 0) => {
      return items.map((item, index) => {
        const currentKey = parentKey ? `${parentKey}-${item.label}` : item.label;
        const isActive = checkActive(item, pathname);
        const hasSubItems = item.subItems && item.subItems.length > 0;
        const isExpanded = openCategories.has(currentKey);
  
        return (
          <div key={currentKey}>
            <Tooltip>
              <TooltipTrigger asChild>
                <div
                  className={cn(
                    'menu-item',
                    isActive && 'active',
                    level > 0 && 'submenu-item'
                  )}
                  onClick={hasSubItems ? () => handleCategoryClick(currentKey) : undefined}
                >
                  {item.href && !hasSubItems ? (
                    <Link href={item.href} className="flex items-center gap-4 w-full">
                      {item.icon && <item.icon className="h-5 w-5 shrink-0" />}
                      <span className="truncate">{item.label}</span>
                    </Link>
                  ) : (
                    <div className="flex items-center gap-4 w-full cursor-pointer">
                      {item.icon && <item.icon className="h-5 w-5 shrink-0" />}
                      <span className="truncate flex-grow">{item.label}</span>
                      {hasSubItems && (
                        <ChevronDown className={cn('h-4 w-4 shrink-0 transition-transform', isExpanded && 'rotate-180')} />
                      )}
                    </div>
                  )}
                </div>
              </TooltipTrigger>
              <TooltipContent side="right" sideOffset={5} className="lg:hidden">
                <p>{item.label}</p>
              </TooltipContent>
            </Tooltip>
            {hasSubItems && (
              <div className={cn("submenu", isExpanded && "open")}>
                {renderNavItems(item.subItems, currentKey, level + 1)}
              </div>
            )}
          </div>
        );
      });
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
        <div className="sidebar-mutualser">
          <div className="user-profile">
            <Avatar className="avatar mx-auto cursor-pointer" onClick={() => { setIsProfileOpen(true); setOpenMobile(false); }}>
              <AvatarImage src={userProfile?.photoURL || user?.photoURL || undefined} alt={user?.displayName || 'Avatar'} />
              <AvatarFallback>{getInitials(user?.displayName)}</AvatarFallback>
            </Avatar>
            <span className="user-name truncate">{userProfile?.displayName}</span>
          </div>
          <ScrollArea className="h-[calc(100vh-80px)]">
            <nav className="accordion-menu flex-grow overflow-y-auto">
              {renderNavItems(itemsToRender)}
            </nav>
          </ScrollArea>
        </div>
      </TooltipProvider>
    );

    return (
        <div className="app-container">
            <aside className="hidden lg:block">{sidebarContent}</aside>
            <div className="main-content">
                <header className="top-header h-16 flex items-center justify-between px-6" style={{ backgroundColor: '#003366', borderBottomColor: 'rgba(255, 255, 255, 0.1)' }}>
                    <Sheet open={openMobile} onOpenChange={setOpenMobile}>
                        <SheetTrigger asChild>
                            <Button size="icon" variant="outline" className="lg:hidden">
                                <MenuIcon className="h-6 w-6" />
                            </Button>
                        </SheetTrigger>
                        <SheetContent side="left" className="p-0 w-64 flex flex-col bg-[#003366] text-white border-r-0">
                           {sidebarContent}
                        </SheetContent>
                    </Sheet>
                    <div className="hidden lg:block">
                        <img src="https://i.ibb.co/VWKHwtkh/logo-mutualser.png" alt="Mutual SER Logo" className="h-10 w-auto" />
                    </div>
                     <div className="flex items-center gap-2">
                        <ThemeToggle />
                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="icon" className="relative h-10 w-10 text-white/80 hover:text-white hover:bg-white/10">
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
                                 <Button variant="ghost" className="flex items-center gap-2 hover:bg-white/10">
                                    <Avatar className="h-8 w-8">
                                        <AvatarImage src={userProfile?.photoURL || user?.photoURL || undefined} alt={user?.displayName || 'Avatar'} />
                                        <AvatarFallback>{getInitials(user?.displayName)}</AvatarFallback>
                                    </Avatar>
                                     <ChevronDown className="h-4 w-4 text-white/80" />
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
                <main id="workspace" className="p-6 overflow-y-auto h-[calc(100vh-64px)]">
                    {children}
                </main>
            </div>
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

    
