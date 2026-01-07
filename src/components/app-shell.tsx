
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
import { SideNav } from './app/side-nav';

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

export function AppShell({ children }: { children: ReactNode }) {
    const { user, userProfile, loading, logout } = useAuth();
    const pathname = usePathname();
    const router = useRouter();
  
    const [notificationCounts, setNotificationCounts] = useState({ pendingOrders: 0, upcomingMaintenance: 0, pendingRemisiones: 0, pendingViaticos: 0 });
    const [isNotifLoading, setIsNotifLoading] = useState(true);
    const [isProfileOpen, setIsProfileOpen] = useState(false);
    const [isChatOpen, setIsChatOpen] = useState(false);
    
    const publicRoutes = ['/login', '/signup', '/forgot-password'];
    const isPublicRoute = publicRoutes.includes(pathname);
    
    useEffect(() => {
        if (!loading && !user && !isPublicRoute) {
            router.replace('/login');
        }
    }, [user, loading, router, pathname, isPublicRoute]);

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
          setIsNotifLoading(false);
        };
        if(user) {
            fetchNotifications();
            const interval = setInterval(fetchNotifications, 60000); // Refresh every minute
            return () => clearInterval(interval);
        }
      }, [user]);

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
        <div className="layout-maestro">
            <aside className="sidebar-container hidden lg:flex">
                <SideNav />
            </aside>
            <main className="area-trabajo">
                <header className="top-bar bg-[var(--sidebar-background)] text-white">
                    <Sheet>
                        <SheetTrigger asChild>
                            <Button size="icon" variant="ghost" className="lg:hidden text-white hover:text-white hover:bg-white/10">
                                <MenuIcon className="h-6 w-6" />
                            </Button>
                        </SheetTrigger>
                        <SheetContent side="left" className="p-0 w-[260px] flex flex-col bg-[var(--sidebar-background)] border-r-0">
                           <SideNav />
                        </SheetContent>
                    </Sheet>
                     <div className="flex items-center gap-2">
                        <ThemeToggle />
                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="icon" className="relative h-10 w-10 text-white hover:text-white hover:bg-white/10">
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
                                 <Button variant="ghost" className="flex items-center gap-2 hover:bg-white/10 p-1 rounded-full text-white hover:text-white">
                                    <Avatar className="h-8 w-8">
                                        <AvatarImage src={userProfile?.photoURL || user?.photoURL || undefined} alt={user?.displayName || 'Avatar'} />
                                        <AvatarFallback>{getInitials(user?.displayName)}</AvatarFallback>
                                    </Avatar>
                                     <ChevronDown className="h-4 w-4" />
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
                <div id="workspace" className="flex-1 overflow-y-auto px-4 sm:px-6 md:px-8 pb-8">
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
