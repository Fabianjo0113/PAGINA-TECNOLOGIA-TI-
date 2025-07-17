
"use client";

import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from "@/components/ui/carousel";
import Autoplay from "embla-carousel-autoplay";
import Image from 'next/image';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { ArrowRight } from 'lucide-react';

const sliderImages = [
  { src: "https://i.ibb.co/ycprfCg/descarga-4.png", alt: "Imagen de soporte técnico" },
  { src: "https://i.ibb.co/G4VB9Yt0/computer-1185569-1920-cke.jpg", alt: "Imagen de computadora" },
  { src: "https://i.ibb.co/B5JSkzLq/dispositivos-perifericos-entrada.jpg", alt: "Imagen de periféricos" },
];

export default function MainMenuPage() {
    return (
        <div
            className="w-full min-h-full p-4 md:p-8 flex items-center justify-center"
            style={{
                backgroundImage: "url('https://i.ibb.co/VYSxwZdQ/9744.png')",
                backgroundSize: 'cover',
                backgroundPosition: 'center',
                backgroundRepeat: 'no-repeat',
            }}
        >
            <div className="w-full max-w-5xl mx-auto">
                <header 
                    className="relative text-center rounded-t-xl overflow-hidden h-64 flex flex-col justify-center items-center text-white p-4"
                >
                    <Image
                        src="https://i.ibb.co/gZprWzjL/pngwing-com-1.png"
                        alt="Encabezado del Portal de TI"
                        layout="fill"
                        objectFit="cover"
                        className="z-0"
                        data-ai-hint="header image"
                    />
                    <div className="relative z-10 bg-black/50 p-6 rounded-lg">
                        <h1 className="text-4xl md:text-5xl font-bold tracking-tight">
                            Bienvenidos al Portal de TI
                        </h1>
                        <p className="mt-2 text-lg md:text-xl">
                            Tu punto de acceso a herramientas, recursos y soporte.
                        </p>
                    </div>
                </header>
                
                <div className="w-full space-y-8 bg-white/80 backdrop-blur-sm p-6 md:p-10 rounded-b-xl shadow-lg">
                    <Carousel
                      plugins={[Autoplay({ delay: 5000, stopOnInteraction: true })]}
                      className="w-full"
                      opts={{
                        loop: true,
                      }}
                    >
                      <CarouselContent>
                        {sliderImages.map((image, index) => (
                          <CarouselItem key={index}>
                            <Card>
                              <CardContent className="relative aspect-video flex items-center justify-center p-0 overflow-hidden rounded-lg">
                                <Image
                                  src={image.src}
                                  alt={image.alt}
                                  fill
                                  className="object-cover"
                                  data-ai-hint="technology office"
                                />
                              </CardContent>
                            </Card>
                          </CarouselItem>
                        ))}
                      </CarouselContent>
                      <CarouselPrevious className="hidden sm:flex" />
                      <CarouselNext className="hidden sm:flex" />
                    </Carousel>

                    <div className="text-center">
                         <Button asChild className="mt-6" size="lg">
                            <Link href="/curso-induccion">
                                Ir al Curso de Inducción <ArrowRight className="ml-2 h-4 w-4" />
                            </Link>
                        </Button>
                    </div>
                </div>
            </div>
        </div>
    );
}
