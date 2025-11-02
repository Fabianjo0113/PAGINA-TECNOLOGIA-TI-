
"use client"

import * as React from "react"
import Link from "next/link"
import {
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
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet"

import { Sidebar, SidebarContent, SidebarHeader, SidebarMenu, SidebarMenuItem, SidebarMenuSub, SidebarMenuSubButton, SidebarMenuSubItem, SidebarProvider } from "@/components/ui/sidebar"
import { SidebarMenuButton } from "@/components/ui/sidebar"

import { navConfig } from "@/lib/nav-config"
import Image from "next/image"
import { useAuth } from "@/hooks/use-auth"
import { usePathname, useRouter } from 'next/navigation';
import { FloatingChat } from './floating-chat'
import { useState, useCallback, useMemo, useEffect } from 'react'
import { Avatar, AvatarFallback, AvatarImage } from "./ui/avatar"
import { ThemeToggle } from "./theme-toggle"

const checkActive = (item: any, path: string): boolean => {
  if (item.href && (path === item.href || (item.href !== '/' && path.startsWith(`${item.href}`)))) {
      return true;
  }
  if (item.subItems) {
      return item.subItems.some((sub: any) => checkActive(sub, path));
  }
  return false;
};

const doesItemMatchSearch = (currentItem: any, term: string): boolean => {
  const lowerCaseTerm = term.toLowerCase();
  if (currentItem.label.toLowerCase().includes(lowerCaseTerm)) {
    return true;
  }
  if (currentItem.subItems) {
    return currentItem.subItems.some((sub: any) => doesItemMatchSearch(sub, term));
  }
  return false;
};

const NavLink = ({ 
  item,
  parent,
  searchTerm, 
  openMenus, 
  setOpenMenus, 
  level = 0
}: { 
  item: any,
  parent: any,
  searchTerm: string, 
  openMenus: string[], 
  setOpenMenus: React.Dispatch<React.SetStateAction<string[]>>,
  level?: number
}) => {
  const pathname = usePathname();
  const isActive = useMemo(() => checkActive(item, pathname), [item, pathname]);
  const hasSubItems = item.subItems && item.subItems.length > 0;
  const isSearchActive = searchTerm.trim() !== '';

  const isOpen = openMenus.includes(item.label);
  
  useEffect(() => {
    if (isActive && !isSearchActive) {
      if (!openMenus.includes(item.label)) {
        setOpenMenus(prev => {
          let newMenus = [...prev];
          if(parent && parent.subItems) {
              const siblings = parent.subItems.map((i: any) => i.label);
              newMenus = newMenus.filter((m: string) => !siblings.includes(m) || m === item.label);
          }
           if (level === 0) {
                newMenus = [item.label];
            } else {
                if (!newMenus.includes(item.label)) {
                    newMenus.push(item.label);
                }
            }
          return newMenus;
        });
      }
    }
    
    if (isSearchActive && doesItemMatchSearch(item, searchTerm) && !openMenus.includes(item.label)) {
        setOpenMenus(prev => [...prev, item.label]);
    }

  }, [isActive, item.label, setOpenMenus, level, isSearchActive, searchTerm, openMenus, parent]);

  const handleToggle = () => {
    setOpenMenus(prev => {
      const isOpen = prev.includes(item.label);
      let newMenus = [...prev];
      
      // Close sibling menus at the same level
      if (parent && parent.subItems) {
        const siblings = parent.subItems.map((i: any) => i.label);
        newMenus = newMenus.filter(m => !siblings.includes(m));
      }
      
      if (level === 0) {
          return isOpen ? [] : [item.label];
      }

      if (!isOpen) {
        newMenus.push(item.label);
      }
      
      return newMenus;
    });
  };

  if (isSearchActive && !doesItemMatchSearch(item, searchTerm)) {
    return null;
  }
  
  if (hasSubItems) {
    return (
      <SidebarMenuSub open={isOpen} onOpenChange={handleToggle}>
        <SidebarMenuSubButton isActive={isActive} className="text-xs font-medium">
          <item.icon className="h-5 w-5" />
          {item.label}
        </SidebarMenuSubButton>
        <SidebarMenuSubItem>
          {item.subItems.map((subItem: any, subIndex: number) => (
            <NavLink 
              key={subIndex} 
              item={subItem}
              parent={item}
              searchTerm={searchTerm}
              openMenus={openMenus}
              setOpenMenus={setOpenMenus}
              level={level + 1}
            />
          ))}
        </SidebarMenuSubItem>
      </SidebarMenuSub>
    );
  }

  return (
    <SidebarMenuItem asChild>
      <Link href={item.href || "#"} className="text-xs">
        <SidebarMenuButton isActive={isActive} className="justify-start">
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
  const [openMenus, setOpenMenus] = useState<string[]>([]);

  const getInitials = (name?: string | null): string => {
    if (!name) return 'U';
    return name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
  };
  
  const navTree = { subItems: navConfig };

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
           <div className="relative pt-2">
            <SearchIcon className="absolute left-2 top-[1.1rem] h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Buscar en el menú..."
              className="pl-8 h-9 bg-sidebar-accent border-sidebar-border focus:ring-sidebar-ring"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </SidebarHeader>
        <SidebarMenu>
          {navConfig.map((item, index) => (
            <NavLink key={index} item={item} parent={navTree} searchTerm={searchTerm} openMenus={openMenus} setOpenMenus={setOpenMenus} />
          ))}
        </SidebarMenu>
         <div className="p-4 mt-auto border-t border-sidebar-border/50">
            <Image src="https://i.ibb.co/G4j2bVB5/logo-mutualser-lineal.png" alt="Mutual Ser Logo" width={150} height={40} className="mx-auto" data-ai-hint="logo company" />
        </div>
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
           <header className="sticky top-0 z-30 flex h-16 items-center gap-4 border-b bg-sidebar border-sidebar-border text-sidebar-foreground px-4 sm:px-6">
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

            <Link href="/" className="hidden sm:block">
                <Image
                    src="https://i.ibb.co/4wfyS71N/Recurso-6.png"
                    width={150}
                    height={40}
                    alt="Mutual SER"
                    className="object-contain"
                />
            </Link>


            <div className="relative ml-auto flex items-center gap-2">
                <ThemeToggle />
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

    