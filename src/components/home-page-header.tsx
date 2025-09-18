
"use client";

import Link from 'next/link';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { ChevronDown, Search, LogIn } from 'lucide-react';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';

const navItems = [
    {
        label: 'Soluciones',
        href: '#',
        subItems: [
            { label: 'Gestión de Actas', href: '/mantenimiento' },
            { label: 'Inventario', href: '/inventario' },
            { label: 'Financiera', href: '/financiera' },
            { label: 'e-lab Tienda', href: '/elab' },
        ]
    },
    {
        label: 'Soporte',
        href: '/#',
        subItems: [
            { label: 'Base de Conocimiento', href: '/knowledge-base' },
            { label: 'Crear Ticket (Jira)', href: '/tutoriales/jira' },
        ]
    },
    {
        label: 'Capacitación',
        href: '/curso-induccion',
    },
    {
        label: 'Contacto',
        href: '/#',
    },
];

export function HomePageHeader() {
    const pathname = usePathname();

    return (
        <header className="bg-white/80 backdrop-blur-sm sticky top-0 z-40 w-full border-b">
            <div className="container mx-auto flex h-20 items-center justify-between px-4">
                <div className="flex items-center gap-6">
                    <Link href="/">
                        <Image src="https://i.ibb.co/VWKHwtkh/logo-mutualser.png" alt="Mutualser Logo" width={140} height={40} className="object-contain" />
                    </Link>
                </div>

                <nav className="hidden md:flex items-center gap-6 text-sm font-medium">
                    {navItems.map((item) => (
                        item.subItems ? (
                            <DropdownMenu key={item.label}>
                                <DropdownMenuTrigger asChild>
                                    <Button variant="ghost" className="flex items-center gap-1 text-foreground/80 hover:text-foreground">
                                        {item.label}
                                        <ChevronDown className="h-4 w-4" />
                                    </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent>
                                    {item.subItems.map((subItem) => (
                                        <DropdownMenuItem key={subItem.label} asChild>
                                            <Link href={subItem.href}>{subItem.label}</Link>
                                        </DropdownMenuItem>
                                    ))}
                                </DropdownMenuContent>
                            </DropdownMenu>
                        ) : (
                            <Link key={item.label} href={item.href} className={cn("text-foreground/80 hover:text-foreground transition-colors", pathname === item.href && "text-foreground font-semibold")}>
                                {item.label}
                            </Link>
                        )
                    ))}
                    <Button variant="ghost" size="icon">
                        <Search className="h-5 w-5" />
                    </Button>
                </nav>
                
                <div className="flex items-center gap-2">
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
