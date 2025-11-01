
"use client"

import * as React from "react"
import Link from "next/link"
import {
  ChevronLeft,
  ChevronRight,
  Copy,
  CreditCard,
  File,
  Home,
  LineChart,
  ListFilter,
  MoreVertical,
  Package,
  Package2,
  PanelLeft,
  Search,
  Settings,
  ShoppingCart,
  Truck,
  Users2,
  Bot,
} from "lucide-react"

import { Badge } from "@/components/ui/badge"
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
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Input } from "@/components/ui/input"
import {
  Pagination,
  PaginationContent,
  PaginationItem,
} from "@/components/ui/pagination"

import { Progress } from "@/components/ui/progress"
import { Separator } from "@/components/ui/separator"
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
  TooltipProvider
} from "@/components/ui/tooltip"

import { SidebarProvider, Sidebar, SidebarTrigger, SidebarContent, SidebarMenu, SidebarMenuItem, SidebarMenuSub, SidebarMenuSubButton, SidebarMenuSubItem, SidebarMenuButton } from "@/components/ui/sidebar"

import { navConfig } from "@/lib/nav-config"
import Image from "next/image"
import { useAuth } from "@/hooks/use-auth"
import { usePathname } from 'next/navigation';
import { FloatingChat } from './floating-chat'
import { useState } from 'react'

const NavLink = ({ item, isMobile = false }: { item: any, isMobile?: boolean }) => {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = React.useState(false);

  const checkActive = React.useCallback((item: any): boolean => {
    if (item.href && item.href === pathname) {
      return true;
    }
    if (item.subItems) {
      return item.subItems.some(checkActive);
    }
    return false;
  }, [pathname]);
  
  const isActive = checkActive(item);

  React.useEffect(() => {
    if (isActive) {
      setIsOpen(true);
    }
  }, [isActive]);

  const hasSubItems = item.subItems && item.subItems.length > 0;

  const handleSubMenuToggle = () => {
    setIsOpen(!isOpen);
  };

  if (hasSubItems) {
    return (
      <SidebarMenuSub open={isOpen} onOpenChange={setIsOpen}>
        <SidebarMenuSubButton isActive={isActive} className="text-base" onClick={handleSubMenuToggle}>
          <item.icon className="h-5 w-5" />
          {item.label}
        </SidebarMenuSubButton>
        <SidebarMenuSubItem>
          {item.subItems.map((subItem: any, subIndex: number) => (
            <NavLink key={subIndex} item={subItem} isMobile={isMobile} />
          ))}
        </SidebarMenuSubItem>
      </SidebarMenuSub>
    );
  }

  return (
    <SidebarMenuItem asChild>
      <Link href={item.href || "#"} className="text-base">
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
  const pathname = usePathname();
  const [isChatOpen, setIsChatOpen] = useState(false);

  const getBreadcrumbs = React.useCallback(() => {
    const breadcrumbs: { href: string; label: string }[] = [];
    const pathParts = pathname.split('/').filter(part => part);

    const findPath = (items: any[], currentPath: string, parts: string[], depth: number): boolean => {
        if (depth >= parts.length) return false;

        const part = parts[depth];
        const newPath = `${currentPath}/${part}`;
        
        for (const item of items) {
            // Check if href matches
            const itemPathParts = item.href?.split('/').filter(Boolean) || [];
            if (item.href === newPath || (item.href && itemPathParts.join('/') === parts.slice(0, depth + 1).join('/'))) {
                breadcrumbs.push({ href: item.href, label: item.label });
                if (item.subItems) {
                    findPath(item.subItems, newPath, parts, depth + 1);
                }
                return true;
            }
             // If no href match, check sub-items recursively
            if (item.subItems) {
                if (findPath(item.subItems, currentPath, parts, depth)) {
                     // If a path is found in sub-items, we add the current parent
                     if (!breadcrumbs.some(b => b.label === item.label)) {
                        breadcrumbs.unshift({ href: item.href || '#', label: item.label });
                     }
                    return true;
                }
            }
        }
        return false;
    }
    
    // Start with a base breadcrumb
    breadcrumbs.push({ href: '/', label: 'Inicio' });
    
    findPath(navConfig, '', pathParts, 0);

    // If only 'Inicio' is present and path is not '/', try to find a direct match
    if (breadcrumbs.length === 1 && pathname !== '/') {
        const findNavItem = (items: any[], path: string): any => {
            for (const item of items) {
                if (item.href === path) return item;
                if (item.subItems) {
                    const found = findNavItem(item.subItems, path);
                    if (found) return found;
                }
            }
            return null;
        };
        const directMatch = findNavItem(navConfig, pathname);
        if (directMatch) {
            // Reconstruct path if needed, this is a simplified version
             breadcrumbs.push({ href: directMatch.href, label: directMatch.label });
        }
    }


    // Remove duplicate breadcrumbs
    const uniqueBreadcrumbs = breadcrumbs.reduce((acc, current) => {
        if (!acc.find(item => item.href === current.href)) {
            acc.push(current);
        }
        return acc;
    }, [] as { href: string; label: string }[]);

    return uniqueBreadcrumbs;

}, [pathname]);

  
  const breadcrumbs = getBreadcrumbs();

  return (
    <SidebarProvider>
      <div className="flex min-h-screen w-full flex-col bg-muted/40">
        <Sidebar>
          <SidebarContent>
            <SidebarMenu>
              {navConfig.map((item, index) => (
                <NavLink key={index} item={item} />
              ))}
            </SidebarMenu>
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
                      <NavLink key={index} item={item} isMobile={true}/>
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
                        {index === breadcrumbs.length - 1 ? (
                          <BreadcrumbPage>{crumb.label}</BreadcrumbPage>
                        ) : (
                          <BreadcrumbLink asChild>
                              <Link href={crumb.href}>{crumb.label}</Link>
                          </BreadcrumbLink>
                        )}
                      </BreadcrumbItem>
                   </React.Fragment>
                 ))}
              </BreadcrumbList>
            </Breadcrumb>
            <div className="relative ml-auto flex-1 md:grow-0">
            </div>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="outline"
                  size="icon"
                  className="overflow-hidden rounded-full"
                >
                  <Image
                    src={user?.photoURL || "https://i.ibb.co/LQrM2Th/image.png"}
                    width={36}
                    height={36}
                    alt="Avatar"
                    className="overflow-hidden rounded-full"
                  />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuLabel>Mi Cuenta</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild><Link href="/perfil">Perfil</Link></DropdownMenuItem>
                <DropdownMenuItem>Soporte</DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={logout}>Cerrar Sesión</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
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
