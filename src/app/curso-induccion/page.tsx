
"use client";

import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { KeyRound, FileSignature, Globe, MessageSquare, Palette, Cloud, Mail, ArrowRight, CheckCircle, MonitorPlay, Users, BookOpen, Video, Wrench, BrainCircuit, Gavel, Smartphone, Lightbulb } from "lucide-react";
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

const knowledgeLines = [
  {
    title: "Tecnología de la Información",
    description: "Cursos relacionados con tecnología, sistemas y herramientas ofimáticas.",
    courses: 21, // Placeholder
    icon: BrainCircuit,
    color: "bg-green-500",
    href: "/curso-induccion/sistemas"
  },
  {
    title: "Campus Derecho",
    description: "Normativas, leyes y aspectos jurídicos relevantes.",
    courses: 1, // Placeholder
    icon: Gavel,
    color: "bg-purple-700",
    href: "#"
  },
  {
    title: "Campus Movile",
    description: "Políticas y gestión de la telefonía móvil corporativa.",
    courses: 1, // Placeholder
    icon: Smartphone,
    color: "bg-orange-500",
    href: "#"
  },
  {
    title: "Cursos Corporativos",
    description: "Capacitaciones generales para todos los colaboradores.",
    courses: 32, // Placeholder
    icon: Lightbulb,
    color: "bg-blue-500",
    href: "#"
  },
];


const carouselImages = [
    { src: 'https://i.ibb.co/tPHwFY1p/descarga-34.png', alt: 'Estudiantes en ceremonia', dataAiHint: 'graduation ceremony' },
    { src: 'https://i.ibb.co/kVC9B4ML/Benefits-of-Digital-Transformation-in-Education.jpg', alt: 'Campus universitario', dataAiHint: 'university campus' },
    { src: 'https://i.ibb.co/m5xBdv5s/descarga-37.png', alt: 'E-learning', dataAiHint: 'e-learning' },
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
      
      <div className="text-center space-y-2">
          <h2 className="text-3xl font-bold">Líneas de Conocimiento</h2>
          <p className="text-muted-foreground">Todas nuestras líneas de Conocimientos se enumeran a continuación.</p>
      </div>

       <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {knowledgeLines.map((line) => (
            <Card key={line.title} className="overflow-hidden group hover:shadow-xl transition-shadow duration-300">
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
        ))}
       </div>

    </div>
  );
}
