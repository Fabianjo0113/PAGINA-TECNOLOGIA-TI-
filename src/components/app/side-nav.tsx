
"use client";

import React, { useCallback, useMemo, useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import Image from 'next/image';
import { ScrollArea } from '@/components/ui/scroll-area';
import { navConfig } from '@/lib/nav-config';
import { useAuth } from '@/hooks/use-auth';
import * as LucideIcons from 'lucide-react';
import { useLanguage } from '@/context/language-context';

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

const NavItem = ({ item, pathname, level = 0, isVisible, openGroups, onToggleGroup, parentId }: { 
    item: any, 
    pathname: string, 
    level?: number, 
    isVisible: (item: any) => boolean,
    openGroups: Set<string>,
    onToggleGroup: (id: string) => void,
    parentId: string,
}) => {
    const { t } = useLanguage();
    const isGroup = item.subItems && item.subItems.length > 0;
    const itemId = `${parentId}${item.label}`;
    const isOpen = openGroups.has(itemId);

    if (!isVisible(item)) {
        return null;
    }
    
    // @ts-ignore
    const Icon = item.icon ? LucideIcons[item.icon] : null;

    if (isGroup) {
        const isActive = isOpen || isChildActive(item.subItems || [], pathname);

        return (
            <div className="w-full">
                <button
                    onClick={() => onToggleGroup(itemId)}
                    className={cn(
                        "flex items-center w-full gap-3 py-2 pr-4 hover:bg-white/10 rounded-xl transition-all text-sm font-medium text-left",
                        isActive && "bg-white/10"
                    )}
                    style={{ paddingLeft: `${0.75 + level * 0.75}rem` }}
                >
                    {Icon && <Icon className={cn("h-5 w-5", level > 0 && "h-4 w-4")} />}
                    <span className="flex-1 text-left">{t(item.label as any)}</span>
                    <LucideIcons.ChevronDown className={cn("h-4 w-4 shrink-0 transition-transform duration-200", isOpen && "rotate-180")} />
                </button>
                {isOpen && (
                    <div className="pt-1">
                        <div className="flex flex-col space-y-1">
                            {item.subItems.map((subItem: any, index: number) => (
                               <NavItem 
                                    key={`${subItem.label}-${index}`} 
                                    item={subItem} 
                                    pathname={pathname} 
                                    level={level + 1} 
                                    isVisible={isVisible}
                                    openGroups={openGroups}
                                    onToggleGroup={onToggleGroup}
                                    parentId={`${itemId}>`}
                                />
                            ))}
                        </div>
                    </div>
                )}
            </div>
        );
    }

    if (item.href) {
        const isActive = pathname === item.href;
        
        return (
            <Link
                href={item.href}
                className={cn(
                    "flex items-center gap-3 py-2 pr-4 hover:bg-white/10 rounded-xl transition-all text-sm",
                    isActive && "bg-[#1FAAFF] text-white font-semibold shadow-inner",
                )}
                style={{ paddingLeft: `${0.75 + level * 0.75}rem` }}
            >
                {Icon && <Icon className="h-4 w-4" />}
                <span className="font-medium">{t(item.label as any)}</span>
            </Link>
        );
    }

    return null;
};


export function SideNavContent() {
    const pathname = usePathname();
    const { userPermissions } = useAuth();
    const [openGroups, setOpenGroups] = useState<Set<string>>(new Set());

    useEffect(() => {
        const newOpenGroups = new Set<string>();
        const findActivePath = (items: any[], prefix = '') => {
            for (const item of items) {
                const id = prefix + item.label;
                if (item.subItems && isChildActive(item.subItems, pathname)) {
                    newOpenGroups.add(id);
                    findActivePath(item.subItems, id + '>');
                }
            }
        };
        findActivePath(navConfig, '');
        setOpenGroups(newOpenGroups);
    }, [pathname]);

    const handleToggleGroup = (toggledId: string) => {
        setOpenGroups(prev => {
            const newSet = new Set(prev);
            
            const parentId = toggledId.includes('>') ? toggledId.substring(0, toggledId.lastIndexOf('>') + 1) : '';

            // Close all siblings at the same level
            prev.forEach(id => {
                const itemParentId = id.includes('>') ? id.substring(0, id.lastIndexOf('>') + 1) : '';
                if (itemParentId === parentId && id !== toggledId) {
                    newSet.delete(id);
                    // Also close all children of the sibling
                    prev.forEach(childId => {
                        if (childId.startsWith(id + '>')) {
                            newSet.delete(childId);
                        }
                    });
                }
            });

            // Toggle the clicked item
            if (newSet.has(toggledId)) {
                // Close it and all its children
                prev.forEach(id => {
                    if (id.startsWith(toggledId)) {
                        newSet.delete(id);
                    }
                });
            } else {
                newSet.add(toggledId);
            }

            return newSet;
        });
    };

    const isVisible = useCallback((item: any): boolean => {
      if (userPermissions.includes('*')) return true;

      if (!item.permissions) {
        if (item.subItems && item.subItems.length > 0) {
            return item.subItems.some(isVisible);
        }
        return !!item.href;
      }

      if (userPermissions.includes(item.permissions)) {
          return true;
      }
      
      const basePermission = item.permissions.split(':')[0];
      if (userPermissions.includes(basePermission)) {
        return true;
      }
      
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
                        <NavItem 
                            key={`${item.label}-${index}`} 
                            item={item} 
                            pathname={pathname} 
                            isVisible={isVisible}
                            openGroups={openGroups}
                            onToggleGroup={handleToggleGroup}
                            parentId=""
                        />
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
