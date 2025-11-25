
"use client";

import React, { useEffect, useState, useMemo, useCallback } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { signOut } from 'firebase/auth';
import { useToast } from "@/hooks/use-toast";
import { 
    LogOut, Loader2, Package, Truck, User as UserIcon, Users, Settings, Bell, Wrench, BookOpen, BarChart, ChevronDown, MessageSquare, ShoppingBag, ShoppingCart, KeyRound, FileBarChart, LandPlot, Building, DollarSign, ClipboardList, Recycle, Shield, ArrowLeftRight, PackagePlus, PackageMinus, BookCopy } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator } from '@/components/ui/dropdown-menu';
import { useCart } from '@/context/cart-context';
import { Badge } from '@/components/ui/badge';
import { getPendingOrdersCount, getUpcomingMaintenanceCount, getPendingRemisionesCount, getUserProfile } from '@/lib/actions';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Input } from './ui/input';
import { useFirebaseAuth } from '@/lib/firebase';
import { navConfig } from '@/lib/nav-config';
import { Sun, Moon, Search, PanelLeft } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Sheet, SheetContent, SheetTrigger } from './ui/sheet';
import { useConfirmationDialog } from '@/hooks/use-confirmation-dialog';
import { ThemeProvider } from './theme-provider';
import { Dialog, DialogContent, DialogTrigger } from '@/components/ui/dialog';
import { ProfileDialog } from '@/components/profile-dialog';
import { ScrollArea } from './ui/scroll-area';
import * as CollapsiblePrimitive from "@radix-ui/react-collapsible"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from './ui/tooltip';
import { useInventory } from '@/contexts/inventory-context';
import { UserProfileData } from '@/lib/schema';
import { useAuth } from '@/hooks/use-auth';
import { ThemeToggle } from './theme-toggle';

const ADMIN_EMAIL = 'fcarbal@mutualser.org';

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
  if (item.href) {
    if (path === item.href) return true;
    if (item.href !== '/dashboard' && item.href !== '/' && path.startsWith(item.href)) return true;
  }
  if (item.subItems) {
      return item.subItems.some((sub: any) => checkActive(sub, path));
  }
  return false;
};

const NavLink = ({
  item,
  pathname,
  isCollapsed,
}: {
  item: any;
  pathname: string;
  isCollapsed: boolean;
}) => {
  const hasSubItems = item.subItems && item.subItems.length > 0;
  const isActive = useMemo(() => checkActive(item, pathname), [item, pathname]);
  const [isOpen, setIsOpen] = React.useState(isActive);
  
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
                        <button className={cn("flex items-center gap-3 p-2 rounded-lg w-full", isActive && "bg-black/20", isCollapsed && "justify-center")}>
                           {content}
                        </button>
                    </CollapsibleTrigger>
                </TooltipTrigger>
                {isCollapsed && <TooltipContent side="right"><p>{item.label}</p></TooltipContent>}
            </Tooltip>
            <CollapsibleContent>
                <ul className="pl-8 pt-1 border-l border-white/20">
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
                <Link href={item.href || '#'} passHref target={item.newTab ? '_blank' : '_self'}>
                    <span className={cn("flex items-center gap-3 p-2 rounded-lg w-full", isActive && "bg-black/20", isCollapsed && "justify-center")}>
                       {content}
                    </span>
                </Link>
            </TooltipTrigger>
             {isCollapsed && <TooltipContent side="right"><p>{item.label}</p></TooltipContent>}
        </Tooltip>
    </li>
  );
};


