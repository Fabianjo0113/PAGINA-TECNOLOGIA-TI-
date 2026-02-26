
"use client";

import React, { useEffect, useState, useMemo, useCallback, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import Script from 'next/script';
import { useToast } from "@/hooks/use-toast";
import Image from 'next/image';
import { 
    LogOut, Loader2, Package, Truck, User as UserIcon, Users, Settings, Bell, Wrench, BookOpen, BarChart, ChevronDown, MessageSquare, ShoppingBag, ShoppingCart, KeyRound, FileBarChart, LandPlot, Building, DollarSign, ClipboardCheck, Recycle, Shield, ArrowLeftRight, PackagePlus, PackageMinus, Handshake, Check, Search, Plane, Menu } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuGroup } from '@/components/ui/dropdown-menu';
import { Badge } from '@/components/ui/badge';
import { getPendingOrdersCount, getUpcomingMaintenanceCount, getPendingRemisionesCount, getPendingViaticosCount } from '@/lib/actions/notifications';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Input } from './ui/input';
import { cn } from '@/lib/utils';
import { Sheet, SheetContent, SheetTrigger } from './ui/sheet';
import { ProfileDialog } from '@/components/profile-dialog';
import { ScrollArea } from './ui/scroll-area';
import { Tooltip, TooltipProvider, TooltipTrigger } from './ui/tooltip';
import { useAuth } from '@/hooks/use-auth';
import { ThemeToggle } from './theme-toggle';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { PendingApprovalPage } from './pending-approval-page';
import { FloatingChat } from './floating-chat';
import { FloatingChatButton } from './floating-chat-button';
import { useTheme } from 'next-themes';
import { SideNav, SideNavContent } from './app/side-nav';
import { TopBar } from './app/top-bar';

export function AppShell({ children }: { children: ReactNode }) {
    const { user, userProfile, loading, logout, userPermissions } = useAuth();
    const pathname = usePathname();
    const router = useRouter();
  
    const [isProfileOpen, setIsProfileOpen] = useState(false);
    const [isChatOpen, setIsChatOpen] = useState(false);
    
    const publicRoutes = ['/login', '/signup', '/forgot-password'];
    const isPublicRoute = publicRoutes.includes(pathname);
    
    useEffect(() => {
        if (!loading && !user && !isPublicRoute) {
            router.replace('/login');
        }
    }, [user, loading, router, pathname, isPublicRoute]);

    const handleProfileOpen = () => {
        setIsProfileOpen(true);
    };

    if (loading) {
        return (
            <div className="flex h-screen items-center justify-center bg-muted/40">
                <Loader2 className="h-8 w-8 animate-spin" />
            </div>
        );
    }
  
    if (isPublicRoute) {
        return <main className="h-screen">{children}</main>;
    }
    
    if (!user) {
        // This state is temporary while redirecting.
        return <div className="flex h-screen items-center justify-center bg-muted/40"><Loader2 className="h-8 w-8 animate-spin" /></div>;
    }

    // After loading, if the user is authenticated but has NO permissions (not even super-admin), show pending page.
    if (!loading && user && userPermissions.size === 0) {
        return <PendingApprovalPage />;
    }
    
    return (
        <div className="min-h-screen">
            <SideNav />
             <Sheet>
                <SheetTrigger asChild>
                    <Button size="icon" variant="ghost" className="lg:hidden fixed top-4 left-4 z-50 text-foreground bg-background/50 backdrop-blur-sm">
                        <Menu />
                    </Button>
                </SheetTrigger>
                <SheetContent side="left" className="p-0 w-[260px] bg-transparent text-white border-r-0">
                    <SideNavContent />
                </SheetContent>
            </Sheet>

            <div className="lg:pl-64">
                <TopBar onProfileClick={handleProfileOpen} />
                <main className="p-6 bg-[#F4F6FA] min-h-[calc(100vh-4rem)]">
                    {children}
                </main>
            </div>
            <Dialog open={isProfileOpen} onOpenChange={setIsProfileOpen}>
                <DialogContent className="max-w-4xl">
                    {userProfile && <ProfileDialog user={userProfile} onClose={() => setIsProfileOpen(false)} />}
                </DialogContent>
            </Dialog>
            <FloatingChat isOpen={isChatOpen} onClose={() => setIsChatOpen(false)} />
            <FloatingChatButton onClick={() => setIsChatOpen(prev => !prev)} />
        </div>
    );
}
