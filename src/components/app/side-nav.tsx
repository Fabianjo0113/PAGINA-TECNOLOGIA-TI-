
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
import { Home, ChevronDown } from 'lucide-react';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '../ui/accordion';
import { useLanguage } from '@/context/language-context';

const checkActive = (item: any, path: string): boolean => {
    if (item.href && path === item.href) {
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
    const { userProfile, userPermissions } = useAuth();
    const { t } = useLanguage();
    
    const hasPermission = useCallback((permissionId?: string) => {
        if (!permissionId) return true;
        
        // Check if user has admin role, handling both string and array cases
        const userRoles = userProfile?.role ? (Array.isArray(userProfile.role) ? userProfile.role : [userProfile.role]) : [];
        if (userRoles.includes('admin')) {
            return true;
        }
        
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

    const defaultActiveGroup = useMemo(() => {
        const findActiveGroup = (items: NavItem[]): string | undefined => {
            for (const item of items) {
                if (checkActive(item, pathname)) {
                    return item.label;
                }
            }
        };
        return findActiveGroup(itemsToRender);
    }, [itemsToRender, pathname]);

    return (
        <div className="flex flex-col h-full bg-[var(--sidebar-background)] text-primary-foreground">
            <div className="logo-area p-4 my-2 border-b border-white/10">
                <Link href="/dashboard" className="flex items-center justify-center">
                    <Image src="https://i.ibb.co/VWKHwtkh/logo-mutualser.png" alt="Mutual SER Logo" width={140} height={40} className="mx-auto" />
                </Link>
            </div>
            <ScrollArea className="flex-1 px-3">
                 <Accordion type="single" collapsible defaultValue={defaultActiveGroup} className="w-full">
                    {itemsToRender.map((item, index) => {
                        const Icon = item.icon || Home;
                        const hasSubItems = item.subItems && item.subItems.length > 0;

                        if (hasSubItems) {
                            return (
                                <AccordionItem key={item.label} value={item.label} className="border-b-0">
                                    <AccordionTrigger className="nav-item justify-between hover:bg-[var(--sidebar-accent)] rounded-md text-[var(--sidebar-foreground)]">
                                        <div className="flex items-center gap-3">
                                            <Icon className="h-5 w-5" />
                                            <span className="text-sm font-medium">{t(item.label as any)}</span>
                                        </div>
                                    </AccordionTrigger>
                                    <AccordionContent className="pl-6">
                                        <div className="flex flex-col gap-1 mt-2">
                                            <Accordion type="single" collapsible className="w-full">
                                                {item.subItems?.map(subItem => (
                                                    <SubMenu key={subItem.label} item={subItem} path={pathname} />
                                                ))}
                                            </Accordion>
                                        </div>
                                    </AccordionContent>
                                </AccordionItem>
                            );
                        }
                        
                        return (
                             <Link key={item.href} href={item.href || '#'} className={cn('nav-item', checkActive(item, pathname) && 'active')}>
                                <Icon className="h-5 w-5" />
                                <span className="text-sm font-medium">{t(item.label as any)}</span>
                            </Link>
                        );
                    })}
                </Accordion>
            </ScrollArea>
        </div>
    );
}

const SubMenu = ({ item, path }: { item: NavItem, path: string }) => {
    const Icon = item.icon || Home;
    const hasSubItems = item.subItems && item.subItems.length > 0;
    const { t } = useLanguage();
    
    if (hasSubItems) {
        return (
            <AccordionItem value={item.label} className="border-b-0">
                <AccordionTrigger className="flex items-center justify-between p-2 rounded-md cursor-pointer hover:bg-[var(--sidebar-accent)] text-xs w-full">
                     <div className="flex items-center gap-2">
                        <Icon className="h-4 w-4" />
                        <span className="text-xs">{t(item.label as any)}</span>
                    </div>
                </AccordionTrigger>
                <AccordionContent className="pl-4 mt-1 space-y-1">
                    {item.subItems?.map(child => (
                        <Link key={child.href} href={child.href || '#'} className={cn("flex items-center gap-2 p-2 rounded-md text-xs hover:bg-[var(--sidebar-accent)]", path === child.href && 'bg-[var(--sidebar-accent)] text-white')}>
                            {child.icon && <child.icon className="h-3.5 w-3.5" />}
                            <span>{t(child.label as any)}</span>
                        </Link>
                    ))}
                </AccordionContent>
            </AccordionItem>
        )
    }

    return (
         <Link key={item.href} href={item.href || '#'} className={cn("flex items-center gap-2 p-2 rounded-md text-xs hover:bg-[var(--sidebar-accent)]", path === item.href && 'bg-[var(--sidebar-accent)] text-white')}>
            <Icon className="h-4 w-4" />
            <span>{t(item.label as any)}</span>
        </Link>
    )
}
