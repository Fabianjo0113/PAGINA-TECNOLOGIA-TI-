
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


const carouselImages = [
    { src: 'https://i.ibb.co/bR7GVs2n/digital-transformation-trends-enhancing-education-2023-768x403-jpg.webp', alt: 'Transformación Digital en Educación', dataAiHint: 'digital transformation education' },
    { src: 'https://i.ibb.co/gP1J6sR/descarga-36.png', alt: 'Programación y Desarrollo', dataAiHint: 'programming development' },
    { src: 'https://i.ibb.co/qYJqD2kx/descarga-35.png', alt: 'Fondo abstracto de tecnología', dataAiHint: 'abstract technology' },
];

export default function CampusTIPage() {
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
  
  const getIsLessonCompleted = (lessonId: string, subLessons?: { id: string }[]) => {
      if (subLessons) {
          return subLessons.every(sub => completedLessons.includes(sub.id));
      }
      return completedLessons.includes(lessonId);
  }

  return (
    <div className="w-full space-y-8">
      <header className="space-y-2">
        <div className="relative w-full h-40 rounded-lg overflow-hidden bg-gray-100">
          <Image src="https://i.ibb.co/qYJqD2kx/descarga-35.png" alt="Banner Plataforma de Educación Continua" fill className="object-cover" data-ai-hint="abstract background" />
          <div className="absolute inset-0 bg-black/20 flex flex-col justify-center items-center text-white text-center p-4">
            <h1 className="text-4xl font-bold">Plataforma de Educación Continua</h1>
            <p className="text-lg mt-1">Educación sin límites</p>
          </div>
        </div>
        <div className="bg-gray-100 dark:bg-gray-800 text-sm text-gray-600 dark:text-gray-300 px-4 py-2 rounded-b-lg">
          <Link href="/" className="hover:text-primary">Página Principal</Link>
          <span className="mx-2">→</span>
          <Link href="/curso-induccion" className="hover:text-primary">Cursos</Link>
          <span className="mx-2">→</span>
          <span className="font-semibold text-foreground">Campus TI</span>
        </div>
      </header>

      <div className="bg-indigo-900 text-white px-4 py-3 rounded-lg flex items-center justify-between">
        <h2 className="font-semibold">Categorías de curso: Campus TI</h2>
      </div>

       <Card className="!mt-0">
        <CardContent className="p-0">
            <div className="grid grid-cols-1 md:grid-cols-2">
                <div className="p-8 flex flex-col justify-center">
                    <Image src="https://i.ibb.co/VWKHwtkh/logo-mutualser.png" alt="PEC Logo" width={180} height={60} className="mb-4" data-ai-hint="logo company" />
                    <h2 className="text-4xl font-bold text-green-600 leading-tight">BIENVENIDOS AL CAMPUS DE</h2>
                    <h2 className="text-4xl font-bold text-green-600 leading-tight">TECNOLOGÍA DE INFORMACIÓN</h2>
                    <p className="mt-4 text-yellow-500 font-semibold">- Educación sin límites -</p>
                </div>
                <div className="relative h-64 md:h-auto">
                    <Image src="https://i.ibb.co/bR7GVs2n/digital-transformation-trends-enhancing-education-2023-768x403-jpg.webp" alt="Equipo de TI trabajando" fill className="object-cover" data-ai-hint="team working office" />
                </div>
            </div>
        </CardContent>
      </Card>
      
      <div className="space-y-2">
        <h2 className="text-2xl font-bold">Cursos Disponibles</h2>
        <p className="text-muted-foreground">Selecciona una lección para comenzar o continuar tu aprendizaje.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {lessons.map((lesson) => {
          const isCompleted = getIsLessonCompleted(lesson.id, lesson.subLessons);
          return (
            <Card key={lesson.id} className="flex flex-col group hover:border-primary transition-all duration-300 hover:shadow-xl hover:-translate-y-1">
              <CardHeader className="flex-grow">
                  <div className="flex justify-between items-start">
                    <div className="bg-primary/10 text-primary w-fit p-3 rounded-full mb-4">
                        <lesson.icon className="h-8 w-8" />
                    </div>
                    {isCompleted && <CheckCircle className="h-5 w-5 text-green-500" />}
                  </div>
                <CardTitle>{lesson.title}</CardTitle>
                <CardDescription>{lesson.description}</CardDescription>
              </CardHeader>
              <CardContent>
                <Button asChild variant="outline" className="w-full group-hover:bg-primary group-hover:text-primary-foreground transition-colors duration-300">
                  <Link href={lesson.href}>
                    {isCompleted ? "Repasar Lección" : "Comenzar"} <ArrowRight className="ml-2 h-4 w-4" />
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
