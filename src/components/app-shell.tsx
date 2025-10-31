
"use client";

import React, { useEffect, useState, useMemo } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { useToast } from "@/hooks/use-toast";
import { SidebarProvider, Sidebar, SidebarHeader, SidebarContent, SidebarFooter, SidebarMenu, SidebarMenuItem, SidebarMenuSub, SidebarMenuSubItem, SidebarMenuSubButton, SidebarTrigger, SidebarInset, SidebarMenuButton } from '@/components/ui/sidebar';
import { LogOut, FilePlus, LayoutDashboard, Loader2, PackageOpen, List, Home, ChevronDown, FileText, Package, Truck, KeyRound, User as UserIcon, ChevronsLeft, Users, Settings, Bell, Layers, ChevronRight, ShoppingCart, Store, Wrench, ClipboardCheck, Archive, Landmark, Plane, Briefcase, Wand2, Video, Presentation, Calendar, PackageCheck, Bot, BookOpen, BarChart, FileDiff, MessageSquare, ListPlus, Phone, ArrowRight, ArrowLeft, FileStack, FileBarChart, Sun, Moon, Search } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator } from '@/components/ui/dropdown-menu';
import { useCart } from '@/context/cart-context';
import { Badge } from '@/components/ui/badge';
import { getPendingOrdersCount, getUpcomingMaintenanceCount, getPendingRemisionesCount, getUserProfile } from '@/lib/actions/users';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Input } from './ui/input';
import { navConfig } from '@/lib/nav-config';
import { useTheme } from 'next-themes';
import { useAuth } from '@/hooks/use-auth';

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
            className="h-9 w-9 text-sidebar-foreground/80 hover:text-white hover:bg-transparent transition-colors"
        >
            <Sun className="h-5 w-5 rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
            <Moon className="absolute h-5 w-5 rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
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

// Define the recursive menu rendering component
const NavMenu = ({ items, pathname, openMenus, toggleMenu, searchTerm, onLinkClick }: { items: any[], pathname: string, openMenus: string[], toggleMenu: (label: string) => void, searchTerm: string, onLinkClick: () => void }) => {
  
  const getIsActive = (href: string, exact = false) => {
    if (exact) return pathname === href;
    if (href === '/') return pathname === href;
    return pathname.startsWith(href);
  };
  
  const getFilteredSubItems = (subItems: any[]) => {
      if (!searchTerm) return subItems;
      const lowercasedFilter = searchTerm.toLowerCase();
      const filtered = subItems.reduce((acc: any[], sub) => {
          if (sub.label.toLowerCase().includes(lowercasedFilter)) {
              acc.push(sub);
              return acc;
          }
          if (sub.subItems) {
              const nestedFiltered = getFilteredSubItems(sub.subItems);
              if (nestedFiltered.length > 0) {
                  acc.push({ ...sub, subItems: nestedFiltered });
              }
          }
          return acc;
      }, []);
      return filtered;
  };
  
  return (
    <>
      {items.map((item, index) => {
          const filteredSubItems = item.subItems ? getFilteredSubItems(item.subItems) : [];
          const hasVisibleSubItems = item.subItems && filteredSubItems.length > 0;
          const shouldShowParent = !searchTerm || item.label.toLowerCase().includes(searchTerm.toLowerCase()) || hasVisibleSubItems;

          if (!shouldShowParent) return null;

          if (item.href) {
            return (
              <SidebarMenuItem key={`${item.label}-${index}`}>
                <Link href={item.href} passHref onClick={onLinkClick}>
                  <SidebarMenuButton size="sm" isActive={getIsActive(item.href, true)}>
                    {item.icon && <item.icon className="h-4 w-4" />}
                    <span className="text-xs">{item.label}</span>
                  </SidebarMenuButton>
                </Link>
              </SidebarMenuItem>
            );
          }

          if (hasVisibleSubItems) {
              return (
                  <SidebarMenuSub key={`${item.label}-${index}`} open={openMenus.includes(item.label) || !!searchTerm}>
                      <SidebarMenuSubButton onClick={() => toggleMenu(item.label)} size="sm" className={cn("w-full", item.subItems?.some((sub: any) => getIsActive(sub.href)) && "bg-sidebar-accent")}>
                          {item.icon && <item.icon className="h-4 w-4" />}
                          <span className="text-xs">{item.label}</span>
                          <ChevronDown className={cn("ml-auto h-3 w-3 shrink-0 transition-transform duration-200", openMenus.includes(item.label) && "rotate-180")} />
                      </SidebarMenuSubButton>
                      <SidebarMenuSubItem>
                        <NavMenu items={filteredSubItems} pathname={pathname} openMenus={openMenus} toggleMenu={toggleMenu} searchTerm={searchTerm} onLinkClick={onLinkClick} />
                      </SidebarMenuSubItem>
                  </SidebarMenuSub>
              );
          }
          
          return null;
      })}
    </>
  );
};


