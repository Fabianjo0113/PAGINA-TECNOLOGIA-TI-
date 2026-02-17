
"use client";

import React, { useCallback } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import Image from 'next/image';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion"
import { navConfig } from '@/lib/nav-config';
import { useAuth } from '@/hooks/use-auth';

// Helper to check for active child links recursively
const isChildActive = (items: any[], pathname: string): boolean => {
  return items.some(item => {
    if (item.href === pathname) {
      return true;
    }
    if (item.subItems) {
      return isChildActive(item.subItems, pathname);
    }
    return false;
  });
};

const NavItem = ({ item, pathname, level = 0 }: { item: any, pathname: string, level?: number }) => {
    const { userPermissions } = useAuth();
    
    const hasPermission = useCallback((permissionId?: string): boolean => {
        if (!permissionId) return true; // Items without a permission are public
        if (userPermissions.has('*')) return true; // Admin has all permissions
        return userPermissions.has(permissionId);
    }, [userPermissions]);

    const hasVisibleChildren = useCallback((items: any[]): boolean => {
        if (!items) return false;
        return items.some(child => {
            // A child is visible if it has permission AND a link
            if (child.href && hasPermission(child.permissions)) {
                return true;
            }
            // Or if it's a group that has visible children of its own
            if (child.subItems) {
                return hasVisibleChildren(child.subItems);
            }
            return false;
        });
    }, [hasPermission]);

    const isGroup = item.subItems && item.subItems.length > 0;
    
    // Determine if this specific group header item should be rendered.
    // It should be rendered if it's a direct link with permission OR it's a group with visible children.
    const canRenderGroup = (item.href && hasPermission(item.permissions)) || (isGroup && hasVisibleChildren(item.subItems));

    if (!canRenderGroup) {
      return null;
    }

    if (isGroup) {
        const Icon = item.icon;
        const hasActiveChild = isChildActive(item.subItems, pathname);

        return (
            <AccordionItem value={item.label} className="border-b-0">
                <AccordionTrigger className={cn(
                    "flex items-center gap-3 px-4 py-3 hover:bg-white/10 rounded-xl transition-all text-sm font-medium text-left hover:no-underline",
                    hasActiveChild && "bg-white/10"
                )}>
                    {Icon && <Icon className="h-5 w-5" />}
                    <span className="flex-1">{item.label}</span>
                </AccordionTrigger>
                <AccordionContent className="pl-6 pt-1 pb-0">
                     <div className="flex flex-col space-y-1">
                        {item.subItems.map((subItem: any, index: number) => (
                           <NavItem key={`${subItem.label}-${index}`} item={subItem} pathname={pathname} level={level + 1} />
                        ))}
                    </div>
                </AccordionContent>
            </AccordionItem>
        );
    }

    // This handles direct links in the main navigation (not in sub-groups)
    if (item.href && hasPermission(item.permissions)) {
        const Icon = item.icon;
        const isActive = pathname === item.href;
        
        return (
            <Link
                href={item.href}
                className={cn(
                    "flex items-center gap-3 px-4 py-3 hover:bg-white/10 rounded-xl transition-all text-sm",
                    isActive && "bg-[#1FAAFF] text-white font-semibold shadow-inner",
                )}
            >
                {Icon && <Icon className="h-5 w-5" />}
                <span className="font-medium">{item.label}</span>
            </Link>
        );
    }

    return null;
};

export function SideNavContent() {
    const pathname = usePathname();
    const [defaultOpen, setDefaultOpen] = React.useState<string[]>([]);

    React.useEffect(() => {
        const openGroups: string[] = [];
        const findOpen = (items: any[], parentLabel = '') => {
            items.forEach(item => {
                const currentLabel = parentLabel ? `${parentLabel}-${item.label}` : item.label;
                if (item.subItems) {
                    if (isChildActive(item.subItems, pathname)) {
                        openGroups.push(item.label);
                    }
                    findOpen(item.subItems, currentLabel);
                }
            })
        }
        findOpen(navConfig);
        setDefaultOpen(openGroups);
    }, [pathname]);

    return (
        <div className="flex flex-col h-full">
            <div className="p-6 flex flex-col items-center border-b border-white/10">
                <Image src="https://i.ibb.co/VWKHwtkh/logo-mutualser.png" alt="Mutual SER Logo" width={96} height={26} />
                <span className="mt-2 font-semibold text-white/90 text-sm">Alianza asociativa</span>
            </div>
            <ScrollArea className="flex-1">
                <nav className="mt-4 space-y-1 px-3">
                    <Accordion type="multiple" value={defaultOpen} onValueChange={setDefaultOpen} className="w-full">
                        {navConfig.map((item, index) => (
                           <NavItem key={`${item.label}-${index}`} item={item} pathname={pathname} />
                        ))}
                    </Accordion>
                </nav>
            </ScrollArea>
        </div>
    );
}

export function SideNav() {
    return (
        <aside className="fixed top-0 left-0 h-screen w-64 bg-[#004AAD] text-white shadow-xl z-40 rounded-r-3xl flex-col hidden lg:flex">
           <SideNavContent />
        </aside>
    );
}
