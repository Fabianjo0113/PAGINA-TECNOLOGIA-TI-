"use client";

import React, { useEffect, useState, useRef } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { LucideIcon, FilePlus, Landmark, Archive, Loader2, Phone, Server, Share2, Lightbulb } from 'lucide-react';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { getUserProfile } from '@/app/actions';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { TeamMembersCard } from '@/components/team-members-card';
import { QuickAccessCard } from '@/components/quick-access-card';
import { Carousel, CarouselContent, CarouselItem, CarouselApi } from "@/components/ui/carousel";
import Autoplay from "embla-carousel-autoplay";
import { cn } from '@/lib/utils';
import Fade from "embla-carousel-fade"


const carouselItems = [
    { 
      src: 'https://i.ibb.co/L0fT1S0/productos.png', 
      alt: 'Bienvenida al portal de TI',
      title: (name: string) => `Hola, ${name}`,
      description: 'Bienvenido al Portal de Gestión Integral de TI.'
    },
    { 
      src: 'https://i.ibb.co/S4537P7C/descarga-6.png', 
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
    icon: Phone,
    title: "Telefonía IP",
    description: "Ahorra hasta un 70% de los costos en telefonía convencional, maximiza la funcionalidad de tus operaciones.",
    imageUrl: "https://picsum.photos/seed/telephony/600/400",
    aiHint: "office phone"
  },
  {
    icon: Share2,
    title: "Redes",
    description: "Además aumenta la velocidad de transferencia y reducen los costos de estas operaciones.",
    imageUrl: "https://picsum.photos/seed/networking/600/400",
    aiHint: "network servers"
  },
  {
    icon: Server,
    title: "Servidores",
    description: "Ideales para manejar grandes cargas de trabajo y gran número de aplicaciones. Ayuda a tu empresa a simplificar la infraestructura de TI.",
    imageUrl: "https://picsum.photos/seed/servers/600/400",
    aiHint: "server hardware"
  },
  {
    icon: Lightbulb,
    title: "Ahorro de energía",
    description: "La eficiencia energética en las empresas es uno de los mayores retos que las empresas enfrentan.",
    imageUrl: "https://picsum.photos/seed/energy/600/400",
    aiHint: "modern building"
  }
];

export default function MainMenuPage() {
    const router = useRouter();
    const [loading, setLoading] = useState(true);
    const [userName, setUserName] = useState('');
    const [api, setApi] = useState<CarouselApi>()
    const [current, setCurrent] = useState(0)
    const [count, setCount] = useState(0)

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
                <Loader2 className="h-12 w-12 animate-spin text-primary" />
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
                        Fade()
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
            
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2">
                    <QuickAccessCard />
                </div>
                <div>
                   <TeamMembersCard />
                </div>
            </div>

            <section className="py-8">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {services.map((service, index) => (
                  <Card key={index} className="overflow-hidden transition-shadow duration-300 hover:shadow-xl">
                    <CardContent className="p-0">
                      <div className="flex flex-col items-center text-center p-6">
                          <div className="relative w-full h-40 mb-4 rounded-md overflow-hidden">
                               <Image
                                   src={service.imageUrl}
                                   alt={service.title}
                                   fill
                                   className="object-cover"
                                   data-ai-hint={service.aiHint}
                               />
                          </div>
                          <h3 className="text-xl font-bold mb-2">{service.title}</h3>
                          <p className="text-muted-foreground text-sm mb-4 flex-grow">{service.description}</p>
                          <Button variant="outline">SABER MÁS...</Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </section>
        </div>
    );
}