const AppShell = ({ children }: { children: React.ReactNode }) => {
  const pathname = usePathname();
  const router = useRouter();
  const { toast } = useToast();
  const { user } = useAuth();
  const [userRole, setUserRole] = useState<string | null>(null);
  const [userDisplayName, setUserDisplayName] = useState('');
  
  const [openMenus, setOpenMenus] = useState<string[]>([]);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  
  const { cartCount } = useCart();
  
  const [notificationCounts, setNotificationCounts] = useState({
    pendingOrders: 0,
    upcomingMaintenance: 0,
    pendingRemisiones: 0,
  });
  const [isNotifLoading, setIsNotifLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    async function fetchInitialData() {
        if (user) {
            setIsNotifLoading(true);
            try {
                const profile = await getUserProfile(user.uid);
                setUserRole(profile?.cargo || 'Unknown');
                setUserDisplayName(profile?.displayName || user.displayName || user.email || 'Usuario');
                
                // These actions need to be updated to not use the index file.
                // For now, let's assume they are not critical for the app to load.
                // const [pendingOrders, upcomingMaintenance, remisionesCount] = await Promise.all([
                //   getPendingOrdersCount(),
                //   getUpcomingMaintenanceCount(),
                //   getPendingRemisionesCount(),
                // ]);
                // setNotificationCounts({ 
                //   pendingOrders, 
                //   upcomingMaintenance, 
                //   pendingRemisiones: remisionesCount, 
                // });
            } catch (error) {
                console.error("Failed to fetch initial data:", error);
            } finally {
                setIsNotifLoading(false);
            }
        } else {
            setIsNotifLoading(false);
        }
    }
    fetchInitialData();
  }, [user]);

  const totalNotifications = Object.values(notificationCounts).reduce((sum, count) => sum + count, 0);

  const toggleMenu = (label: string) => {
    setOpenMenus(prev => {
      const isParent = navConfig.some(item => item.label === label && item.subItems);
      
      if (isParent) {
        return prev.includes(label) ? [] : [label];
      }
      
      const parentMenu = navConfig.find(item => item.subItems?.some(sub => sub.label === label));

      if (prev.includes(label)) {
        return prev.filter(item => item !== label);
      } else {
        const newOpenMenus = parentMenu ? [parentMenu.label] : [];
        newOpenMenus.push(label);
        return newOpenMenus;
      }
    });
  };
  

  const handleLogout = async () => {
    await signOut(auth);
    toast({ title: "Sesión Cerrada", description: "Has cerrado sesión exitosamente." });
    router.push('/login');
  };
  
  if (!user) {
      return null;
  }
  
  return (
     <div className="relative flex min-h-svh w-full">
      <SidebarProvider>
        <Sidebar onOpenChange={setIsMobileMenuOpen}>
            <SidebarHeader>
              <div className="flex justify-between items-center p-3 text-sidebar-foreground border-b border-sidebar-border">
                <div className='flex items-center gap-2'>
                    <Link href="/perfil" className="bg-white rounded-full p-0.5 cursor-pointer hover:ring-2 hover:ring-primary transition-all">
                        <Avatar className="h-7 w-7">
                          <AvatarImage src={user.photoURL ?? undefined} />
                          <AvatarFallback>{getDisplayName(user).substring(0, 2)}</AvatarFallback>
                        </Avatar>
                    </Link>
                    <div>
                        <p className="font-bold text-xs leading-tight">{userDisplayName}</p>
                        <p className="text-[10px] opacity-80">{userRole}</p>
                    </div>
                </div>
              </div>
               <div className="p-2 relative">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-sidebar-foreground/50"/>
                <Input 
                  placeholder="Buscar en el menú..."
                  className="bg-sidebar-accent border-sidebar-border h-8 pl-8 text-xs placeholder:text-sidebar-foreground/50"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
            </SidebarHeader>

            <SidebarContent>
              <SidebarMenu>
                 <NavMenu items={navConfig} pathname={pathname} openMenus={openMenus} toggleMenu={toggleMenu} searchTerm={searchTerm} onLinkClick={() => setIsMobileMenuOpen(false)} />
              </SidebarMenu>
            </SidebarContent>
             <SidebarFooter className="p-1 border-t border-sidebar-border">
                <Image src="https://i.ibb.co/VWKHwtkh/logo-mutualser.png" alt="Mutualser Logo" width={120} height={32} className="object-contain mx-auto" />
            </SidebarFooter>
        </Sidebar>
        <div className="flex flex-1 flex-col min-w-0">
            <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b bg-background px-4">
                <div className="flex items-center gap-4">
                    <SidebarTrigger className="md:hidden" />
                    <div className="hidden md:block">
                        <Link href="/">
                          <Image src="https://i.ibb.co/WpzHbwty/LOGO-CON-FONDO.png" alt="Logo Mutualser" width={120} height={40} className="object-contain" />
                        </Link>
                    </div>
                </div>

                <div className="flex items-center gap-2 flex-wrap justify-end">
                    <div className="hidden md:flex items-center gap-2">
                        <Button asChild variant="ghost" size="icon" className="h-9 w-9 relative">
                            <Link href="/cart">
                                <ShoppingCart className="h-5 w-5" />
                                {cartCount > 0 && (
                                    <Badge variant="destructive" className="absolute -top-1 -right-1 h-4 w-4 justify-center rounded-full p-0 text-[10px]">{cartCount}</Badge>
                                )}
                            </Link>
                        </Button>
                        
                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="icon" className="h-9 w-9 relative">
                                    <Bell className="h-5 w-5" />
                                    {totalNotifications > 0 && !isNotifLoading && (
                                        <Badge variant="destructive" className="absolute -top-1 -right-1 h-4 w-4 justify-center rounded-full p-0 text-[10px]">{totalNotifications}</Badge>
                                    )}
                                     {isNotifLoading && (
                                        <span className="absolute top-1 right-1 flex h-2 w-2">
                                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
                                            <span className="relative inline-flex rounded-full h-2 w-2 bg-primary/80"></span>
                                        </span>
                                    )}
                                </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-64 text-foreground">
                                <DropdownMenuLabel>Notificaciones Pendientes</DropdownMenuLabel>
                                <DropdownMenuSeparator />
                                {isNotifLoading ? (
                                    <div className="p-2 flex items-center justify-center"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></div>
                                ) : totalNotifications > 0 ? (
                                    <>
                                        <NotificationItem href="/admin/elab/orders" icon={ShoppingCart} text="Pedidos Pendientes" count={notificationCounts.pendingOrders} />
                                        <NotificationItem href="/actas/historial" icon={Wrench} text="Mantenimientos Próximos" count={notificationCounts.upcomingMaintenance} />
                                        <NotificationItem href="/remisiones/gestion" icon={Truck} text="Remisiones Pendientes" count={notificationCounts.pendingRemisiones} />
                                    </>
                                ) : (
                                    <div className="px-2 py-4 text-center text-sm text-muted-foreground">No tienes notificaciones.</div>
                                )}
                            </DropdownMenuContent>
                        </DropdownMenu>

                         <ThemeToggleButton />

                        <Button onClick={handleLogout} variant="ghost" size="icon" className="h-9 w-9">
                            <LogOut className="h-5 w-5" />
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
                                    <div className="p-2 flex items-center justify-center"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></div>
                                ) : totalNotifications > 0 ? (
                                    <>
                                        <NotificationItem href="/admin/elab/orders" icon={ShoppingCart} text="Pedidos Pendientes" count={notificationCounts.pendingOrders} />
                                        <NotificationItem href="/actas/historial" icon={Wrench} text="Mantenimientos Próximos" count={notificationCounts.upcomingMaintenance} />
                                        <NotificationItem href="/remisiones/gestion" icon={Truck} text="Remisiones Pendientes" count={notificationCounts.pendingRemisiones} />
                                    </>
                                ) : (
                                    <div className="px-2 py-4 text-center text-sm text-muted-foreground">No tienes notificaciones.</div>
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
            <main className="flex-1 p-3 sm:p-4 bg-muted/40 overflow-y-auto">
                {children}
            </main>
        </div>
      </SidebarProvider>
    </div>
  );
};

export default AppShell;
