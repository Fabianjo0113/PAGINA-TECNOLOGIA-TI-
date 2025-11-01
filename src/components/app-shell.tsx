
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

import {
  Sidebar,
  SidebarContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarTrigger,
} from "@/components/ui/sidebar"

import { navConfig } from "@/lib/nav-config"
import Image from "next/image"
import { useAuth } from "@/hooks/use-auth"
import { usePathname } from 'next/navigation';
import { FloatingChat } from './floating-chat'
import { useState } from 'react'

export function AppShell({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();
  const pathname = usePathname();
  const [isChatOpen, setIsChatOpen] = useState(false);

  const getBreadcrumbs = () => {
    const pathParts = pathname.split('/').filter(part => part);
    const breadcrumbs = [{ href: '/', label: 'Inicio' }];
    
    let currentPath = '';
    pathParts.forEach(part => {
        currentPath += `/${part}`;
        const navItem = findNavItem(navConfig, currentPath);
        if (navItem && navItem.href) {
            breadcrumbs.push({ href: navItem.href, label: navItem.label });
        } else if (!navItem) {
             breadcrumbs.push({ href: currentPath, label: part.charAt(0).toUpperCase() + part.slice(1).replace(/-/g, ' ') });
        }
    });

    return breadcrumbs;
  }
  
  const findNavItem = (items: any[], path: string): any => {
    for (const item of items) {
        if (item.href === path) {
            return item;
        }
        if (item.subItems) {
            const found = findNavItem(item.subItems, path);
            if (found) return found;
        }
    }
    return null;
  }
  
  const breadcrumbs = getBreadcrumbs();

  return (
    <div className="flex min-h-screen w-full flex-col bg-muted/40">
      <Sheet>
        <Sidebar>
            <SidebarHeader>
                <div className="flex items-center justify-center p-4">
                  <Image src="https://i.ibb.co/LQrM2Th/image.png" alt="Mutual Ser Logo" width={100} height={100} data-ai-hint="logo company" />
                </div>
            </SidebarHeader>
            <SidebarContent>
              <SidebarMenu>
                {navConfig.map((item, index) => (
                  <SidebarMenuItem key={index}>
                    {item.subItems ? (
                      <SidebarMenuSub>
                        <SidebarMenuSubButton>
                          <item.icon className="h-4 w-4" />
                          <span>{item.label}</span>
                        </SidebarMenuSubButton>
                        <SidebarMenuSubItem>
                          {item.subItems.map((subItem: any, subIndex: number) => (
                            <div key={subIndex}>
                              {subItem.subItems ? (
                                <SidebarMenuSub>
                                  <SidebarMenuSubButton size="sm">
                                      <subItem.icon className="h-4 w-4" />
                                      <span>{subItem.label}</span>
                                  </SidebarMenuSubButton>
                                  <SidebarMenuSubItem>
                                     {subItem.subItems.map((nestedItem: any, nestedIndex: number) => (
                                        <Link href={nestedItem.href} key={nestedIndex}>
                                            <SidebarMenuButton size="sm" variant="ghost" className="w-full justify-start" isActive={pathname === nestedItem.href}>
                                                <nestedItem.icon className="h-4 w-4" />
                                                <span>{nestedItem.label}</span>
                                            </SidebarMenuButton>
                                        </Link>
                                     ))}
                                  </SidebarMenuSubItem>
                                </SidebarMenuSub>
                              ) : (
                                <Link href={subItem.href}>
                                    <SidebarMenuButton size="sm" variant="ghost" className="w-full justify-start" isActive={pathname === subItem.href}>
                                        <subItem.icon className="h-4 w-4" />
                                        <span>{subItem.label}</span>
                                    </SidebarMenuButton>
                                </Link>
                              )}
                            </div>
                          ))}
                        </SidebarMenuSubItem>
                      </SidebarMenuSub>
                    ) : (
                      <Link href={item.href || '#'}>
                        <SidebarMenuButton isActive={pathname === item.href}>
                            <item.icon className="h-4 w-4" />
                            <span>{item.label}</span>
                        </SidebarMenuButton>
                      </Link>
                    )}
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarContent>
        </Sidebar>
      </Sheet>
      <div className="flex flex-col sm:gap-4 sm:py-4 sm:pl-14">
        <header className="sticky top-0 z-30 flex h-14 items-center gap-4 border-b bg-background px-4 sm:static sm:h-auto sm:border-0 sm:bg-transparent sm:px-6">
          <SheetTrigger asChild>
            <Button size="icon" variant="outline" className="sm:hidden">
              <PanelLeft className="h-5 w-5" />
              <span className="sr-only">Toggle Menu</span>
            </Button>
          </SheetTrigger>
          <Breadcrumb className="hidden md:flex">
             <BreadcrumbList>
               {breadcrumbs.map((crumb, index) => (
                 <React.Fragment key={index}>
                    <BreadcrumbItem>
                        <BreadcrumbLink asChild>
                            <Link href={crumb.href}>{crumb.label}</Link>
                        </BreadcrumbLink>
                    </BreadcrumbItem>
                    {index < breadcrumbs.length - 1 && <BreadcrumbSeparator />}
                 </React.Fragment>
               ))}
            </BreadcrumbList>
          </Breadcrumb>
          <div className="relative ml-auto flex-1 md:grow-0">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Search..."
              className="w-full rounded-lg bg-background pl-8 md:w-[200px] lg:w-[320px]"
            />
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
  )
}
