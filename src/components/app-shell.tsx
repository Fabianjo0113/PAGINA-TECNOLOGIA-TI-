
"use client"

import * as React from "react"
import Link from "next/link"
import {
  ChevronLeft,
  ChevronRight,
  LogOut,
  PanelLeft,
  Search,
  Settings,
  User,
  Bot,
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

import { Sidebar, SidebarContent, SidebarHeader, SidebarMenu, SidebarMenuItem, SidebarMenuSub, SidebarMenuSubButton, SidebarMenuSubItem, SidebarProvider } from "@/components/ui/sidebar"

import { navConfig } from "@/lib/nav-config"
import Image from "next/image"
import { useAuth } from "@/hooks/use-auth"
import { usePathname } from 'next/navigation';
import { FloatingChat } from './floating-chat'
import { useState, useCallback, useMemo, useEffect } from 'react'
import { Avatar, AvatarFallback, AvatarImage } from "./ui/avatar"

const NavLink = ({ item }: { item: any }) => {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);

  const checkActive = useCallback((currentItem: any, path: string): boolean => {
    if (currentItem.href && (path === currentItem.href || path.startsWith(`${currentItem.href}/`))) {
      return true;
    }
    if (currentItem.subItems) {
      return currentItem.subItems.some((sub: any) => checkActive(sub, path));
    }
    return false;
  }, []);

  const isActive = useMemo(() => checkActive(item, pathname), [item, pathname, checkActive]);

  useEffect(() => {
    if (isActive) {
      setIsOpen(true);
    }
  }, [isActive]);
  

  const hasSubItems = item.subItems && item.subItems.length > 0;

  if (hasSubItems) {
    return (
      <SidebarMenuSub open={isOpen} onOpenChange={setIsOpen}>
        <SidebarMenuSubButton isActive={isActive} className="text-sm font-medium">
          <item.icon className="h-5 w-5" />
          {item.label}
        </SidebarMenuSubButton>
        <SidebarMenuSubItem>
          {item.subItems.map((subItem: any, subIndex: number) => (
            <NavLink key={subIndex} item={subItem} />
          ))}
        </SidebarMenuSubItem>
      </SidebarMenuSub>
    );
  }

  return (
    <SidebarMenuItem asChild>
      <Link href={item.href || "#"} className="text-sm font-normal">
        <Button
          variant="ghost"
          size="sm"
          className={`w-full justify-start gap-2 ${isActive ? 'bg-sidebar-accent text-sidebar-accent-foreground' : ''}`}
        >
          {item.icon && <item.icon className="h-4 w-4" />}
          {item.label}
        </Button>
      </Link>
    </SidebarMenuItem>
  );
};


