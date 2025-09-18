
"use client";

import React, { useEffect, useState, useRef } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { LucideIcon, FileText, Server, Share2, Lightbulb, Bot, MessageSquare, Truck, Archive, Landmark, ShoppingCart, Wand2, Presentation, Settings, Phone, Package } from 'lucide-react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { getUserProfile } from '@/lib/actions';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { TeamMembersCard } from '@/components/team-members-card';
import { Carousel, CarouselContent, CarouselItem, CarouselApi } from "@/components/ui/carousel";
import Autoplay from "embla-carousel-autoplay";
import { cn } from '@/lib/utils';
import { FloatingChat } from '@/components/floating-chat';
import { AdminCard } from '@/components/admin-card';

const carouselItems = [
    { 
      src: 'https://i.ibb.co/PZKJC6VM/descarga-13.png', 
      alt: 'Banner de bienvenida',
      title: (name: string) => `Hola, ${name}`,
      description: 'Bienvenido al Portal de Gestión Integral de TI.'
    },
    { 
      src: 'https://i.ibb.co/jvDddSLQ/descarga-20.png', 
      alt: 'Infraestructura de Servidores',
      title: () => "Infraestructura Robusta y Segura",
      description: 'Garantizamos la continuidad y seguridad de nuestros servicios con tecnología de punta.'
    },
    { 
      src: 'https://i.ibb.co/DP6nHQfM/descarga-5.png', 
      alt: 'Equipo de TI colaborando',
      title: () => "Soporte y Colaboración",
      description: 'Trabajamos en equipo para brindarte soluciones eficientes y oportunas a tus necesidades.'
    },
    { 
      src: 'https://i.ibb.co/bjHrKqVG/descarga-4.png', 
      alt: 'Visualización de datos y redes',
      title: () => "Innovación y Futuro",
      description: 'Implementando las mejores tecnologías para impulsar el crecimiento y la eficiencia.'
    },
    { 
      src: 'https://i.ibb.co/BVbLmFzb/descarga-2.png', 
      alt: 'Oficina moderna',
      title: () => "Un Entorno para Crecer",
      description: 'Fomentando un espacio de trabajo moderno y colaborativo para el desarrollo profesional.'
    },
];

const allServices = [
  {
    icon: FileText,
    title: "Gestión de Actas",
    description: "Centraliza y gestiona las actas de mantenimiento, entrega y retiro de equipos de forma digital y eficiente.",
    imageUrl: 'https://i.ibb.co/jvDddSLQ/descarga-20.png',
    dataAiHint: "team meeting",
    href: "/mantenimiento",
    roles: ['ADMIN', 'AUXILIAR DE SERVICIO TI']
  },
  {
    icon: Package,
    title: "Actas de Entregas y Retiro",
    description: "Registra y controla la asignación y devolución de equipos tecnológicos de forma segura y digital.",
    imageUrl: 'https://i.ibb.co/bjB11Xcv/descarga-27.png',
    dataAiHint: 'document management',
    href: "/actas-entrega-retiro",
    roles: ['ADMIN']
  },
   {
    icon: Truck,
    title: "Remisiones",
    description: "Crea y gestiona guías de remisión para el transporte de equipos y documentos entre sedes.",
    imageUrl: 'https://i.ibb.co/W4jRJGbW/descarga-28.png',
    dataAiHint: 'delivery truck',
    href: "/remisiones/historial",
    roles: ['ADMIN']
  },
  {
    icon: Archive,
    title: "Inventario",
    description: "Consulta y administra el inventario de activos tecnológicos de la organización.",
    imageUrl: 'https://i.ibb.co/YFwy3rzp/1654526700570.jpg',
    dataAiHint: 'network servers',
    href: "/inventario",
    roles: ['ADMIN']
  },
   {
    icon: Landmark,
    title: "Financiera",
    description: "Gestiona solicitudes de viáticos y otros procesos financieros del departamento de TI.",
    imageUrl: 'https://i.ibb.co/ZRdhRNcr/descarga-31.png',
    dataAiHint: 'financial chart',
    href: "/financiera",
    roles: ['ADMIN']
  },
  {
    icon: ShoppingCart,
    title: "e-lab Tienda",
    description: "Solicita componentes y periféricos de TI a través de nuestra tienda interna.",
    imageUrl: 'https://i.ibb.co/8nWRnZKQ/image.png',
    dataAiHint: 'online store',
    href: "/elab",
    roles: ['ADMIN']
  },
  {
    icon: Presentation,
    title: "Presentaciones",
    description: "Accede a presentaciones de proyectos, flujos de trabajo y material de capacitación.",
    imageUrl: 'https://i.ibb.co/Jj6zMPQx/descarga-33.png',
    dataAiHint: 'presentation slides',
    href: "/presentacion",
    roles: ['ADMIN', 'AUXILIAR DE SERVICIO TI']
  },
  {
    icon: Package,
    title: "Préstamo de Equipo",
    description: "Solicita y gestiona el préstamo de equipos tecnológicos para eventos o necesidades temporales.",
    imageUrl: 'https://i.ibb.co/xSCfT7qv/hardware1.png',
    dataAiHint: 'laptop loan',
    href: "/solicitud-prestamo",
    roles: ['ADMIN', 'AUXILIAR DE SERVICIO TI']
  },
];


