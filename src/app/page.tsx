
"use client";

import React, { useEffect, useState, useMemo } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Card, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Home, FileText, Package, FilePlus, List, PackageOpen, LayoutDashboard, LogOut, Truck, ShoppingCart, Store, Wrench, ClipboardList, Workflow, Archive } from 'lucide-react';
import { onAuthStateChanged, signOut, type User as FirebaseUser } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { useRouter } from 'next/navigation';
import { useToast } from "@/hooks/use-toast";
import { Button } from '@/components/ui/button';
import { Loader2 } from 'lucide-react';

const ADMIN_EMAIL = 'soporteti.mutualser@gmail.com';

const navConfig = [
  { href: '/', label: 'Menú Principal', icon: Home, description: 'Volver a la página de inicio.' },
  {
    label: 'Actas Mantenimiento',
    icon: FileText,
    subItems: [
      { href: '/crear-acta', label: 'Checklist de mantenimientos', icon: FilePlus, description: 'Crear un nuevo checklist de mantenimiento.' },
      { href: '/actas', label: 'Listado Actas', icon: List, admin: true, description: 'Consultar las actas de mantenimiento existentes.' },
      { href: '/actas/flujo', label: 'Ver Flujo del Proceso', icon: Workflow, description: 'Visualizar el flujo del proceso de actas.' }
    ]
  },
  {
    label: 'Actas Entrega/Retiro',
    icon: Package,
    admin: true,
    subItems: [
      { href: '/entrega-retiro-equipos', label: 'Acta de entrega y retiro de equipo', icon: PackageOpen, description: 'Registrar una entrega o retiro de equipo.' },
      { href: '/actas-entrega-retiro', label: 'Listado Actas', icon: List, admin: true, description: 'Consultar las actas de entrega/retiro.' },
    ]
  },
  { href: '/dashboard', label: 'Reporte de Actas', icon: LayoutDashboard, admin: true, description: 'Visualizar estadísticas y reportes.' },
  {
    label: 'Remisiones',
    icon: Truck,
    admin: true,
    subItems: [
      { href: '/remisiones', label: 'Nueva Remisión', icon: FilePlus, description: 'Crear y enviar una nueva remisión.' },
      { href: '/remisiones/historial', label: 'Historial de Remisiones', icon: List, description: 'Consultar remisiones existentes.' }
    ]
  },
   { href: '/inventario', label: 'Inventario de Equipos', icon: Archive, admin: true, description: 'Consulta el inventario de equipos tecnológicos.' },
  {
    label: 'e-lab Tienda',
    icon: ShoppingCart,
    admin: true,
    subItems: [
      { href: '/elab', label: 'Ver Tienda', icon: Store, description: 'Explorar y comprar partes tecnológicas.' },
      { href: '/admin/elab/products', label: 'Gestionar Productos', icon: Wrench, description: 'Añadir, editar o eliminar productos.' },
      { href: '/admin/elab/orders', label: 'Historial de Pedidos', icon: ClipboardList, description: 'Consultar los pedidos realizados en la tienda.' }
    ]
  }
];

const MenuCard = ({ href, label, icon: Icon, description }: { href: string, label: string, icon: React.ElementType, description: string }) => (
    <Link href={href} className="block group transition-transform duration-200 ease-in-out hover:-translate-y-1">
        <Card className="h-full overflow-hidden transition-all duration-200 ease-in-out bg-card hover:border-primary hover:shadow-xl">
            <CardHeader className="flex flex-row items-center gap-4 space-y-0 p-4">
                <div className="bg-primary/10 p-3 rounded-lg transition-colors duration-200 ease-in-out group-hover:bg-primary">
                    <Icon className="h-6 w-6 text-primary transition-colors duration-200 ease-in-out group-hover:text-primary-foreground" />
                </div>
                <div className="flex-1">
                    <CardTitle className="text-base">{label}</CardTitle>
                    <CardDescription className="text-xs">{description}</CardDescription>
                </div>
            </CardHeader>
        </Card>
    </Link>
);


export default function MainMenuPage() {
    const [user, setUser] = useState<FirebaseUser | null>(null);
    const [loading, setLoading] = useState(true);
    const router = useRouter();
    const { toast } = useToast();

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
            if (currentUser) {
                setUser(currentUser);
            } else {
                router.push('/login');
            }
            setLoading(false);
        });
        return () => unsubscribe();
    }, [router]);

    const isAdmin = useMemo(() => user?.email?.trim().toLowerCase() === ADMIN_EMAIL.toLowerCase(), [user]);

    const handleLogout = async () => {
        await signOut(auth);
        toast({ title: "Sesión Cerrada", description: "Has cerrado sesión exitosamente." });
        router.push('/login');
    };

    const menuItems = useMemo(() => {
        return navConfig
            .filter(item => item.href !== '/') 
            .filter(item => !item.admin || isAdmin)
            .flatMap(item => {
                if (item.subItems) {
                    const filteredSubs = item.subItems.filter(sub => !sub.admin || isAdmin);
                    // For standard user, only show items that are not admin-only
                    if (!isAdmin) {
                        return filteredSubs;
                    }
                    return filteredSubs;
                }
                return item;
            })
            .filter(Boolean)
            .filter(item => item.label !== 'Listado Actas');
    }, [isAdmin]);

    if (loading || !user) {
        return (
            <div className="flex justify-center items-center h-screen bg-background">
                <Loader2 className="h-10 w-10 animate-spin text-primary"/>
            </div>
        );
    }

    return (
        <div className="flex flex-col min-h-screen bg-gray-50">
            <header className="sticky top-0 z-20 flex justify-between items-center p-4 bg-white/80 backdrop-blur-lg border-b">
                <div className="flex items-center gap-4">
                   <Image src="https://firebasestorage.googleapis.com/v0/b/soportemutualser.appspot.com/o/images%2Fmutualser-logo.png?alt=media" alt="Mutualser Logo" width={120} height={34} className="object-contain" />
                </div>
                <div className="flex items-center gap-4">
                  <span className="text-sm text-muted-foreground hidden sm:inline">{user.email}</span>
                  <Button onClick={handleLogout} variant="outline" size="sm">
                      <LogOut className="mr-2 h-4 w-4" /> Cerrar Sesión
                  </Button>
                </div>
            </header>
            <main className="flex-grow container mx-auto p-4 sm:p-6 md:p-8">
                <div className="text-center mb-8 flex flex-col items-center">
                  <Image src="https://i.ibb.co/4wfyS71N/Recurso-6.png" alt="Gerencia de T.I. Logo" width={250} height={80} className="object-contain mb-4"/>
                  <h1 className="text-3xl font-bold tracking-tight text-foreground">Gerencia de T.I.</h1>
                  <p className="text-muted-foreground mt-2">Selecciona una opción para comenzar.</p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                    {menuItems.map(item => (
                       <MenuCard key={item.href} href={item.href!} label={item.label} icon={item.icon} description={item.description!} />
                    ))}
                </div>
            </main>
             <footer className="text-center p-4 text-xs text-muted-foreground border-t bg-white">
                Gerencia de T.I. | Todos los derechos reservados.
            </footer>
        </div>
    );
}
