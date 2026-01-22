
"use client";

import React, { useState, useEffect } from 'react';
import { Button } from "@/components/ui/button";
import { useAuth } from '@/hooks/use-auth';
import { LogOut, Bell, Search, Menu, Moon, Sun, User, ShoppingCart, Wrench, Plane, Languages, Truck } from 'lucide-react';
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuSub, DropdownMenuSubTrigger, DropdownMenuSubContent, DropdownMenuPortal, DropdownMenuRadioGroup, DropdownMenuRadioItem } from '@/components/ui/dropdown-menu';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Sheet, SheetTrigger, SheetContent } from '@/components/ui/sheet';
import { SideNav } from './side-nav';
import { ThemeToggle } from '../theme-toggle';
import Link from 'next/link';
import { getPendingOrdersCount, getUpcomingMaintenanceCount, getPendingRemisionesCount, getPendingViaticosCount } from '@/lib/actions/notifications';
import { useLanguage } from '@/context/language-context';
import { useRouter } from 'next/navigation';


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


export function TopBar({ onProfileClick }: { onProfileClick: () => void }) {
    const { user, userProfile, logout } = useAuth();
    const { language, setLanguage, t } = useLanguage();
    const [notificationCounts, setNotificationCounts] = useState({ pendingOrders: 0, upcomingMaintenance: 0, pendingRemisiones: 0, pendingViaticos: 0 });
    const [isNotifLoading, setIsNotifLoading] = useState(true);
    const router = useRouter();
    const [searchTerm, setSearchTerm] = useState('');

    const displayName = userProfile?.displayName || user?.displayName || user?.email || 'Usuario';
    
    // Correctly determine the role display
    let roleDisplay = 'usuario';
    if (user?.email === 'soporteti.mutualser@gmail.com') {
      roleDisplay = 'admin';
    } else if (userProfile?.role) {
      roleDisplay = Array.isArray(userProfile.role) ? userProfile.role.join(', ') : userProfile.role;
    }


    const handleSearch = (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (searchTerm.trim()) {
            router.push(`/inventario?search=${encodeURIComponent(searchTerm.trim())}`);
        }
    };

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

    const totalNotifications = Object.values(notificationCounts).reduce((a, b) => a + b, 0);

  return (
    <header className="sticky top-0 z-30 flex h-16 w-full items-center justify-between bg-[var(--sidebar-background)] px-4 sm:px-6 text-primary-foreground">
      
      {/* --- LADO IZQUIERDO --- */}
      <div className="flex items-center gap-4">
        {/* Botón para abrir menú en móvil */}
        <Sheet>
            <SheetTrigger asChild>
                <Button size="icon" variant="ghost" className="lg:hidden text-primary-foreground hover:bg-white/10 hover:text-primary-foreground">
                    <Menu size={20} />
                </Button>
            </SheetTrigger>
            <SheetContent side="left" className="p-0 w-[260px] flex flex-col bg-[var(--sidebar-background)] border-r-0">
                <SideNav />
            </SheetContent>
        </Sheet>

        {/* Barra de Búsqueda Global */}
        <form onSubmit={handleSearch} className="hidden md:flex items-center gap-2 rounded-full bg-white/5 px-4 py-2 border border-white/10 focus-within:border-blue-300 focus-within:ring-2 focus-within:ring-blue-300/20 transition-all">
          <Search size={18} className="text-gray-400" />
          <input 
            type="text" 
            placeholder={t('search_placeholder')}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="bg-transparent text-sm text-white outline-none placeholder:text-gray-400 w-64"
          />
        </form>
      </div>

      {/* --- LADO DERECHO --- */}
      <div className="flex items-center gap-2 sm:gap-4">

        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="relative h-10 w-10 text-primary-foreground hover:bg-white/10 hover:text-primary-foreground">
                    <Bell size={20} />
                    {totalNotifications > 0 &&
                        <Badge variant="destructive" className="absolute top-1.5 right-1.5 h-5 w-5 justify-center p-0 text-[10px]">
                            {totalNotifications}
                        </Badge>
                    }
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-80">
                <DropdownMenuLabel>{t('notifications')}</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <NotificationItem href="/admin/elab/orders" icon={ShoppingCart} text={t('pending_orders')} count={notificationCounts.pendingOrders} />
                <NotificationItem href="/inventario" icon={Wrench} text={t('upcoming_maintenance')} count={notificationCounts.upcomingMaintenance} />
                <NotificationItem href="/remisiones/gestion" icon={Truck} text={t('pending_remissions')} count={notificationCounts.pendingRemisiones} />
                <NotificationItem href="/financiera/viaticos/gestion" icon={Plane} text={t('pending_viatics')} count={notificationCounts.pendingViaticos} />
            </DropdownMenuContent>
        </DropdownMenu>

        <div className="h-6 w-px bg-white/20 mx-1"></div>

        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                 <button className="flex items-center gap-3 cursor-pointer hover:bg-white/10 p-1 pr-2 rounded-full transition-colors">
                    <Avatar className="h-9 w-9">
                        <AvatarImage src={userProfile?.photoURL || user?.photoURL || undefined} alt={displayName || 'Avatar'} />
                        <AvatarFallback>{getInitials(displayName)}</AvatarFallback>
                    </Avatar>
                    <div className="hidden flex-col md:flex items-start">
                        <span className="text-sm font-semibold text-primary-foreground">{displayName}</span>
                        <span className="text-xs text-gray-300 capitalize">{roleDisplay}</span>
                    </div>
                 </button>
            </DropdownMenuTrigger>
             <DropdownMenuContent align="end">
                <DropdownMenuLabel>{t('my_account')}</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={onProfileClick} className="cursor-pointer"><User className="mr-2 h-4 w-4"/> {t('profile')}</DropdownMenuItem>
                 <DropdownMenuSub>
                  <DropdownMenuSubTrigger>
                    <Languages className="mr-2 h-4 w-4" />
                    <span>{t('language')}</span>
                  </DropdownMenuSubTrigger>
                  <DropdownMenuPortal>
                    <DropdownMenuSubContent>
                      <DropdownMenuRadioGroup value={language} onValueChange={(value) => setLanguage(value as 'es' | 'en')}>
                        <DropdownMenuRadioItem value="es">{t('spanish')}</DropdownMenuRadioItem>
                        <DropdownMenuRadioItem value="en">{t('english')}</DropdownMenuRadioItem>
                      </DropdownMenuRadioGroup>
                    </DropdownMenuSubContent>
                  </DropdownMenuPortal>
                </DropdownMenuSub>
                <DropdownMenuSub>
                    <DropdownMenuSubTrigger>
                        <Sun className="h-4 w-4 mr-2 rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
                        <Moon className="absolute h-4 w-4 mr-2 rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
                        <span>{t('theme')}</span>
                    </DropdownMenuSubTrigger>
                     <DropdownMenuPortal>
                        <DropdownMenuSubContent>
                           <ThemeToggle />
                        </DropdownMenuSubContent>
                    </DropdownMenuPortal>
                </DropdownMenuSub>
            </DropdownMenuContent>
        </DropdownMenu>
        <Button variant="ghost" onClick={() => logout()} className="hidden sm:flex items-center gap-2 text-primary-foreground hover:bg-white/10 hover:text-primary-foreground" title="Cerrar Sesión">
          <LogOut size={16} />
          <span>Salir</span>
        </Button>
      </div>

    </header>
  );
}
