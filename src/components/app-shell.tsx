
"use client"

import * as React from "react"
import Link from "next/link"
import {
  ChevronLeft,
  ChevronRight,
  LogOut,
  PanelLeft,
  Settings,
  User,
  Bot,
  Bell,
  Search as SearchIcon
} from "lucide-react"

import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Input } from "@/components/ui/input"
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet"

import { Sidebar, SidebarContent, SidebarFooter, SidebarHeader, SidebarMenu, SidebarMenuItem, SidebarMenuSub, SidebarMenuSubButton, SidebarMenuSubItem, SidebarProvider } from "@/components/ui/sidebar"
import { SidebarMenuButton } from "@/components/ui/sidebar"

import { navConfig } from "@/lib/nav-config"
import Image from "next/image"
import { useAuth } from "@/hooks/use-auth"
import { usePathname, useRouter } from 'next/navigation';
import { FloatingChat } from './floating-chat'
import { useState, useCallback, useMemo, useEffect } from 'react'
import { Avatar, AvatarFallback, AvatarImage } from "./ui/avatar"

const NavLink = ({ item, searchTerm }: { item: any, searchTerm: string }) => {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);

  const checkActive = useCallback((currentItem: any, path: string): boolean => {
    if (currentItem.href && (path === currentItem.href || (currentItem.href !== '/' && path.startsWith(`${currentItem.href}`)))) {
        return true;
    }
    if (currentItem.subItems) {
        return currentItem.subItems.some((sub: any) => checkActive(sub, path));
    }
    return false;
  }, []);

  const hasSubItems = item.subItems && item.subItems.length > 0;
  const lowerCaseSearchTerm = searchTerm.toLowerCase();

  const doesItemMatchSearch = (item: any): boolean => {
    if (item.label.toLowerCase().includes(lowerCaseSearchTerm)) {
      return true;
    }
    if (hasSubItems) {
      return item.subItems.some(doesItemMatchSearch);
    }
    return false;
  };

  useEffect(() => {
    const isActive = checkActive(item, pathname);
    const matchesSearch = searchTerm.trim() !== '' && doesItemMatchSearch(item);
    if (isActive || matchesSearch) {
      setIsOpen(true);
    } else if (searchTerm.trim() === '') {
      // Si no está activo y la búsqueda está vacía, no lo colapses automáticamente
      // para permitir que el usuario controle el estado.
      // Si quieres que se colapsen al borrar la búsqueda, descomenta la siguiente línea:
      // setIsOpen(false);
    }
  }, [item, pathname, checkActive, searchTerm, doesItemMatchSearch]);
  
  if (searchTerm.trim() !== '' && !doesItemMatchSearch(item)) {
    return null;
  }

  if (hasSubItems) {
    return (
      <SidebarMenuSub open={isOpen} onOpenChange={setIsOpen}>
        <SidebarMenuSubButton isActive={checkActive(item, pathname)} className="text-sm font-medium">
          <item.icon className="h-5 w-5" />
          {item.label}
        </SidebarMenuSubButton>
        <SidebarMenuSubItem>
          {item.subItems.map((subItem: any, subIndex: number) => (
            <NavLink key={subIndex} item={subItem} searchTerm={searchTerm} />
          ))}
        </SidebarMenuSubItem>
      </SidebarMenuSub>
    );
  }

  return (
    <SidebarMenuItem asChild>
      <Link href={item.href || "#"} className="text-base">
        <SidebarMenuButton isActive={checkActive(item, pathname)} className="justify-start">
            {item.icon && <item.icon className="h-5 w-5" />}
            {item.label}
        </SidebarMenuButton>
      </Link>
    </SidebarMenuItem>
  );
};


