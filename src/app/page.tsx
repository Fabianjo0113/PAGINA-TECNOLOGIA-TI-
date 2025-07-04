
"use client";

import React, { useEffect, useState, useMemo } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Card, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { FileText, Package, FilePlus, List, PackageOpen, LayoutDashboard, LogOut, Truck, ShoppingCart, Store, Wrench, ClipboardList, Archive, Users } from 'lucide-react';
import { onAuthStateChanged, signOut, type User as FirebaseUser } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { useRouter } from 'next/navigation';
import { useToast } from "@/hooks/use-toast";
import { Button } from '@/components/ui/button';
import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

const ADMIN_EMAIL = 'soporteti.mutualser@gmail.com';

// Configuration for menu sections and their items
const menuSections = [
  {
    title: 'Actas y Mantenimiento',
    items: [
      { href: '/crear-acta', label: 'Checklist de Mantenimiento', icon: FilePlus, description: 'Crear un nuevo checklist.' },
      { href: '/entrega-retiro-equipos', label: 'Acta Entrega/Retiro', icon: PackageOpen, description: 'Registrar entregas o retiros.', admin: true },
      { href: '/actas', label: 'Historial de Mantenimiento', icon: List, description: 'Consultar actas existentes.', admin: true },
      { href: '/actas-entrega-retiro', label: 'Historial Entrega/Retiro', icon: List, description: 'Consultar actas de entrega.', admin: true },
    ]
  },
  {
    title: 'Inventario y Remisiones',
    items: [
      { href: '/inventario', label: 'Inventario de Equipos', icon: Archive, description: 'Gestionar el inventario de equipos.', admin: true },
      { href: '/remisiones', label: 'Nueva Remisión', icon: FilePlus, description: 'Crear y enviar una remisión.', admin: true },
      { href: '/remisiones/historial', label: 'Historial de Remisiones', icon: List, description: 'Consultar remisiones existentes.', admin: true }
    ]
  },
  {
    title: 'e-lab Tienda',
    admin: true,
    items: [
      { href: '/elab', label: 'Tienda', icon: Store, description: 'Explorar y comprar productos.' },
      { href: '/admin/elab/products', label: 'Gestionar Productos', icon: Wrench, description: 'Añadir o editar productos.' },
      { href: '/admin/elab/orders', label: 'Historial de Pedidos', icon: ClipboardList, description: 'Consultar los pedidos de la tienda.' }
    ]
  },
  {
    title: 'Reportes y Administración',
    admin: true,
    items: [
      { href: '/dashboard', label: 'Reporte de Actas', icon: LayoutDashboard, description: 'Visualizar estadísticas y reportes.' },
      { href: '/admin/users', label: 'Gestionar Usuarios', icon: Users, description: 'Administrar los usuarios del sistema.' },
    ]
  }
];

const MenuCard = ({ href, label, icon: Icon, description }: { href: string; label:string; icon: React.ElementType; description: string }) => (
    <Link href={href} className="block group menu-card-container">
        <Card className="h-full overflow-hidden transition-all duration-300 ease-in-out bg-card hover:border-primary hover:shadow-2xl hover:-translate-y-1.5 transform-gpu">
            <CardHeader className="flex flex-col items-center text-center gap-4 p-6">
                <div className="bg-primary/10 p-4 rounded-full transition-all duration-300 ease-in-out group-hover:bg-primary group-hover:scale-110">
                    <Icon className="h-8 w-8 text-primary transition-colors duration-300 ease-in-out group-hover:text-primary-foreground" />
                </div>
                <div className="flex-1">
                    <CardTitle className="text-lg mb-1">{label}</CardTitle>
                    <CardDescription className="text-sm">{description}</CardDescription>
                </div>
            </CardHeader>
        </Card>
        <div className="shine-effect"></div>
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

    const filteredMenuSections = useMemo(() => {
        return menuSections
            .filter(section => !section.admin || isAdmin)
            .map(section => ({
                ...section,
                items: section.items.filter(item => !item.admin || isAdmin)
            }))
            .filter(section => section.items.length > 0);
    }, [isAdmin]);

    if (loading || !user) {
        return (
            <div className="flex justify-center items-center h-screen bg-background">
                <Loader2 className="h-10 w-10 animate-spin text-primary"/>
            </div>
        );
    }

    return (
        <div className="flex flex-col min-h-screen bg-gray-50 font-body">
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
                <div className="text-center mb-12 flex flex-col items-center">
                  <div className="logo-container mb-4">
                    <Image src="https://i.ibb.co/vCGfnpGW/Recurso-7.png" alt="Gerencia de T.I. Logo" width={280} height={100} className="logo-image object-contain"/>
                    <div className="shine-effect"></div>
                  </div>
                  <h1 className="text-4xl font-bold tracking-tight text-foreground">Bienvenido a la Gerencia de T.I.</h1>
                  <p className="text-muted-foreground mt-3 max-w-2xl">
                      Tu portal centralizado para la gestión de mantenimiento, inventario, remisiones y nuestra tienda de componentes e-lab.
                  </p>
                </div>

                {filteredMenuSections.map(section => (
                  <section key={section.title} className="mb-12">
                      <h2 className="text-2xl font-bold mb-6 text-center">{section.title}</h2>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                          {section.items.map(item => (
                             <MenuCard key={item.href} href={item.href} label={item.label} icon={item.icon} description={item.description} />
                          ))}
                      </div>
                  </section>
                ))}
            </main>
             <footer className="text-center p-4 text-xs text-muted-foreground border-t bg-white">
                Gerencia de T.I. | Todos los derechos reservados © {new Date().getFullYear()}
            </footer>
        </div>
    );
}