export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { toast } = useToast();
  const { user, userProfile, logout } = useAuth();
  const { cartCount } = useCart();
  const { refreshProducts, refreshMovements } = useInventory();
  
  const [notificationCounts, setNotificationCounts] = useState({ pendingOrders: 0, upcomingMaintenance: 0, pendingRemisiones: 0 });
  const [isNotifLoading, setIsNotifLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  
  useEffect(() => {
      refreshProducts();
      refreshMovements();
  }, [refreshProducts, refreshMovements]);

  const userRole = useMemo(() => {
    if (!user) return null;
    if (user.email?.trim().toLowerCase() === ADMIN_EMAIL) return 'admin';
    return userProfile?.role || 'usuario';
  }, [user, userProfile]);

  const welcomeMessage = useMemo(() => {
    if (!userProfile?.firstName) return 'Hola,';
    return "Hola,";
  }, [userProfile]);

  const handleLogout = async () => {
    if (!auth) return;
    setIsLoggingOut(true);
    await signOut(auth);
    toast({ title: "Sesión Cerrada" });
    router.push('/');
  };

  const getFilteredItems = (items: typeof navConfig, term: string) => {
    const lowerCaseTerm = term.toLowerCase();
    
    const filter = (items: any[]): any[] => {
        return items.reduce((acc: any[], item) => {
            const hasAccess = !item.roles || (userRole && item.roles.includes(userRole));
            if (!hasAccess) return acc;

            const labelMatches = item.label.toLowerCase().includes(lowerCaseTerm);
            
            if (item.subItems) {
                const filteredSubs = filter(item.subItems);
                if (filteredSubs.length > 0) {
                    acc.push({ ...item, subItems: filteredSubs });
                } else if (labelMatches) {
                    acc.push({ ...item, subItems: [] });
                }
            } else if (labelMatches) {
                acc.push(item);
            }
            
            return acc;
        }, []);
    };
    
    return filter(items);
  };
  
  const itemsToRender = searchTerm ? getFilteredItems(navConfig, searchTerm) : navConfig;
  
  const sidebarContent = (
      <div className="flex flex-col h-full bg-sidebar text-sidebar-foreground">
           <div className={cn("p-4 flex items-center gap-4", isSidebarCollapsed && "justify-center p-2")}>
                <DialogTrigger asChild>
                     <div className={cn("relative p-1 rounded-full bg-gradient-to-tr from-cyan-400 to-blue-500 cursor-pointer transform transition-transform hover:scale-105 active:scale-110", isSidebarCollapsed ? "h-10 w-10" : "h-16 w-16")}>
                        <div className="p-0.5 bg-sidebar rounded-full h-full w-full">
                           <Avatar className={cn("h-full w-full")}>
                                <AvatarImage src={userProfile?.photoURL || user?.photoURL || undefined} />
                                <AvatarFallback>{getInitials(user?.displayName)}</AvatarFallback>
                            </Avatar>
                        </div>
                    </div>
                </DialogTrigger>
                <div className={cn("transition-opacity", isSidebarCollapsed && "opacity-0 hidden")}>
                    <p className="text-xs text-white/80">{welcomeMessage}</p>
                    <p className="text-sm font-semibold truncate text-white">{userProfile?.displayName}</p>
                    <p className="text-xs truncate text-white/80 font-bold">{userRole?.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}</p>
                </div>
            </div>
            <div className={cn("p-2", isSidebarCollapsed && "hidden")}>
                <div className="relative">
                    <Search className="absolute left-2 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input 
                        placeholder="Buscar en el menú..." 
                        className="bg-background/80 h-8 pl-8 text-black"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>
            </div>
            <ScrollArea className="flex-1">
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
             <div className={cn("sidebar-footer mt-auto p-2 flex flex-col items-center justify-center text-center", isSidebarCollapsed && "p-2")}>
                 <img
                    src="https://i.ibb.co/VWKHwtkh/logo-mutualser.png"
                    alt="Logo Mutual SER"
                    className={cn("w-auto transition-all duration-300", isSidebarCollapsed ? "h-10" : "h-16")}
                />
                 <div className={cn("text-[10px] text-white/60 mt-2", isSidebarCollapsed && "hidden")}>
                    <p>© 2025 Mutualser EPS.</p>
                 </div>
             </div>
        </div>
  );

  return (
    <Dialog open={isProfileOpen} onOpenChange={setIsProfileOpen}>
    <TooltipProvider>
      <div data-layout="grid">
          <header data-area="topbar">
            <div className="flex items-center gap-1 sm:gap-3">
                 <Sheet>
                    <SheetTrigger asChild>
                         <Button size="icon" variant="ghost" className="lg:hidden text-white">
                            <PanelLeft className="h-5 w-5" />
                            <span className="sr-only">Toggle Menu</span>
                        </Button>
                    </SheetTrigger>
                    <SheetContent side="left" className="bg-primary text-primary-foreground p-0 w-[280px]">
                       {sidebarContent}
                    </SheetContent>
                </Sheet>
                <button className="toggle-btn hidden lg:block text-white" onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}>☰</button>
            </div>
            <img src="https://i.ibb.co/wFn3Lmb8/logo-mutualser-lineal.png" alt="Mutual SER Logo" className="h-10 sm:h-12 w-auto" />
            <div className="flex items-center gap-1 text-white">
                <ThemeToggle />
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon" className="relative h-10 w-10">
                      <Bell className="h-6 w-6" />
                      {isNotifLoading ? <Loader2 className="absolute top-1 right-1 h-4 w-4 animate-spin" /> :
                        (Object.values(notificationCounts).reduce((a, b) => a + b, 0)) > 0 &&
                        <Badge variant="destructive" className="absolute top-1 right-1 h-4 w-4 justify-center p-0 text-[10px]">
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
                 <Button asChild variant="ghost" size="icon" className="relative h-10 w-10">
                  <Link href="/cart">
                    <ShoppingCart className="h-6 w-6" />
                    {cartCount > 0 && (
                      <Badge variant="destructive" className="absolute -top-1 -right-1 h-5 w-5 justify-center p-0 text-xs">
                        {cartCount}
                      </Badge>
                    )}
                  </Link>
                </Button>
                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                         <Button variant="ghost" size="icon" className="h-10 w-10">
                           <Settings className="h-6 w-6" />
                        </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                        <DropdownMenuLabel>{userProfile?.displayName}</DropdownMenuLabel>
                        <DropdownMenuSeparator />
                        <DialogTrigger asChild><DropdownMenuItem onSelect={e => e.preventDefault()}>Mi Perfil</DropdownMenuItem></DialogTrigger>
                        <DropdownMenuItem onClick={handleLogout}>Cerrar Sesión</DropdownMenuItem>
                    </DropdownMenuContent>
                </DropdownMenu>
            </div>
          </header>
    
          <aside data-area="sidebar" data-state={isSidebarCollapsed ? 'collapsed' : 'expanded'} className="hidden lg:flex">
            {sidebarContent}
          </aside>
           <main data-area="content">
                {children}
            </main>
      </div>
      
       <DialogContent className="max-w-4xl p-0">
          {userProfile && <ProfileDialog user={userProfile} onClose={() => setIsProfileOpen(false)} />}
        </DialogContent>
    </TooltipProvider>
    </Dialog>
  );
}