export function AppShell({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  const getInitials = (name?: string | null): string => {
    if (!name) return 'U';
    return name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
  };

  const SidebarNavContent = () => (
    <>
       <SidebarHeader className="p-4 border-b border-sidebar-border/50">
           <div className="flex items-center gap-3">
              <Avatar className="h-12 w-12 border-2 border-primary">
                <AvatarImage src={user?.photoURL || undefined} />
                <AvatarFallback className="text-xl bg-primary/20 text-primary-foreground">{getInitials(user?.displayName)}</AvatarFallback>
              </Avatar>
              <div>
                <h2 className="font-semibold text-sm">{user?.displayName || 'Usuario'}</h2>
                <p className="text-xs text-muted-foreground">{user?.email}</p>
              </div>
          </div>
        </SidebarHeader>
         <div className="p-2 border-b border-sidebar-border/50">
          <div className="relative">
            <SearchIcon className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Buscar en el menú..."
              className="pl-8 h-9 bg-sidebar-accent border-sidebar-border focus:ring-sidebar-ring"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>
        <SidebarMenu className="flex-1">
          {navConfig.map((item, index) => (
            <NavLink key={index} item={item} searchTerm={searchTerm} />
          ))}
        </SidebarMenu>
        <SidebarFooter className="p-4 mt-auto border-t border-sidebar-border/50">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                 <Button variant="ghost" className="w-full justify-start gap-2">
                   <LogOut className="h-5 w-5" />
                   Cerrar Sesión
                 </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56 mb-2">
                <DropdownMenuLabel>¿Estás seguro?</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={logout} className="text-destructive focus:text-destructive">
                  <LogOut className="mr-2 h-4 w-4"/>
                  Confirmar Cierre de Sesión
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
        </SidebarFooter>
    </>
  );

  return (
    <SidebarProvider>
      <div className="flex min-h-screen w-full flex-col">
        <Sidebar>
          <SidebarContent>
            <SidebarNavContent />
          </SidebarContent>
        </Sidebar>

        <div className="flex flex-col sm:pl-[var(--sidebar-width)]">
           <header className="sticky top-0 z-30 flex h-16 items-center gap-4 border-b bg-background/95 backdrop-blur-sm px-4 sm:px-6">
            <Sheet>
              <SheetTrigger asChild>
                <Button size="icon" variant="outline" className="sm:hidden">
                  <PanelLeft className="h-5 w-5" />
                  <span className="sr-only">Toggle Menu</span>
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="sm:max-w-xs p-0 bg-sidebar text-sidebar-foreground border-sidebar-border">
                  <SidebarContent>
                    <SidebarNavContent />
                  </SidebarContent>
              </SheetContent>
            </Sheet>

            <Image src="https://i.ibb.co/LQrM2Th/image.png" alt="Mutual Ser Logo" width={40} height={40} className="hidden sm:block"/>
            <h1 className="text-lg font-semibold hidden sm:block">Gerencia de Tecnología</h1>

            <div className="relative ml-auto flex items-center gap-2">
                <Button variant="ghost" size="icon" className="rounded-full">
                    <Bell className="h-5 w-5" />
                    <span className="sr-only">Notificaciones</span>
                </Button>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                     <Button variant="ghost" className="relative h-10 w-10 rounded-full">
                        <Avatar className="h-9 w-9">
                            <AvatarImage src={user?.photoURL || undefined} />
                            <AvatarFallback>{getInitials(user?.displayName)}</AvatarFallback>
                        </Avatar>
                     </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-56 mt-2">
                    <DropdownMenuLabel>
                        <div className="flex flex-col space-y-1">
                            <p className="text-sm font-medium leading-none">{user?.displayName}</p>
                            <p className="text-xs leading-none text-muted-foreground">{user?.email}</p>
                        </div>
                    </DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem asChild><Link href="/perfil"><User className="mr-2 h-4 w-4"/>Perfil</Link></DropdownMenuItem>
                    <DropdownMenuItem asChild><Link href="#"><Settings className="mr-2 h-4 w-4"/>Configuración</Link></DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={logout} className="text-destructive focus:text-destructive"><LogOut className="mr-2 h-4 w-4"/>Cerrar Sesión</DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
            </div>
          </header>
          <main className="flex-1 p-4 sm:px-6">
            {children}
          </main>
        </div>
        <Button className="fixed bottom-6 right-6 h-14 w-14 rounded-full shadow-lg" onClick={() => setIsChatOpen(true)}>
            <Bot className="h-7 w-7"/>
        </Button>
        <FloatingChat isOpen={isChatOpen} onClose={() => setIsChatOpen(false)} />
      </div>
    </SidebarProvider>
  )
}
