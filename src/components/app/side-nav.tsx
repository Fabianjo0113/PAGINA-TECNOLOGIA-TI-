
"use client";

import React, { useCallback, useMemo, useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import Image from 'next/image';
import { ScrollArea } from '@/components/ui/scroll-area';
import { navConfig } from '@/lib/nav-config';
import { useAuth } from '@/hooks/use-auth';
import { ChevronDown } from 'lucide-react';

// Helper to check for active child links recursively
const isChildActive = (items: any[], pathname: string): boolean => {
  if (!items) return false;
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
    const [isOpen, setIsOpen] = useState(() => isChildActive(item.subItems || [], pathname));

    useEffect(() => {
        setIsOpen(isChildActive(item.subItems || [], pathname));
    }, [pathname, item.subItems]);

    if (!isVisible(item)) {
        return null;
    }

    if (isGroup) {
        const Icon = item.icon;

        return (
            <div className="w-full">
                <button
                    onClick={() => setIsOpen(!isOpen)}
                    className={cn(
                        "flex items-center w-full gap-3 px-4 py-2 hover:bg-white/10 rounded-xl transition-all text-sm font-medium text-left",
                        isOpen && "bg-white/10"
                    )}
                >
                    <div style={{ paddingLeft: `${level * 0.5}rem` }} className="flex items-center gap-3 flex-1">
                        {Icon && <Icon className={cn("h-5 w-5", level > 0 && "h-4 w-4")} />}
                        <span className="flex-1 text-left">{item.label}</span>
                        <ChevronDown className={cn("h-4 w-4 shrink-0 transition-transform duration-200", isOpen && "rotate-180")} />
                    </div>
                </button>
                {isOpen && (
                    <div className="pl-4 pt-1 pb-0">
                        <div className="flex flex-col space-y-1 border-l-2 border-white/10 pl-4">
                            {item.subItems.map((subItem: any, index: number) => (
                               <NavItem key={`${subItem.label}-${index}`} item={subItem} pathname={pathname} level={level + 1} isVisible={isVisible} />
                            ))}
                        </div>
                    </div>
                )}
            </div>
        );
    }

    if (item.href) {
        const Icon = item.icon;
        const isActive = pathname === item.href;
        
        return (
            <Link
                href={item.href}
                className={cn(
                    "flex items-center gap-3 px-4 py-2 hover:bg-white/10 rounded-xl transition-all text-sm",
                    isActive && "bg-[#1FAAFF] text-white font-semibold shadow-inner",
                )}
                style={{ paddingLeft: `${1 + level * 1.5}rem` }}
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
    
    const isVisible = useCallback((item: any): boolean => {
      if (userPermissions.has('*')) return true;

      // If item has no specific permission, it's visible by default if it's a structural group
      if (!item.permissions) {
        if (item.subItems && item.subItems.length > 0) {
            // A group is visible if any of its children are visible
            return item.subItems.some(isVisible);
        }
        // A link with no permissions is visible to all authenticated users
        return !!item.href;
      }

      // Check if user has the specific permission for this item
      if (userPermissions.has(item.permissions)) {
          return true;
      }
      
      // Special check for parent permissions, e.g. "view:actas" should show the "Actas" group
      const basePermission = item.permissions.split(':')[0];
      if (userPermissions.has(basePermission)) {
        return true;
      }
      
      // A group should be visible if any of its children are visible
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

    return (
        <div className="flex flex-col h-full">
            <div className="p-6 flex flex-col items-center border-b border-white/10">
                <Image src="https://i.ibb.co/VWKHwtkh/logo-mutualser.png" alt="Mutual SER Logo" width={96} height={26} />
                <span className="mt-2 font-semibold text-white/90 text-sm">Alianza asociativa</span>
            </div>
            <ScrollArea className="flex-1">
                <nav className="mt-4 space-y-1 px-3">
                    {visibleNavConfig.map((item, index) => (
                        <NavItem key={`${item.label}-${index}`} item={item} pathname={pathname} isVisible={isVisible} />
                    ))}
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
