
"use client";

import React, { useEffect, useState, useMemo } from 'react';
import Link from 'next/link';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { FilePlus, List, PackageOpen, LayoutDashboard, Store, Wrench, ClipboardList, Archive, Users, Truck, FilePenLine, Presentation } from 'lucide-react';
import { onAuthStateChanged, type User as FirebaseUser } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { useRouter } from 'next/navigation';
import { Skeleton } from '@/components/ui/skeleton';

const ADMIN_EMAIL = 'soporteti.mutualser@gmail.com';
const FINANCIERA_EMAIL = 'kaluna@mutualser.org';

const menuSections = [
  {
    title: 'Proyecto',
    items: [
      { href: '/presentacion', label: 'Presentación del Proyecto', icon: Presentation, description: 'Detalles, formatos y flujos del proyecto.' },
    ]
  },
  {
    title: 'Utilidades',
    items: [
      { href: '/sign-ease', label: 'SignEase', icon: FilePenLine, description: 'Crear y validar firmas digitales.' },
    ]
  },
  {
    title: 'Actas y Mantenimiento',
    items: [
      { href: '/crear-acta', label: 'Checklist de Mantenimiento', icon: FilePlus, description: 'Crear un nuevo checklist de mantenimiento.' },
      { href: '/entrega-retiro-equipos', label: 'Acta Entrega/Retiro', icon: PackageOpen, description: 'Registrar la entrega o retiro de equipos.', admin: true },
      { href: '/actas', label: 'Historial de Mantenimiento', icon: List, description: 'Consultar actas de mantenimiento existentes.', admin: true },
      { href: '/actas-entrega-retiro', label: 'Historial Entrega/Retiro', icon: List, description: 'Revisar actas de entrega/retiro.', admin: true },
    ]
  },
  {
    title: 'Inventario y Remisiones',
    items: [
      { href: '/inventario', label: 'Inventario de Equipos', icon: Archive, description: 'Gestionar el inventario de todos los equipos.' },
      { href: '/remisiones', label: 'Nueva Remisión', icon: FilePlus, description: 'Crear una nueva remisión para envío de equipos.', admin: true },
      { href: '/remisiones/historial', label: 'Historial de Remisiones', icon: List, description: 'Consultar remisiones existentes.', admin: true }
    ]
  },
  {
    title: 'e-lab Tienda',
    admin: true,
    items: [
      { href: '/elab', label: 'Tienda', icon: Store, description: 'Explorar y comprar productos de la tienda interna.' },
      { href: '/admin/elab/products', label: 'Gestionar Productos', icon: Wrench, description: 'Añadir o editar los productos de la tienda.' },
      { href: '/admin/elab/orders', label: 'Historial de Pedidos', icon: ClipboardList, description: 'Consultar y gestionar los pedidos de la tienda.' }
    ]
  },
  {
    title: 'Reportes y Administración',
    admin: true,
    items: [
      { href: '/dashboard', label: 'Reportes y Estadísticas', icon: LayoutDashboard, description: 'Visualizar estadísticas y reportes de la operación.' },
      { href: '/admin/users', label: 'Gestionar Usuarios', icon: Users, description: 'Administrar roles y perfiles de los usuarios.' },
    ]
  }
];

const MenuCard = ({ href, label, icon: Icon, description }: { href: string; label:string; icon: React.ElementType; description: string }) => (
    <Link href={href} className="block group">
        <Card className="h-full overflow-hidden transition-all duration-300 ease-in-out bg-card hover:border-primary/50 hover:shadow-lg hover:-translate-y-1">
            <CardHeader className="flex flex-row items-center gap-4 p-4">
                <div className="bg-primary/10 p-3 rounded-lg text-primary">
                    <Icon className="h-6 w-6" />
                </div>
                <div className="flex-1">
                    <CardTitle className="text-base mb-1">{label}</CardTitle>
                    <CardDescription className="text-xs">{description}</CardDescription>
                </div>
            </CardHeader>
        </Card>
    </Link>
);


const MenuSkeleton = () => (
    <div className="space-y-8">
        <div className="flex flex-col items-center">
            <Skeleton className="h-8 w-80 mb-3" />
            <Skeleton className="h-5 w-96" />
        </div>
        {[1, 2, 3].map(s => (
            <div key={s}>
                <Skeleton className="h-7 w-56 mb-4" />
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                    {[1, 2, 3, 4].map(i => (
                        <div key={i} className="flex flex-row items-center gap-4 p-4 border rounded-lg">
                            <Skeleton className="h-12 w-12 rounded-lg" />
                            <div className="flex-1 space-y-2">
                                <Skeleton className="h-4 w-3/4" />
                                <Skeleton className="h-3 w-full" />
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        ))}
    </div>
);


export default function MainMenuPage() {
    const [user, setUser] = useState<FirebaseUser | null>(null);
    const [loading, setLoading] = useState(true);
    const router = useRouter();

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
            if (currentUser) {
                setUser(currentUser);
                const email = currentUser.email?.toLowerCase() || '';
                if (email === ADMIN_EMAIL.toLowerCase() || email === FINANCIERA_EMAIL.toLowerCase()) {
                    router.replace('/financiera/viaticos');
                } else {
                    router.replace('/crear-acta');
                }
            } else {
                router.replace('/login');
            }
            // Keep loading until redirect is complete
            // setLoading(false); 
        });
        return () => unsubscribe();
    }, [router]);

    const isAdmin = useMemo(() => user?.email?.trim().toLowerCase() === ADMIN_EMAIL.toLowerCase(), [user]);

    const filteredMenuSections = useMemo(() => {
        return menuSections
            .filter(section => !section.admin || isAdmin)
            .map(section => ({
                ...section,
                items: section.items.filter(item => !item.admin || isAdmin)
            }))
            .filter(section => section.items.length > 0);
    }, [isAdmin]);

    // Show a skeleton or loading state while redirecting
    if (loading || !user) {
        return <MenuSkeleton />;
    }

    // This part of the component may not be visible due to the immediate redirection,
    // but it's good practice to keep it for robustness.
    return (
        <div className="space-y-10">
            <div className="text-center">
                <h1 className="text-3xl font-bold tracking-tight text-foreground">
                    Bienvenido, {user.displayName?.split(' ')[0] || 'Usuario'}
                </h1>
                <p className="text-muted-foreground mt-2 max-w-2xl mx-auto">
                    Tu portal centralizado para la gestión de mantenimiento, inventario, remisiones y nuestra tienda de componentes e-lab.
                </p>
            </div>

            {filteredMenuSections.map(section => (
                 <div key={section.title}>
                    <h2 className="text-xl font-semibold mb-4">{section.title}</h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                        {section.items.map(item => (
                            <MenuCard key={item.href} href={item.href} label={item.label} icon={item.icon} description={item.description} />
                        ))}
                    </div>
                </div>
            ))}
        </div>
    );
}
