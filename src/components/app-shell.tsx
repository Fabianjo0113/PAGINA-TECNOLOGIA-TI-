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
import * as CollapsiblePrimitive from "@radix-ui/react-collapsible"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from './ui/tooltip';
import { useAuth, AuthProvider } from '@/hooks/use-auth';
import { ThemeProvider } from './theme-provider';
import { ThemeToggle } from './theme-toggle';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { PendingApprovalPage } from './pending-approval-page';
import { FirebaseProvider } from '@/firebase/provider';
import { Toaster } from './ui/toaster';
import { InventoryProvider } from '@/contexts/inventory-context';
import { CartProvider } from '@/context/cart-context';
import { FloatingChat } from './floating-chat';
import { FloatingChatButton } from './floating-chat-button';

const Collapsible = CollapsiblePrimitive.Root
const CollapsibleTrigger = CollapsiblePrimitive.CollapsibleTrigger
const CollapsibleContent = CollapsiblePrimitive.CollapsibleContent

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
    if (item.href && path.startsWith(item.href)) {
        if (item.href === '/') return path === '/';
        return true;
    }
    if (item.subItems && Array.isArray(item.subItems)) {
        return item.subItems.some((sub: any) => checkActive(sub, path));
    }
    return false;
};

function AppShellContent({ children }: { children: ReactNode }) {
    const { user, userProfile, loading, userPermissions, logout } = useAuth();
    const pathname = usePathname();
    const router = useRouter();
  
    const [notificationCounts, setNotificationCounts] = useState({ pendingOrders: 0, upcomingMaintenance: 0, pendingRemisiones: 0 });
    const [isNotifLoading, setIsNotifLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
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

    const itemsToRender = useMemo(() => {
        if (!userProfile || (userPermissions.size === 0 && userProfile.role !== 'admin')) return [];
        
        const filteredByPermissions = filterNavItems(navConfig);
        
        const searchFilter = (items: any[], term: string): any[] => {
          if (!term) return items;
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
        
        return searchFilter(filteredByPermissions, searchTerm);
      }, [searchTerm, userProfile, userPermissions, filterNavItems]);
    
    const displayRole = useMemo(() => {
        if (!userProfile?.role) return 'Rol no definido';
        if (Array.isArray(userProfile.role)) {
            return userProfile.role.map(r => r.replace(/_/g, ' ')).join(', ');
        }
        return userProfile.role.replace(/_/g, ' ');
    }, [userProfile?.role]);

    if (loading) {
        return (
            <div className="flex h-screen items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin" />
            </div>
        );
    }
  
    if (isPublicRoute) {
        return <main className="flex h-screen items-center justify-center p-4">{children}</main>;
    }
    
    if (!user) {
        return <div className="flex h-screen items-center justify-center"><Loader2 className="h-8 w-8 animate-spin" /></div>;
    }

    if (userProfile?.role === 'usuario') {
        return <PendingApprovalPage />;
    }
    
    const handleLinkClick = () => {
        setOpenMobile(false);
    };

    const NavLink = ({ item, pathname, isCollapsed }: { item: any; pathname: string; isCollapsed: boolean; }) => {
      const hasSubItems = item.subItems && item.subItems.length > 0;
      const isActive = useMemo(() => checkActive(item, pathname), [item, pathname]);
      const [isOpen, setIsOpen] = React.useState(isActive);
      
      useEffect(() => {
        if (isActive) {
            setIsOpen(true);
        }
      }, [isActive]);
    
      const content = (
        <>
          {item.icon && <item.icon className={cn("h-5 w-5 shrink-0", isCollapsed && "mx-auto")} />}
          <span className={cn("whitespace-nowrap truncate", isCollapsed && "hidden")}>{item.label}</span>
          {hasSubItems && !isCollapsed && <ChevronDown className={cn("ml-auto h-4 w-4 shrink-0 transition-transform", isOpen && "rotate-180")} />}
        </>
      );
    
      if (hasSubItems) {
        return (
          <Collapsible asChild open={!isCollapsed && isOpen} onOpenChange={setIsOpen}>
              <li>
                <Tooltip>
                    <TooltipTrigger asChild>
                        <CollapsibleTrigger asChild>
                            <button className={cn(
                                "flex items-center gap-3 p-2 rounded-md w-full text-sidebar-foreground hover:bg-white/10",
                                isActive && "bg-sidebar-accent/20",
                                isCollapsed && "justify-center"
                            )}>
                               {content}
                            </button>
                        </CollapsibleTrigger>
                    </TooltipTrigger>
                    {isCollapsed && <TooltipContent side="right"><p>{item.label}</p></TooltipContent>}
                </Tooltip>
                <CollapsibleContent>
                    <ul className="pl-6 pt-1 space-y-1">
                      {item.subItems.map((subItem: any, subIndex: number) => (
                        <NavLink 
                          key={subIndex} 
                          item={subItem}
                          pathname={pathname}
                          isCollapsed={isCollapsed}
                        />
                      ))}
                    </ul>
                </CollapsibleContent>
              </li>
          </Collapsible>
        );
      }
    
      return (
        <li>
            <Tooltip>
                <TooltipTrigger asChild>
                    <Link href={item.href || '#'} passHref target={item.newTab ? '_blank' : '_self'} onClick={handleLinkClick}>
                        <span className={cn("flex items-center gap-3 p-2 rounded-md w-full", isActive ? "bg-sidebar-accent text-sidebar-accent-foreground" : "text-sidebar-foreground hover:bg-white/10", isCollapsed && "justify-center")}>
                           {content}
                        </span>
                    </Link>
                </TooltipTrigger>
                 {isCollapsed && <TooltipContent side="right"><p>{item.label}</p></TooltipContent>}
            </Tooltip>
        </li>
      );
    };

    const sidebarContent = (
      <div className="flex flex-col h-full bg-sidebar text-sidebar-foreground">
           <div className={cn("p-4 flex items-center gap-4 border-b border-white/10", isSidebarCollapsed && "justify-center p-2")}>
                <div className={cn("relative p-0.5 rounded-full bg-gradient-to-tr from-cyan-400 to-blue-500 cursor-pointer transform transition-transform hover:scale-105 active:scale-110", isSidebarCollapsed ? "h-10 w-10" : "h-14 w-14")}>
                    <div className="p-0.5 bg-sidebar rounded-full h-full w-full">
                       <Avatar className={cn("h-full w-full cursor-pointer")} onClick={() => setIsProfileOpen(true)}>
                            <AvatarImage src={userProfile?.photoURL || user?.photoURL || undefined} />
                            <AvatarFallback>{getInitials(user?.displayName)}</AvatarFallback>
                        </Avatar>
                    </div>
                </div>
                <div className={cn("transition-opacity flex-1 overflow-hidden", isSidebarCollapsed && "opacity-0 hidden")}>
                    <p className="text-xs text-sidebar-foreground/80">Bienvenido,</p>
                    <p className="text-base font-semibold truncate text-white">{userProfile?.displayName}</p>
                     <p className="text-[10px] text-sidebar-foreground/70 font-medium uppercase truncate tracking-wider">{displayRole}</p>
                    <p className="text-[10px] text-sidebar-foreground/70 truncate">{userProfile?.cargo || 'Cargo no definido'}</p>
                </div>
            </div>
            <div className={cn("px-2 py-4", isSidebarCollapsed && "hidden")}>
                <div className="relative">
                    <Search className="absolute left-2 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input 
                        placeholder="Buscar en el menú..." 
                        className="bg-card/80 h-8 pl-8 text-foreground rounded-full text-xs"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>
            </div>
            <ScrollArea className="flex-1 mt-2">
                <nav className="sidebar-menu w-full p-2">
                     <ul className="flex flex-col gap-1">
                        {itemsToRender.length > 0 ? (
                           itemsToRender.map((item, index) => (
                            <NavLink 
                                key={index} 
                                item={item} 
                                pathname={pathname}
                                isCollapsed={isSidebarCollapsed}
                            />
                        ))
                        ) : (
                            <div className="p-4 text-center text-xs text-muted-foreground">
                                No se encontraron resultados.
                            </div>
                        )}
                    </ul>
                </nav>
            </ScrollArea>
             <div className={cn("sidebar-footer mt-auto p-4 flex flex-col items-center justify-center text-center", isSidebarCollapsed && "p-2")}>
                 <img
                    src="https://i.ibb.co/vCGfnpGW/Recurso-7.png"
                    alt="Logo Gerencia de TI"
                    className={cn("w-auto transition-all duration-300", isSidebarCollapsed ? "h-10" : "h-16")}
                />
                 <div className={cn("text-[10px] text-white/60 mt-2", isSidebarCollapsed && "hidden")}>
                    <p>© 2025 Mutualser EPS.</p>
                 </div>
             </div>
        </div>
    );
  
    return (
        <div data-layout="grid" className="bg-background">
            <TooltipProvider>
              <aside data-area="sidebar" data-state={isSidebarCollapsed ? 'collapsed' : 'expanded'} className="hidden lg:flex">
                {sidebarContent}
              </aside>
                <header data-area="topbar" className="flex items-center justify-between p-2 h-[60px] bg-card border-b">
                  <div className="flex items-center gap-1 sm:gap-3">
                      <Sheet open={openMobile} onOpenChange={setOpenMobile}>
                          <SheetTrigger asChild>
                              <Button size="icon" variant="ghost" className="lg:hidden text-muted-foreground">
                                  <MenuIcon className="h-6 w-6" />
                                  <span className="sr-only">Toggle Menu</span>
                              </Button>
                          </SheetTrigger>
                          <SheetContent side="left" className="p-0 w-[250px] bg-sidebar text-sidebar-foreground">
                            <div className="sidebar-menu h-full">
                                {sidebarContent}
                            </div>
                          </SheetContent>
                      </Sheet>
                      <button className="toggle-btn hidden lg:block text-muted-foreground hover:text-foreground" onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}>
                          <MenuIcon className="h-6 w-6" />
                      </button>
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
                <main data-area="content">
                    <InventoryProvider>
                        <CartProvider>
                            {children}
                        </CartProvider>
                    </InventoryProvider>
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

export function AppShell({ children }: { children: ReactNode }) {
    return (
        <ThemeProvider attribute="class" defaultTheme="light" enableSystem disableTransitionOnChange>
            <FirebaseProvider>
                <AuthProvider>
                    <AppShellContent>{children}</AppShellContent>
                    <Toaster />
                </AuthProvider>
            </FirebaseProvider>
        </ThemeProvider>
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
