
"use client";

import React, { useEffect, useState, useMemo, useCallback, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { signOut } from 'firebase/auth';
import { useToast } from "@/hooks/use-toast";
import { 
    LogOut, Loader2, Package, Truck, User as UserIcon, Users, Settings, Bell, Wrench, BookOpen, BarChart, ChevronDown, MessageSquare, ShoppingBag, ShoppingCart, KeyRound, FileBarChart, LandPlot, Building, DollarSign, ClipboardCheck, Recycle, Shield, ArrowLeftRight, PackagePlus, PackageMinus, Handshake, Check, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator } from '@/components/ui/dropdown-menu';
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
    const [openSubMenus, setOpenSubMenus] = useState<Set<string>>(new Set());
    const [isNavigating, setIsNavigating] = useState(false);

    const publicRoutes = ['/login', '/signup', '/forgot-password'];
    const isPublicRoute = publicRoutes.includes(pathname);
    
    // START: Robust navigation loading indicator logic
    useEffect(() => {
      const handleStart = (url: string) => (url !== pathname) && setIsNavigating(true);
      const handleComplete = () => setIsNavigating(false);

      // We can't use next/navigation events directly in app router yet,
      // so we monkey-patch pushState to detect navigation.
      const originalPushState = history.pushState;
      history.pushState = function(...args) {
          handleStart(args[2].toString());
          return originalPushState.apply(history, args);
      }

      // We also need to listen to popstate for back/forward browser buttons
      window.addEventListener('popstate', handleComplete);
      
      // The `useEffect` for pathname is our primary way to detect when navigation is complete.
      handleComplete();

      return () => {
          history.pushState = originalPushState;
          window.removeEventListener('popstate', handleComplete);
      };
    }, [pathname]);
    // END: Robust navigation loading indicator logic
  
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

        if(!isNaN(Number(query)) && query.length > 5) {
            router.push(`/inventario?search=${query}`);
        }
    };
    
    useEffect(() => {
        const findActiveParents = (items: any[], currentPath: string): string[] => {
            for (const item of items) {
                if (checkActive(item, currentPath)) {
                    if (item.subItems) {
                        return [item.label, ...findActiveParents(item.subItems, currentPath)];
                    }
                    return [item.label];
                }
            }
            return [];
        };
        
        const activeHierarchy = findActiveParents(itemsToRender, pathname);
        const newOpenSubMenus = new Set<string>();
        activeHierarchy.forEach(parentLabel => newOpenSubMenus.add(parentLabel));
        setOpenSubMenus(newOpenSubMenus);
    }, [pathname, itemsToRender]);


    const displayRole = useMemo(() => {
        if (!userProfile?.role) return 'Rol no definido';
        if (Array.isArray(userProfile.role)) {
            return userProfile.role.map(r => r.replace(/_/g, ' ')).join(', ');
        }
        return userProfile.role.replace(/_/g, ' ');
    }, [userProfile?.role]);

    const handleLinkClick = (href: string) => {
        if (pathname !== href) {
            // Loading state is now handled by the useEffect above
        }
        setOpenMobile(false);
    };
    
    const searchedItems = useMemo(() => {
        const searchFilter = (items: any[], term: string): any[] => {
            if (!term || (!isNaN(Number(term)) && term.length > 5)) return items;
            const lowercasedTerm = term.toLowerCase();
            
            return items.reduce((acc: any[], item: any) => {
              const matchesSearch = item.label.toLowerCase().includes(lowercasedTerm);
              
              if (item.subItems) {
                const filteredChildren = searchFilter(item.subItems, term);
                if (filteredChildren.length > 0) {
                  acc.push({ ...item, subItems: filteredChildren });
                } else if (matchesSearch) {
                  acc.push({ ...item, subItems: [] });
                }
              } else if (matchesSearch) {
                acc.push(item);
              }
              
              return acc;
            }, []);
        };
        return searchFilter(itemsToRender, searchTerm);
    }, [searchTerm, itemsToRender]);


    const NavLink = ({ item }: { item: any; }) => {
        const hasSubItems = item.subItems && item.subItems.length > 0;
        const isActive = useMemo(() => checkActive(item, pathname), [item, pathname]);
        const isOpen = openSubMenus.has(item.label);
    
        const toggleSubMenu = (e: React.MouseEvent) => {
            e.stopPropagation();
            e.preventDefault(); // Prevent navigation on chevron click
            setOpenSubMenus(prev => {
                const newSet = new Set(prev);
                if (newSet.has(item.label)) {
                    newSet.delete(item.label);
                } else {
                    newSet.add(item.label);
                }
                return newSet;
            });
        };
        
        const handleCategoryClick = (e: React.MouseEvent) => {
            if (hasSubItems) {
                const firstSubItem = item.subItems[0];
                if(firstSubItem.href){
                   router.push(firstSubItem.href);
                   handleLinkClick(firstSubItem.href);
                }
            } else if (item.href) {
                router.push(item.href);
                handleLinkClick(item.href);
            }
        };
    
        if (hasSubItems) {
            return (
                <div className="menu-group">
                    <div className={cn("category-btn", isActive && "active")} onClick={handleCategoryClick}>
                        <div className="flex items-center gap-4 flex-grow cursor-pointer">
                           {item.icon && <item.icon className="h-5 w-5 shrink-0" />}
                           <span>{item.label}</span>
                        </div>
                        <ChevronDown onClick={toggleSubMenu} className={cn("h-4 w-4 shrink-0 transition-transform cursor-pointer", isOpen && "rotate-180")} />
                    </div>
                    <div className={cn("submenu", isOpen && "open")}>
                        <ul>
                            {item.subItems.map((subItem: any, subIndex: number) => (
                                <li key={subIndex}>
                                     <Link href={subItem.href || '#'} passHref target={subItem.newTab ? '_blank' : '_self'} onClick={() => handleLinkClick(subItem.href)}>
                                        <div className={cn("submenu-item", checkActive(subItem, pathname) && "active")}>
                                            {subItem.icon && <subItem.icon className="h-4 w-4 shrink-0" />}
                                            <span>{subItem.label}</span>
                                        </div>
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </div>
                </div>
            );
        }
    
        return (
            <Link href={item.href || '#'} passHref target={item.newTab ? '_blank' : '_self'} onClick={() => handleLinkClick(item.href)}>
                <div className={cn("menu-item", isActive && "active")}>
                   {item.icon && <item.icon className="h-5 w-5 shrink-0" />}
                   <span>{item.label}</span>
                </div>
            </Link>
        );
    };

    const sidebarContent = (
      <div className="flex flex-col h-full">
           <div className="user-profile">
                <Avatar className="avatar mx-auto cursor-pointer" onClick={() => setIsProfileOpen(true)}>
                    <AvatarImage src={userProfile?.photoURL || user?.photoURL || undefined} />
                    <AvatarFallback>{getInitials(user?.displayName)}</AvatarFallback>
                </Avatar>
                <span className="user-name">{userProfile?.displayName}</span>
            </div>
            <div className="px-2 py-4">
                <div className="relative search-box">
                    <Search className="absolute left-2 top-1/2 -translate-y-1/2 h-4 w-4 text-white/50" />
                    <Input 
                        id="global-search"
                        placeholder="Buscar..." 
                        className="bg-white/10 border-none h-8 pl-8 text-white rounded-md text-xs placeholder:text-white/50"
                        value={searchTerm}
                        onChange={handleSearchChange}
                    />
                </div>
            </div>
            <nav className="accordion-menu flex-grow overflow-y-auto">
                {searchedItems.length > 0 ? (
                   searchedItems.map((item, index) => (
                    <NavLink 
                        key={index} 
                        item={item} 
                    />
                ))
                ) : (
                    <div className="p-4 text-center text-xs text-white/50">
                        No se encontraron resultados.
                    </div>
                )}
            </nav>
             <div className="sidebar-footer mt-auto p-4 flex flex-col items-center justify-center text-center">
                 <img
                    src="https://i.ibb.co/vCGfnpGW/Recurso-7.png"
                    alt="Logo Gerencia de TI"
                    className="h-14 w-auto transition-all duration-300"
                />
                 <div className="text-[9px] text-white/50 mt-2">
                    <p>© {new Date().getFullYear()} Mutualser EPS.</p>
                 </div>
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
        <div className="app-container">
            <TooltipProvider>
                <aside className={cn("sidebar-mutualser hidden lg:flex")}>
                    {sidebarContent}
                </aside>
                <main className="main-content">
                    <header className="top-header header-mutualser flex items-center justify-between p-2 h-[60px] sticky top-0 z-30">
                        <div className="flex items-center gap-1 sm:gap-3">
                            <Sheet open={openMobile} onOpenChange={setOpenMobile}>
                                <SheetTrigger asChild>
                                    <Button size="icon" variant="ghost" className="lg:hidden text-muted-foreground">
                                        <MenuIcon className="h-6 w-6" />
                                        <span className="sr-only">Toggle Menu</span>
                                    </Button>
                                </SheetTrigger>
                                <SheetContent side="left" className="p-0 w-[260px] sidebar-mutualser flex flex-col">
                                    {sidebarContent}
                                </SheetContent>
                            </Sheet>
                            {isNavigating && <Loader2 className="h-5 w-5 animate-spin text-primary" />}
                        </div>
                        <img src="https://i.ibb.co/VWKHwtkh/logo-mutualser.png" alt="Mutual SER Logo" className="h-10 sm:h-12 w-auto" />
                        <div className="flex items-center gap-1">
                            <ThemeToggle />
                            <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <Button variant="ghost" size="icon" className="relative h-12 w-12 text-muted-foreground hover:text-foreground">
                                        <Bell className="h-6 w-6" />
                                        {!isNotifLoading && Object.values(notificationCounts).reduce((a, b) => a + b, 0) > 0 &&
                                        <Badge variant="destructive" className="absolute top-2 right-2 h-5 w-5 justify-center p-0 text-[10px]">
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
                                    <Button variant="ghost" size="icon" className="h-12 w-12 text-muted-foreground hover:text-foreground">
                                        <Settings className="h-6 w-6" />
                                    </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end">
                                    <DropdownMenuLabel>{userProfile?.displayName}</DropdownMenuLabel>
                                    <DropdownMenuSeparator />
                                    <DropdownMenuItem onClick={() => setIsProfileOpen(true)}>Mi Perfil</DropdownMenuItem>
                                    <DropdownMenuItem onClick={() => logout()}>Cerrar Sesión</DropdownMenuItem>
                                </DropdownMenuContent>
                            </DropdownMenu>
                        </div>
                    </header>
                    <section id="workspace" className={cn("flex-1 p-4 sm:p-6", theme === 'dark' && 'dark-mode-active')}>
                        {children}
                    </section>
                </main>
                <Dialog open={isProfileOpen} onOpenChange={setIsProfileOpen}>
                    <DialogContent className="max-w-4xl">
                        {userProfile && <ProfileDialog user={userProfile} onClose={() => setIsProfileOpen(false)} />}
                    </DialogContent>
                </Dialog>
                <FloatingChat isOpen={isChatOpen} onClose={() => setIsChatOpen(false)} />
                <FloatingChatButton onClick={() => setIsChatOpen(prev => !prev)} />
            </TooltipProvider>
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
