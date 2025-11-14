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
import { ProfileDialog } from './profile-dialog';
import { Dialog, DialogTrigger } from './ui/dialog'


const checkActive = (item: any, path: string): boolean => {
  if (item.href) {
    if (path === item.href) return true;
    if (item.href !== '/' && path.startsWith(item.href)) return true;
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
  siblings,
  searchTerm,
  openMenus,
  setOpenMenus,
  parentIsActive,
  userRole,
}: {
  item: any;
  siblings: any[];
  searchTerm: string;
  openMenus: string[];
  setOpenMenus: React.Dispatch<React.SetStateAction<string[]>>;
  parentIsActive: boolean;
  userRole: string | null;
}) => {
  const pathname = usePathname();
  const isActive = useMemo(() => checkActive(item, pathname), [item, pathname]);
  const hasSubItems = item.subItems && item.subItems.length > 0;
  const isSearchActive = searchTerm.trim() !== '';

  const hasPermission = !item.allowedRoles || (userRole && item.allowedRoles.includes(userRole));

  const isOpen = openMenus.includes(item.label);

  useEffect(() => {
    if (isActive && !isSearchActive) {
      if (!openMenus.includes(item.label)) {
        setOpenMenus(prev => [...prev, item.label]);
      }
    }
  }, [isActive, item.label, isSearchActive, setOpenMenus, openMenus]);

  useEffect(() => {
    if (isSearchActive) {
      const shouldOpen = doesItemMatchSearch(item, searchTerm);
      if (shouldOpen && !isOpen) {
        setOpenMenus(prev => [...prev, item.label]);
      }
    }
  }, [searchTerm, item, isSearchActive, setOpenMenus, isOpen]);


  const handleToggle = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    setOpenMenus(prev => {
        const isCurrentlyOpen = prev.includes(item.label);
        
        const newOpenMenus = prev.filter(menuLabel => !siblings.some(s => s.label === menuLabel));
        
        if (!isCurrentlyOpen) {
            newOpenMenus.push(item.label);
        }
        
        return newOpenMenus;
    });
  };

  if (!hasPermission || (isSearchActive && !doesItemMatchSearch(item, searchTerm))) {
    return null;
  }
  
  if (hasSubItems) {
    return (
      <SidebarMenuSub open={isOpen}>
        <SidebarMenuSubButton isActive={isActive && parentIsActive} className="text-xs font-medium" onClick={handleToggle}>
          <item.icon className="h-4 w-4" />
          {item.label}
        </SidebarMenuSubButton>
        <SidebarMenuSubItem>
          {item.subItems.map((subItem: any, subIndex: number) => (
            <NavLink 
              key={subIndex} 
              item={subItem}
              siblings={item.subItems} 
              searchTerm={searchTerm}
              openMenus={openMenus}
              setOpenMenus={setOpenMenus}
              parentIsActive={isActive}
              userRole={userRole}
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
            {item.icon && <item.icon className="h-4 w-4" />}
            {item.label}
        </SidebarMenuButton>
      </Link>
    </SidebarMenuItem>
  );
};


export function AppShell({ children }: { children: React.ReactNode }) {
  const { user, userProfile, logout } = useAuth();
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [openMenus, setOpenMenus] = useState<string[]>([]);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const userRole = userProfile?.role || 'usuario';


  const getInitials = (name?: string | null): string => {
    if (!name) return 'U';
    return name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
  };
  
  const SidebarNavContent = () => (
    <>
       <SidebarHeader className="p-4 border-b border-sidebar-border/50">
           <div className="flex items-center gap-3">
              <Avatar className="h-10 w-10 border-2 border-primary">
                <AvatarImage src={user?.photoURL || undefined} />
                <AvatarFallback className="text-base bg-primary/20 text-primary-foreground">{getInitials(user?.displayName)}</AvatarFallback>
              </Avatar>
              <div>
                <h2 className="font-semibold text-sm">{user?.displayName || 'Usuario'}</h2>
                <p className="text-xs text-muted-foreground capitalize">{userRole.replace(/_/g, ' ')}</p>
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
            <NavLink key={index} item={item} siblings={navConfig} searchTerm={searchTerm} openMenus={openMenus} setOpenMenus={setOpenMenus} parentIsActive={true} userRole={userRole} />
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
           <header className="sticky top-0 z-30 flex h-14 items-center gap-4 border-b bg-sidebar border-sidebar-border text-sidebar-foreground px-4 sm:px-6">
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
                    width={120}
                    height={32}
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
                <Dialog open={isProfileOpen} onOpenChange={setIsProfileOpen}>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                       <Button variant="ghost" className="relative h-9 w-9 rounded-full">
                          <Avatar className="h-8 w-8">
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
                        <DialogTrigger asChild>
                          <DropdownMenuItem onSelect={(e) => e.preventDefault()}>
                            <User className="mr-2 h-4 w-4"/>Perfil
                          </DropdownMenuItem>
                        </DialogTrigger>
                      <DropdownMenuItem asChild><Link href="#"><Settings className="mr-2 h-4 w-4"/>Configuración</Link></DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem onClick={logout} className="text-destructive focus:text-destructive"><LogOut className="mr-2 h-4 w-4"/>Cerrar Sesión</DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                  {userProfile && <ProfileDialog user={userProfile} onClose={() => setIsProfileOpen(false)} />}
                </Dialog>
            </div>
          </header>
          <main className="flex-1 p-4 sm:p-6">
            {children}
          </main>
        </div>
        <Button className="fixed bottom-6 right-6 h-12 w-12 rounded-full shadow-lg" onClick={() => setIsChatOpen(true)}>
            <Bot className="h-6 w-6"/>
        </Button>
        <FloatingChat isOpen={isChatOpen} onClose={() => setIsChatOpen(false)} />
      </div>
    </SidebarProvider>
  )
}