export default function MainMenuPage() {
    const router = useRouter();
    const [loading, setLoading] = useState(true);
    const [userName, setUserName] = useState('');
    const [userRole, setUserRole] = useState('');
    const [api, setApi] = useState<CarouselApi>()
    const [current, setCurrent] = useState(0)
    const [count, setCount] = useState(0)
    const [isChatOpen, setIsChatOpen] = useState(false);


    useEffect(() => {
        if (!api) {
            return
        }

        setCount(api.scrollSnapList().length)
        setCurrent(api.selectedScrollSnap() + 1)

        api.on("select", () => {
            setCurrent(api.selectedScrollSnap() + 1)
        })
    }, [api])


    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, async (user) => {
            if (user) {
                const profile = await getUserProfile(user.uid);
                setUserName(profile?.displayName || user.displayName || 'Usuario');
                setUserRole(profile?.cargo || '');
                setLoading(false);
            } else {
                // If not logged in, show the public main page
                setUserName('Invitado');
                setUserRole('PUBLIC'); // A generic role for non-logged-in users
                setLoading(false);
            }
        });

        return () => unsubscribe();
    }, []);
    
    const services = allServices.filter(service => {
        if (userRole === 'ADMINISTRADOR') return true;
        if (userRole === 'AUXILIAR DE SERVICIO TI') {
            return service.roles.includes('AUXILIAR DE SERVICIO TI');
        }
        // Add more role checks here if needed
        return true; // Default to showing all for other roles or if role is not set
    });

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-screen">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
            </div>
        );
    }

    return (
        <div className="w-full space-y-8">
            
            <header className="relative w-full overflow-hidden rounded-lg">
                 <Carousel
                    setApi={setApi}
                    plugins={[
                        Autoplay({ delay: 5000, stopOnInteraction: true }),
                    ]}
                    opts={{ loop: true }}
                    className="w-full"
                >
                    <CarouselContent>
                        {carouselItems.map((item, index) => (
                             <CarouselItem key={index}>
                                <div className="h-64 w-full relative">
                                    <Image
                                        src={item.src}
                                        alt={item.alt}
                                        fill
                                        className="object-cover"
                                        priority={index === 0}
                                    />
                                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent z-10" />
                                     <div className="absolute inset-0 flex flex-col justify-end items-start text-white p-8 z-20">
                                         <div className="relative">
                                            <h1 className="text-2xl md:text-3xl font-bold tracking-tight" style={{ textShadow: '2px 2px 4px rgba(0,0,0,0.7)' }}>
                                                {item.title(userName)}
                                            </h1>
                                            <p className="mt-2 text-base md:text-lg max-w-2xl" style={{ textShadow: '1px 1px 3px rgba(0,0,0,0.7)' }}>
                                                {item.description}
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            </CarouselItem>
                        ))}
                    </CarouselContent>
                    <div className="absolute bottom-4 left-0 right-0 z-20">
                        <div className="flex items-center justify-center gap-2">
                             {Array.from({ length: count }).map((_, i) => (
                                <button
                                    key={i}
                                    onClick={() => api?.scrollTo(i)}
                                    className={cn(
                                        "h-2 w-2 rounded-full transition-all duration-300",
                                        i + 1 === current ? "w-4 bg-white" : "bg-white/50 hover:bg-white"
                                    )}
                                />
                            ))}
                        </div>
                    </div>
                </Carousel>
            </header>
            
             <section className="py-8">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
                    {services.map((service) => (
                        <div key={service.title} className="group flex flex-col items-center">
                             <div className="relative w-full h-40 mb-4 rounded-md overflow-hidden">
                                <Image
                                    src={service.imageUrl}
                                    alt={service.title}
                                    fill
                                    className="object-cover transition-transform duration-300 group-hover:scale-105"
                                    data-ai-hint={service.dataAiHint}
                                />
                            </div>
                            <h3 className="text-xl font-semibold text-gray-800">{service.title}</h3>
                            <p className="text-sm text-muted-foreground mt-2 text-center flex-grow">{service.description}</p>
                             <Button asChild variant="outline" className="mt-4 bg-black text-white hover:bg-black/80">
                                <Link href={service.href}>SABER MÁS...</Link>
                            </Button>
                        </div>
                    ))}
                    {userRole === 'ADMINISTRADOR' && <AdminCard />}
                </div>
            </section>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <TeamMembersCard />
            </div>

            <div className="fixed bottom-6 right-6 z-40 flex flex-col items-center gap-3">
                 <button
                    onClick={() => setIsChatOpen(true)}
                    className="bg-primary text-primary-foreground rounded-full p-4 shadow-lg hover:bg-primary/90 transition-transform hover:scale-110"
                    aria-label="Abrir asistente de TI"
                >
                    <MessageSquare className="h-6 w-6" />
                </button>
            </div>
            
            <FloatingChat isOpen={isChatOpen} onClose={() => setIsChatOpen(false)} />
        </div>
    );
}
