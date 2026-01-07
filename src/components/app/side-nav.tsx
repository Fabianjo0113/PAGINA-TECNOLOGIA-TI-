
"use client";

import React, { useState, useMemo, useCallback } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/hooks/use-auth';
import { navConfig } from '@/lib/nav-config';
import { cn } from '@/lib/utils';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '../ui/badge';
import Image from 'next/image';

const checkActive = (item: any, path: string): boolean => {
    // Exact match for href, but ignore for dashboard parent
    if (item.href && path === item.href && item.href !== '/dashboard') {
        return true;
    }
    // Starts with for parent items, but not for the root dashboard itself
    if (item.href && path.startsWith(item.href) && item.href !== '/dashboard') {
        return true;
    }
     // Special case for dashboard to only be active on the exact path
    if (item.href === '/dashboard' && path === '/dashboard') {
        return true;
    }
    if (item.subItems && Array.isArray(item.subItems)) {
        return item.subItems.some((sub: any) => checkActive(sub, path));
    }
    return false;
};

interface NavItem {
    href?: string;
    label: string;
    icon: React.ElementType;
    permissions?: string;
    subItems?: NavItem[];
}

export function SideNav() {
    const pathname = usePathname();
    const { userProfile, userPermissions, logout } = useAuth();
    const [hoveredItem, setHoveredItem] = useState<NavItem | null>(null);

    const hasPermission = useCallback((permissionId?: string) => {
        if (!permissionId) return true;
        if (userProfile?.role === 'admin') return true;
        return userPermissions.has(permissionId);
    }, [userPermissions, userProfile]);

    const filterNavItems = useCallback((items: NavItem[]): NavItem[] => {
        return items.reduce((acc: NavItem[], item: NavItem) => {
            if (!hasPermission(item.permissions)) {
                return acc;
            }
            if (item.subItems) {
                const accessibleSubItems = filterNavItems(item.subItems);
                if (accessibleSubItems.length > 0) {
                    acc.push({ ...item, subItems: accessibleSubItems });
                }
            } else {
                acc.push(item);
            }
            return acc;
        }, []);
    }, [hasPermission]);

    const itemsToRender = useMemo(() => {
        if (!userProfile) return [];
        return filterNavItems(navConfig);
    }, [userProfile, filterNavItems]);

    return (
        <TooltipProvider delayDuration={0}>
            <div className="flex h-full">
                <nav
                    className="side-nav-main"
                    onMouseLeave={() => setHoveredItem(null)}
                >
                     <div className="logo-area p-4 my-2">
                        <Link href="/dashboard" className="flex items-center justify-center">
                            <Image src="https://i.ibb.co/VWKHwtkh/logo-mutualser.png" alt="Mutual SER Logo" width={140} height={40} className="mx-auto" />
                        </Link>
                    </div>
                    <ScrollArea className="flex-1">
                        <div className="p-2 space-y-1">
                            {itemsToRender.map((item, index) => {
                                const isActive = checkActive(item, pathname);
                                const Icon = item.icon;
                                return (
                                    <Tooltip key={index}>
                                        <TooltipTrigger asChild>
                                            <Link
                                                href={item.href || '#'}
                                                className={cn('nav-item', isActive && 'active')}
                                                onMouseEnter={() => setHoveredItem(item.subItems ? item : null)}
                                            >
                                                {Icon && <Icon className="h-5 w-5" />}
                                            </Link>
                                        </TooltipTrigger>
                                        <TooltipContent side="right" sideOffset={10} className="bg-foreground text-background">
                                            <p>{item.label}</p>
                                        </TooltipContent>
                                    </Tooltip>
                                );
                            })}
                        </div>
                    </ScrollArea>
                </nav>

                <div
                    className={cn(
                        "side-nav-panel",
                        hoveredItem ? "open" : "closed"
                    )}
                    onMouseEnter={() => setHoveredItem(hoveredItem)}
                    onMouseLeave={() => setHoveredItem(null)}
                >
                    {hoveredItem && (
                        <div className="p-4">
                            <h3 className="text-lg font-semibold mb-4">{hoveredItem.label}</h3>
                            <ScrollArea className="h-[calc(100vh-100px)]">
                                <div className="space-y-4">
                                    {hoveredItem.subItems?.map((group, groupIndex) => (
                                        <div key={groupIndex}>
                                            <h4 className="text-sm font-semibold text-muted-foreground mb-2 flex items-center gap-2">
                                                {group.icon && <group.icon className="h-4 w-4" />}
                                                {group.label}
                                            </h4>
                                            <div className="flex flex-col gap-1">
                                                {group.subItems?.map((link, linkIndex) => (
                                                    <Link
                                                        key={linkIndex}
                                                        href={link.href || '#'}
                                                        className={cn("nav-sub-item", checkActive(link, pathname) && 'active')}
                                                    >
                                                        {link.label}
                                                    </Link>
                                                ))}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </ScrollArea>
                        </div>
                    )}
                </div>
            </div>
        </TooltipProvider>
    );
}
