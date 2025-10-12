
"use client";

import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { BrainCircuit } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useEffect, useState, useMemo } from "react";
import { auth } from "@/lib/firebase";
import { getUserCourseProgress } from "@/lib/actions";
import { onAuthStateChanged } from "firebase/auth";
import Image from "next/image";
import { Carousel, CarouselContent, CarouselItem } from "@/components/ui/carousel";
import Autoplay from "embla-carousel-autoplay";

const knowledgeLines = [
  {
    title: "Tecnología de la Información",
    description: "Cursos relacionados con tecnología, sistemas y herramientas ofimáticas.",
    courses: 21, // Placeholder
    icon: BrainCircuit,
    color: "bg-green-500",
    href: "/curso-induccion/sistemas"
  },
];


const carouselImages = [
    { src: 'https://i.ibb.co/tPHwFYp/descarga-34.png', alt: 'Estudiantes en ceremonia', dataAiHint: 'graduation ceremony' },
    { src: 'https://i.ibb.co/kVC9B4ML/Benefits-of-Digital-Transformation-in-Education.jpg', alt: 'Campus universitario', dataAiHint: 'university campus' },
    { src: 'https://i.ibb.co/m5xBdv5s/descarga-37.png', alt: 'E-learning', dataAiHint: 'e-learning' },
];

export default function InductionCoursePage() {
  const [completedLessons, setCompletedLessons] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  const lessons = useMemo(() => [
      { id: 'sistemas' }, { id: 'dominio' }, { id: 'contrasena' }, { id: 'jira' },
      { id: 'teamviewer' }, { id: 'marca' }, { id: 'onedrive-conceptos' },
      { id: 'onedrive-configuracion' }, { id: 'onedrive-movil' }, { id: 'outlook-agregar-cuenta' },
      { id: 'outlook-correos' }, { id: 'outlook-adjuntos' }, { id: 'outlook-recuperar' }, { id: 'outlook-firma' },
  ], []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        const progress = await getUserCourseProgress(user.uid);
        setCompletedLessons(progress);
      }
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const totalLessonsCount = lessons.length;
  const completedLessonsCount = completedLessons.length;
  const progress = totalLessonsCount > 0 ? (completedLessonsCount / totalLessonsCount) * 100 : 0;

  return (
    <div className="w-full space-y-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight">Campus Virtual</h1>
        <p className="text-muted-foreground">Bienvenido a tu centro de aprendizaje y desarrollo.</p>
      </header>

      <Carousel
        opts={{ loop: true }}
        plugins={[Autoplay({ delay: 5000, stopOnInteraction: false })]}
        className="w-full rounded-lg overflow-hidden"
      >
        <CarouselContent>
          {carouselImages.map((img, index) => (
            <CarouselItem key={index}>
              <div className="h-72 w-full relative">
                <Image src={img.src} alt={img.alt} fill className="object-cover" data-ai-hint={img.dataAiHint} />
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent z-10" />
                <div className="absolute inset-0 flex flex-col justify-center items-center text-white z-20 p-8 text-center">
                    <h2 className="text-3xl md:text-5xl font-bold tracking-tight" style={{ textShadow: '2px 2px 6px rgba(0,0,0,0.7)' }}>
                        COMIENCE DESDE YA NUESTROS CURSOS
                    </h2>
                     <Button className="mt-6 bg-yellow-500 hover:bg-yellow-600 text-black font-bold text-lg px-8 py-6 rounded-full">
                        ÚNETE AHORA
                    </Button>
                </div>
              </div>
            </CarouselItem>
          ))}
        </CarouselContent>
      </Carousel>
      
      <div className="text-center space-y-2">
          <h2 className="text-3xl font-bold">Líneas de Conocimiento</h2>
          <p className="text-muted-foreground">Todas nuestras líneas de Conocimientos se enumeran a continuación.</p>
      </div>

       <div className="flex justify-center">
        {knowledgeLines.map((line) => (
            <div key={line.title} className="max-w-sm">
                <Card className="overflow-hidden group hover:shadow-xl transition-shadow duration-300">
                    <Link href={line.href}>
                        <div className={`h-40 flex items-center justify-center ${line.color}`}>
                            <line.icon className="h-20 w-20 text-white/80" />
                        </div>
                        <CardHeader>
                            <CardTitle>{line.title}</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <p className="text-sm text-muted-foreground">{`Más...`}</p>
                            <p className="text-sm mt-2">{line.courses} cursos</p>
                        </CardContent>
                    </Link>
                </Card>
            </div>
        ))}
       </div>

    </div>
  );
}
