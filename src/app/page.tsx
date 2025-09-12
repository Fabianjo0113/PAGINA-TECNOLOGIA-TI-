
"use client";

import React, { useEffect, useState, useRef } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { LucideIcon, FileText, Server, Share2, Lightbulb, Bot, MessageSquare, Truck, Archive, Landmark, ShoppingCart, Wand2, Presentation, Settings, Phone, Package } from 'lucide-react';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { getUserProfile } from '@/app/actions';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { TeamMembersCard } from '@/components/team-members-card';
import { Carousel, CarouselContent, CarouselItem, CarouselApi } from "@/components/ui/carousel";
import Autoplay from "embla-carousel-autoplay";
import { cn } from '@/lib/utils';
import { FloatingChat } from '@/components/floating-chat';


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

const services = [
  {
    icon: FileText,
    title: "Gestión de Actas",
    description: "Centraliza y gestiona las actas de mantenimiento, entrega y retiro de equipos de forma digital y eficiente.",
    imageUrl: 'https://i.ibb.co/jvDddSLQ/descarga-20.png',
    dataAiHint: "team meeting",
    href: "/actas",
  },
  {
    icon: Package,
    title: "Actas de Entregas y Retiro",
    description: "Registra y controla la asignación y devolución de equipos tecnológicos de forma segura y digital.",
    imageUrl: 'https://i.ibb.co/bjB11Xcv/descarga-27.png',
    dataAiHint: 'document management',
    href: "/actas-entrega-retiro",
  },
   {
    icon: Truck,
    title: "Remisiones",
    description: "Crea y gestiona guías de remisión para el transporte de equipos y documentos entre sedes.",
    imageUrl: 'https://i.ibb.co/W4jRJGbW/descarga-28.png',
    dataAiHint: 'delivery truck',
    href: "/remisiones/historial",
  },
  {
    icon: Archive,
    title: "Inventario",
    description: "Consulta y administra el inventario de activos tecnológicos de la organización.",
    imageUrl: 'https://i.ibb.co/YFwy3rzp/1654526700570.jpg',
    dataAiHint: 'network servers',
    href: "/inventario",
  },
   {
    icon: Landmark,
    title: "Financiera",
    description: "Gestiona solicitudes de viáticos y otros procesos financieros del departamento de TI.",
    imageUrl: 'https://i.ibb.co/ZRdhRNcr/descarga-31.png',
    dataAiHint: 'financial chart',
    href: "/financiera",
  },
  {
    icon: ShoppingCart,
    title: "e-lab Tienda",
    description: "Solicita componentes y periféricos de TI a través de nuestra tienda interna.",
    imageUrl: 'https://i.ibb.co/8nWRnZKQ/image.png',
    dataAiHint: 'online store',
    href: "/elab",
  },
  {
    icon: Presentation,
    title: "Presentaciones",
    description: "Accede a presentaciones de proyectos, flujos de trabajo y material de capacitación.",
    imageUrl: 'https://i.ibb.co/Jj6zMPQx/descarga-33.png',
    dataAiHint: 'presentation slides',
    href: "/presentacion",
  },
  {
    icon: Settings,
    title: "Administración",
    description: "Gestiona usuarios, permisos y accede a reportes avanzados de la plataforma.",
    imageUrl: 'https://picsum.photos/seed/admin/600/400',
    dataAiHint: 'dashboard analytics',
    href: "/admin/users",
  },
];


export default function MainMenuPage() {
    const router = useRouter();
    const [loading, setLoading] = useState(true);
    const [userName, setUserName] = useState('');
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
                if (profile) {
                    setUserName(profile.displayName || user.displayName || 'Usuario');
                    if (profile.cargo === 'AUXILIAR DE SERVICIO TI') {
                        router.replace('/mantenimiento');
                    } else {
                        setLoading(false);
                    }
                } else {
                    setUserName(user.displayName || 'Usuario');
                    setLoading(false);
                }
            } else {
                router.replace('/login');
            }
        });

        return () => unsubscribe();
    }, [router]);
    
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
                <a
                    href="https://wa.me/573204991195" // Reemplaza con tu número de WhatsApp
                    target="_blank"
                    rel="noopener noreferrer"
                    className="bg-green-500 text-white rounded-full p-4 shadow-lg hover:bg-green-600 transition-transform hover:scale-110"
                    aria-label="Contactar por WhatsApp"
                >
                    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.894 11.892-1.99 0-3.903-.52-5.58-1.485l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.371-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01s-.521.074-.794.371c-.272.296-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.626.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414z"/></svg>
                </a>
            </div>
            
            <FloatingChat isOpen={isChatOpen} onClose={() => setIsChatOpen(false)} />
        </div>
    );
}
