
"use client";

import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { KeyRound, FileSignature, Globe, MessageSquare, Palette, Cloud, Mail, ArrowRight, CheckCircle, MonitorPlay, Users, BookOpen, Video, Wrench } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useEffect, useState, useMemo } from "react";
import { auth } from "@/lib/firebase";
import { getUserCourseProgress } from "@/lib/actions";
import { onAuthStateChanged } from "firebase/auth";
import Image from "next/image";
import { Carousel, CarouselContent, CarouselItem } from "@/components/ui/carousel";
import Autoplay from "embla-carousel-autoplay";

const lessons = [
  { id: 'sistemas', title: "Inducción de Sistemas", href: "/curso-induccion/sistemas", icon: FileSignature, description: "Políticas y buen uso de los recursos tecnológicos." },
  { id: 'dominio', title: "Ingreso al Dominio", href: "/curso-induccion/dominio", icon: Globe, description: "Aprende a acceder a la red corporativa." },
  { id: 'contrasena', title: "Cambio de Contraseña", href: "/curso-induccion/contrasena", icon: KeyRound, description: "Mantén tu cuenta segura." },
  { id: 'jira', title: "Centro de Servicios (Jira)", href: "/curso-induccion/jira", icon: MessageSquare, description: "Cómo solicitar soporte y reportar incidentes." },
  { id: 'teamviewer', title: "TeamViewer", href: "/curso-induccion/teamviewer", icon: Users, description: "Uso de la herramienta para soporte remoto." },
  { id: 'marca', title: "Personalización de Marca", href: "/curso-induccion/marca", icon: Palette, description: "Uso correcto de la identidad visual de la empresa." },
  { 
    id: 'onedrive', 
    title: "OneDrive", 
    href: "/curso-induccion/onedrive/conceptos", 
    icon: Cloud, 
    description: "Manejo y respaldo de archivos en la nube.",
    subLessons: [
      { id: 'onedrive-conceptos' },
      { id: 'onedrive-configuracion' },
      { id: 'onedrive-movil' },
    ]
  },
  { 
    id: 'outlook', 
    title: "Outlook", 
    href: "/curso-induccion/outlook/agregar-cuenta", 
    icon: Mail, 
    description: "Configuración y uso del correo electrónico.",
    subLessons: [
      { id: 'outlook-agregar-cuenta' },
      { id: 'outlook-correos' },
      { id: 'outlook-adjuntos' },
      { id: 'outlook-recuperar' },
      { id: 'outlook-firma' },
    ]
  },
];

const carouselImages = [
    { src: 'https://picsum.photos/seed/grad1/1200/400', alt: 'Estudiantes en ceremonia', dataAiHint: 'graduation ceremony' },
    { src: 'https://picsum.photos/seed/grad2/1200/400', alt: 'Campus universitario', dataAiHint: 'university campus' },
];

export default function InductionCoursePage() {
  const [completedLessons, setCompletedLessons] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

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

  const totalLessonsCount = useMemo(() => lessons.reduce((acc, lesson) => acc + (lesson.subLessons?.length || 1), 0), []);
  
  const completedLessonsCount = useMemo(() => {
      return lessons.reduce((acc, lesson) => {
          if (lesson.subLessons) {
              return acc + lesson.subLessons.filter(sub => completedLessons.includes(sub.id)).length;
          }
          return acc + (completedLessons.includes(lesson.id) ? 1 : 0);
      }, 0);
  }, [completedLessons]);
  
  const progress = totalLessonsCount > 0 ? (completedLessonsCount / totalLessonsCount) * 100 : 0;

  return (
    <div className="w-full space-y-8">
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
                    <h1 className="text-3xl md:text-5xl font-bold tracking-tight" style={{ textShadow: '2px 2px 6px rgba(0,0,0,0.7)' }}>
                        COMIENCE DESDE YA NUESTROS CURSOS
                    </h1>
                     <Button className="mt-6 bg-yellow-500 hover:bg-yellow-600 text-black font-bold text-lg px-8 py-6 rounded-full">
                        ÚNETE AHORA
                    </Button>
                </div>
              </div>
            </CarouselItem>
          ))}
        </CarouselContent>
      </Carousel>
      
      <div className="space-y-2 text-center">
        <h2 className="text-2xl font-bold tracking-tight">COMPETENCIAS BÁSICAS TECNOLÓGICAS Y OFIMÁTICAS</h2>
        <p className="text-muted-foreground">Bienvenido/a. Selecciona una lección para comenzar tu aprendizaje.</p>
      </div>

       <Card className="max-w-4xl mx-auto">
         <CardHeader>
           <CardTitle>Progreso del Curso</CardTitle>
           <CardDescription>Has completado {completedLessonsCount} de {totalLessonsCount} lecciones.</CardDescription>
         </CardHeader>
         <CardContent>
           <Progress value={progress} className="w-full h-2" />
           <p className="text-sm text-muted-foreground text-center mt-2">{Math.round(progress)}% completado</p>
         </CardContent>
       </Card>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {lessons.map((lesson) => {
          const isModuleCompleted = lesson.subLessons 
            ? lesson.subLessons.every(sub => completedLessons.includes(sub.id))
            : completedLessons.includes(lesson.id);

          return (
            <Card key={lesson.id} className="flex flex-col group hover:border-primary transition-all duration-300 hover:shadow-xl hover:-translate-y-2">
              <CardHeader className="flex-grow">
                <div className="flex justify-between items-start">
                  <div className="bg-primary/10 text-primary w-fit p-3 rounded-full mb-4">
                      <lesson.icon className="h-8 w-8" />
                  </div>
                  {isModuleCompleted && (
                    <div className="flex items-center gap-1 text-green-600 bg-green-100 px-2 py-1 rounded-full text-xs font-semibold">
                      <CheckCircle className="h-4 w-4" />
                      <span>Completado</span>
                    </div>
                  )}
                </div>
                <CardTitle>{lesson.title}</CardTitle>
                <CardDescription>{lesson.description}</CardDescription>
              </CardHeader>
              <CardContent>
                <Button asChild variant="outline" className="w-full group-hover:bg-primary group-hover:text-primary-foreground transition-colors duration-300">
                  <Link href={lesson.href}>
                    {isModuleCompleted ? 'Repasar Lección' : 'Iniciar Lección'} <ArrowRight className="ml-2 h-4 w-4" />
                  </Link>
                </Button>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