export function AppShell({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();
  const pathname = usePathname();
  const [isChatOpen, setIsChatOpen] = useState(false);

  const getBreadcrumbs = React.useCallback(() => {
    const breadcrumbs: { href: string; label: string }[] = [];
    const pathParts = pathname.split('/').filter(part => part);

    const findPath = (items: any[], currentPath: string, parts: string[], depth: number, parentCrumbs: { href: string; label: string }[]): boolean => {
        if (depth >= parts.length) return false;

        for (const item of items) {
            const newCrumbs = [...parentCrumbs, { href: item.href || '#', label: item.label }];
            const itemPath = item.href?.split('/').filter(Boolean).join('/');
            const currentPathToMatch = parts.slice(0, depth + 1).join('/');

            if (itemPath === currentPathToMatch) {
                breadcrumbs.push(...newCrumbs);
                return true;
            }

            if (item.subItems) {
                if (findPath(item.subItems, `${currentPath}/${item.label.toLowerCase()}`, parts, depth, newCrumbs)) {
                    return true;
                }
            }
        }
        return false;
    }

    if (pathname === '/') {
        return [{ href: '/', label: 'Inicio' }];
    }
    
    findPath(navConfig, '', pathParts, 0, []);

    // Deduplicate and ensure 'Inicio' is always first if not already there
    const uniqueBreadcrumbs = breadcrumbs.reduce((acc, current) => {
        if (!acc.find(item => item.href === current.href)) {
            acc.push(current);
        }
        return acc;
    }, [] as { href: string; label: string }[]);
    
    if (uniqueBreadcrumbs.length === 0 && pathParts.length > 0) {
        // Fallback for dynamic routes like /actas/[id]
        const parentPath = `/${pathParts[0]}`;
        const parentItem = navConfig.flatMap(i => i.subItems || []).flatMap(i => i.subItems || []).find(i => i.href?.startsWith(parentPath));
        if(parentItem) {
             return [{ href: '/', label: 'Inicio' }, { href: parentItem.href!, label: parentItem.label }, { href: pathname, label: pathParts[pathParts.length - 1] }];
        }
    }

    if(uniqueBreadcrumbs[0]?.href !== '/') {
        uniqueBreadcrumbs.unshift({ href: '/', label: 'Inicio' });
    }

    return uniqueBreadcrumbs;

  }, [pathname]);

  const breadcrumbs = getBreadcrumbs();
  
  const getInitials = (name?: string | null): string => {
    if (!name) return 'U';
    return name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
  };

  return (
    <SidebarProvider>
      <div className="flex min-h-screen w-full flex-col bg-muted/40">
        <Sidebar>
          <SidebarContent>
            <SidebarHeader className="p-4 border-b border-sidebar-border">
                <Link href="/" className="flex items-center gap-2 font-semibold">
                    <Image src="https://i.ibb.co/LQrM2Th/image.png" alt="Mutual Ser Logo" width={40} height={40} />
                    <span className="text-lg">Portal de Soporte</span>
                </Link>
            </SidebarHeader>
            <SidebarMenu>
              {navConfig.map((item, index) => (
                <NavLink key={index} item={item} />
              ))}
            </SidebarMenu>
             <div className="mt-auto p-4 border-t border-sidebar-border space-y-2">
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" className="w-full justify-start gap-2">
                      <Avatar className="h-8 w-8">
                        <AvatarImage src={user?.photoURL || undefined} />
                        <AvatarFallback>{getInitials(user?.displayName)}</AvatarFallback>
                      </Avatar>
                      <div className="flex flex-col items-start text-left">
                        <span className="text-sm font-medium truncate">{user?.displayName || 'Usuario'}</span>
                        <span className="text-xs text-muted-foreground truncate">{user?.email}</span>
                      </div>
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-56 mb-2">
                    <DropdownMenuLabel>Mi Cuenta</DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem asChild><Link href="/perfil"><User className="mr-2 h-4 w-4"/>Perfil</Link></DropdownMenuItem>
                    <DropdownMenuItem asChild><Link href="#"><Settings className="mr-2 h-4 w-4"/>Configuración</Link></DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={logout} className="text-destructive focus:text-destructive"><LogOut className="mr-2 h-4 w-4"/>Cerrar Sesión</DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
            </div>
          </SidebarContent>
        </Sidebar>
        <div className="flex flex-col sm:gap-4 sm:py-4 sm:pl-14">
          <header className="sticky top-0 z-30 flex h-14 items-center gap-4 border-b bg-background px-4 sm:static sm:h-auto sm:border-0 sm:bg-transparent sm:px-6">
            <Sheet>
              <SheetTrigger asChild>
                <Button size="icon" variant="outline" className="sm:hidden">
                  <PanelLeft className="h-5 w-5" />
                  <span className="sr-only">Toggle Menu</span>
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="sm:max-w-xs">
                 <nav className="grid gap-6 text-lg font-medium">
                    <Link
                      href="#"
                      className="group flex h-10 w-10 shrink-0 items-center justify-center gap-2 rounded-full bg-primary text-lg font-semibold text-primary-foreground md:text-base"
                    >
                      <Image src="https://i.ibb.co/LQrM2Th/image.png" alt="Mutual Ser Logo" width={40} height={40} />
                      <span className="sr-only">Mutual Ser</span>
                    </Link>
                    {navConfig.map((item, index) => (
                      <NavLink key={index} item={item}/>
                    ))}
                  </nav>
              </SheetContent>
            </Sheet>
            <Breadcrumb className="hidden md:flex">
               <BreadcrumbList>
                 {breadcrumbs.map((crumb, index) => (
                   <React.Fragment key={index}>
                      {index > 0 && <BreadcrumbSeparator />}
                      <BreadcrumbItem>
                        <BreadcrumbLink asChild>
                            <Link href={crumb.href} className={index === breadcrumbs.length - 1 ? "text-foreground" : ""}>
                                {crumb.label}
                            </Link>
                        </BreadcrumbLink>
                      </BreadcrumbItem>
                   </React.Fragment>
                 ))}
              </BreadcrumbList>
            </Breadcrumb>
            <div className="relative ml-auto flex-1 md:grow-0">
            </div>
            {/* User Dropdown moved to sidebar footer for desktop */}
          </header>
          <main className="flex-1 p-4 sm:px-6 sm:py-0">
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
