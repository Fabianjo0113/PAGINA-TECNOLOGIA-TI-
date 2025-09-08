
"use client";

import React, { useEffect, useState, useRef } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { LucideIcon, BookOpenText, FileText, Settings, Truck, Wrench, Presentation, Users, Landmark, ShoppingCart, Loader2 } from 'lucide-react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { getUserProfile } from '@/app/actions';
import type { UserProfileData } from '@/lib/schema';
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from "@/components/ui/carousel";
import Autoplay from "embla-carousel-autoplay";
import Fade from "embla-carousel-fade";

interface MenuItem {
    href: string;
    label: string;
    icon: LucideIcon;
    description: string;
    adminOnly: boolean;
}

const menuItems: MenuItem[] = [
  { href: '/mantenimiento/cronograma', label: 'Mantenimiento', icon: Wrench, description: 'Gestiona inventario y actas de mantenimiento.', adminOnly: false },
  { href: '/gestion-actas/informe-tecnico/historial', label: 'Gestión de Actas', icon: FileText, description: 'Administra actas de entrega, retiro e informes.', adminOnly: true },
  { href: '/curso-induccion', label: 'Curso de Inducción', icon: BookOpenText, description: 'Capacitación para nuevos integrantes del equipo.', adminOnly: false },
  { href: '/tutoriales', label: 'Tutoriales', icon: Users, description: 'Guías prácticas para el uso de herramientas.', adminOnly: true },
  { href: '/presentacion', label: 'Presentación', icon: Presentation, description: 'Documentación y presentación del proyecto.', adminOnly: true },
  { href: '/utilidades/telepresencia', label: 'Utilidades', icon: Settings, description: 'Herramientas adicionales y reportes.', adminOnly: true },
  { href: '/remisiones/historial', label: 'Remisiones', icon: Truck, description: 'Crea y consulta guías de remisión.', adminOnly: true },
  { href: '/financiera/viaticos/historial', label: 'Financiera', icon: Landmark, description: 'Gestiona solicitudes y tablas de viáticos.', adminOnly: false },
  { href: '/elab', label: 'e-lab Tienda', icon: ShoppingCart, description: 'Compra componentes y gestiona pedidos.', adminOnly: true },
  { href: '/admin/users', label: 'Administración', icon: Settings, description: 'Gestiona usuarios y líderes de proceso.', adminOnly: true },
];

const promoImages = [
    { src: 'https://i.ibb.co/99f33NdZ/descarga-5.png', alt: 'Promo Banner 1' },
    { src: 'https://i.ibb.co/Z6S5BpKJ/descarga-6.png', alt: 'Promo Banner 2' },
    { src: 'https://i.ibb.co/VY36T80X/dell-banner-4.png', alt: 'Promo Banner 3' },
];

export default function MainMenuPage() {
    const router = useRouter();
    const [loading, setLoading] = useState(true);
    const fadePlugin = useRef(
      Fade({
          crossfade: true,
      })
    )

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, async (user) => {
            if (user) {
                const profile = await getUserProfile(user.uid);
                if (profile && profile.cargo === 'AUXILIAR DE SERVICIO TI') {
                    router.replace('/crear-acta');
                } else {
                    setLoading(false);
                }
            } else {
                // If there's no user, redirect to login.
                router.replace('/login');
            }
        });

        return () => unsubscribe();
    }, [router]);
    
    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-screen">
                <Loader2 className="h-12 w-12 animate-spin text-primary" />
            </div>
        );
    }

    return (
        <div
            className="w-full min-h-full flex flex-col items-center justify-center"
        >
            <header 
                className="relative w-full overflow-hidden h-64 flex flex-col justify-center items-center text-white p-4"
            >
                 <Carousel
                    opts={{ loop: true }}
                    plugins={[Autoplay({ delay: 5000 }), fadePlugin.current]}
                    className="w-full h-full"
                 >
                    <CarouselContent className="h-full">
                        {promoImages.map((img, index) => (
                            <CarouselItem key={index} className="h-full">
                                <div className="relative w-full h-full">
                                    <Image
                                        src={img.src}
                                        alt={img.alt}
                                        fill
                                        className="object-cover"
                                        priority={index === 0}
                                    />
                                </div>
                            </CarouselItem>
                        ))}
                    </CarouselContent>
                    <CarouselPrevious className="absolute left-4 top-1/2 -translate-y-1/2" />
                    <CarouselNext className="absolute right-4 top-1/2 -translate-y-1/2" />
                </Carousel>
                 <div className="absolute inset-0 bg-black/50 z-10" />
                <div className="relative z-20 p-6 rounded-lg bg-black/20 backdrop-blur-sm text-center">
                    <h1 className="text-4xl md:text-5xl font-bold tracking-tight">
                        Bienvenidos al Portal de TI
                    </h1>
                    <p className="mt-2 text-lg md:text-xl">
                        Tu punto de acceso a herramientas, recursos y soporte.
                    </p>
                </div>
            </header>
            
            <div className="w-full max-w-6xl mx-auto p-4 md:p-8">
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-8 text-center">
                    {menuItems.map((item) => (
                        <Link
                            key={item.href}
                            href={item.href}
                            className="flex flex-col items-center justify-center gap-3 p-4 rounded-lg transition-all duration-300 ease-in-out hover:scale-110 hover:text-primary"
                        >
                            <div className="p-4 rounded-full bg-primary/10 transition-colors group-hover:bg-primary/20">
                                <item.icon className="h-10 w-10 text-primary" />
                            </div>
                            <span className="text-sm font-semibold text-foreground">{item.label}</span>
                        </Link>
                    ))}
                </div>
            </div>
        </div>
    );
}
