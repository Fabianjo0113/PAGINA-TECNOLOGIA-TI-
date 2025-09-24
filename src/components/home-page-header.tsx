
"use client";

import Link from 'next/link';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { ChevronDown, Search, LogIn, FileText, Package, Truck, ShoppingCart } from 'lucide-react';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';

const navItems = [
    {
        label: 'Gestión de Actas',
        href: '/actas',
        icon: FileText
    },
    {
        label: 'Actas de Entregas y Retiro',
        href: '/actas-entrega-retiro',
        icon: Package
    },
     {
        label: 'Remisiones',
        href: '/remisiones/historial',
        icon: Truck
    },
    {
        label: 'e-lab Tienda',
        href: '/elab',
        icon: ShoppingCart
    },
];

export function HomePageHeader() {
    const pathname = usePathname();

    return (
        <header className="bg-white/80 backdrop-blur-sm sticky top-0 z-40 w-full border-b">
            <div className="container mx-auto flex h-20 items-center justify-between px-4 gap-4">
                <div className="flex items-center gap-6">
                    <Link href="/">
                        <Image src="https://i.ibb.co/VWKHwtkh/logo-mutualser.png" alt="Mutualser Logo" width={140} height={40} className="object-contain" />
                    </Link>
                </div>

                <nav className="hidden md:flex items-center gap-4 text-sm font-medium flex-grow justify-center">
                    {navItems.map((item) => (
                        <Link key={item.label} href={item.href} className={cn("flex items-center gap-2 text-foreground/80 hover:text-foreground transition-colors px-3 py-2 rounded-md", pathname === item.href && "bg-muted text-foreground font-semibold")}>
                           <item.icon className="h-4 w-4" />
                           <span>{item.label}</span>
                        </Link>
                    ))}
                </nav>
                
                <div className="flex items-center gap-2">
                    <Button variant="ghost" size="icon">
                        <Search className="h-5 w-5" />
                    </Button>
                    <Button asChild size="icon" variant="ghost">
                        <Link href="/login">
                          <LogIn className="h-5 w-5" />
                          <span className="sr-only">Iniciar Sesión</span>
                        </Link>
                    </Button>
                </div>
            </div>
        </header>
    );
}
