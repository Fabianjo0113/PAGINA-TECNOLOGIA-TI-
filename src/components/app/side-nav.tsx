"use client";

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import Image from 'next/image';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Home, Headset, Folder, Wrench, Banknote, Layers } from 'lucide-react';

const newNavConfig = [
  { href: '/dashboard', label: 'Inicio', icon: Home },
  { href: '/soporte/centro-ayuda', label: 'Mesa de Ayuda', icon: Headset },
  { href: '/actas/historial', label: 'Actas y Procesos', icon: Folder },
  { href: '/operaciones/planeador', label: 'Mantenimiento', icon: Wrench },
  { type: 'divider', label: 'Gestión' },
  { href: '/financiera/dashboard', label: 'Financiero', icon: Banknote },
  { href: '/inventario-admin', label: 'Comercial y Stock', icon: Layers },
];

export function SideNavContent() {
    const pathname = usePathname();

    return (
        <div className="flex flex-col h-full">
            <div className="p-6 flex flex-col items-center border-b border-white/10">
                <Image src="https://i.ibb.co/VWKHwtkh/logo-mutualser.png" alt="Mutual SER Logo" width={96} height={26} />
                <span className="mt-2 font-semibold text-white/90 text-sm">Alianza asociativa</span>
            </div>
            <ScrollArea className="flex-1">
                <nav className="mt-4 space-y-1 px-3">
                    {newNavConfig.map((item, index) => {
                        if (item.type === 'divider') {
                            return (
                                <div key={index} className="pt-4 pb-2 text-white/40 text-xs tracking-wide uppercase px-4">{item.label}</div>
                            );
                        }
                        const Icon = item.icon;
                        const isActive = pathname === item.href;
                        return (
                            <Link
                                key={item.href}
                                href={item.href!}
                                className={cn(
                                    "flex items-center gap-3 px-4 py-3 hover:bg-white/10 rounded-xl transition-all",
                                    isActive && "bg-[#1FAAFF] text-[#004AAD] font-semibold shadow-inner"
                                )}
                            >
                                <Icon className="h-5 w-5" />
                                <span className="font-medium text-sm">{item.label}</span>
                            </Link>
                        );
                    })}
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
