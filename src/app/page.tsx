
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
            <div className="w-full space-y-8 bg-white/80 backdrop-blur-sm p-6 md:p-10 rounded-xl shadow-lg">
                <header className="text-center">
                    <h1 className="text-4xl font-bold tracking-tight text-primary">
                        Bienvenidos al Portal de TI
                    </h1>
                    <p className="mt-2 text-lg text-muted-foreground">
                        Tu punto de acceso a herramientas, recursos y soporte.
                    </p>
                </header>
                
                <Carousel
                  plugins={[Autoplay({ delay: 5000, stopOnInteraction: true })]}
                  className="w-full max-w-4xl mx-auto"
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
    );
}
