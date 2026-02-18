
"use client";

import React, { useCallback, useMemo } from 'react';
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

const NavItem = ({ item, pathname, level = 0, isVisible }: { item: any, pathname: string, level?: number, isVisible: (item: any) => boolean }) => {
    const isGroup = item.subItems && item.subItems.length > 0;
    
    // Check visibility before rendering anything
    if (!isVisible(item)) {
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
                           <NavItem key={`${subItem.label}-${index}`} item={subItem} pathname={pathname} level={level + 1} isVisible={isVisible} />
                        ))}
                    </div>
                </AccordionContent>
            </AccordionItem>
        );
    }

    // This handles direct links
    if (item.href) {
        const Icon = item.icon;
        const isActive = pathname === item.href;
        
        return (
            <Link
                href={item.href}
                className={cn(
                    "flex items-center gap-3 px-4 py-2 hover:bg-white/10 rounded-xl transition-all text-sm",
                    level > 0 && "py-2.5 pl-8", // Indent sub-items
                    isActive && "bg-[#1FAAFF] text-white font-semibold shadow-inner",
                )}
            >
                {Icon && <Icon className="h-4 w-4" />}
                <span className="font-medium">{item.label}</span>
            </Link>
        );
    }

    return null;
};

export function SideNavContent() {
    const pathname = usePathname();
    const { userPermissions } = useAuth();
    const [defaultOpen, setDefaultOpen] = React.useState<string[]>([]);
    
    const isVisible = useCallback((item: any): boolean => {
        if (userPermissions.has('*')) {
            return true;
        }
        if (!item.permissions) { // Items without a permission are public or depend on children
            if (!item.subItems) return true; // Public leaf node
            return item.subItems.some(isVisible); // Group is visible if any child is
        }
        if (userPermissions.has(item.permissions)) {
            return true;
        }
        // If it's a group but permission is denied for the group itself, still check children
        if (item.subItems && item.subItems.length > 0) {
            return item.subItems.some(isVisible);
        }
        return false;
    }, [userPermissions]);

    const visibleNavConfig = useMemo(() => {
        const filterItems = (items: any[]): any[] => {
            return items.filter(isVisible).map(item => {
                if (item.subItems) {
                    return { ...item, subItems: filterItems(item.subItems) };
                }
                return item;
            });
        };
        return filterItems(navConfig);
    }, [isVisible]);

    React.useEffect(() => {
        const openGroups: string[] = [];
        const findOpen = (items: any[]) => {
            items.forEach(item => {
                if (item.subItems && isChildActive(item.subItems, pathname)) {
                    openGroups.push(item.label);
                    findOpen(item.subItems);
                }
            })
        }
        findOpen(visibleNavConfig);
        setDefaultOpen(openGroups);
    }, [pathname, visibleNavConfig]);


    return (
        <div className="flex flex-col h-full">
            <div className="p-6 flex flex-col items-center border-b border-white/10">
                <Image src="https://i.ibb.co/VWKHwtkh/logo-mutualser.png" alt="Mutual SER Logo" width={96} height={26} />
                <span className="mt-2 font-semibold text-white/90 text-sm">Alianza asociativa</span>
            </div>
            <ScrollArea className="flex-1">
                <nav className="mt-4 space-y-1 px-3">
                    <Accordion type="multiple" value={defaultOpen} onValueChange={setDefaultOpen} className="w-full">
                        {visibleNavConfig.map((item, index) => (
                           <NavItem key={`${item.label}-${index}`} item={item} pathname={pathname} isVisible={isVisible} />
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
