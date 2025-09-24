
"use client";

import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { KeyRound, FileSignature, Globe, MessageSquare, Palette, Cloud, Mail, CheckCircle, MonitorPlay, Users, BookOpen, Video, Wrench, BrainCircuit, Gavel, Smartphone, Lightbulb, PlayCircle, File, Award, Star, MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useEffect, useState, useMemo } from "react";
import { auth } from "@/lib/firebase";
import { getUserCourseProgress } from "@/lib/actions";
import { onAuthStateChanged } from "firebase/auth";
import Image from "next/image";
import { cn } from "@/lib/utils";
import { CourseProgressIndicator } from "@/components/course-progress-indicator";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";

const lessonModules = [
  {
    title: "Introducción y Acceso",
    lessons: [
      { id: 'sistemas', title: "Inducción de Sistemas", href: "/curso-induccion/sistemas/buen-uso", icon: FileSignature, description: "Políticas y buen uso de los recursos tecnológicos." },
      { id: 'dominio', title: "Ingreso al Dominio", href: "/curso-induccion/dominio", icon: Globe, description: "Aprende a acceder a la red corporativa." },
      { id: 'contrasena', title: "Cambio de Contraseña", href: "/curso-induccion/contrasena", icon: KeyRound, description: "Mantén tu cuenta segura." },
    ]
  },
  {
    title: "Soporte y Herramientas",
    lessons: [
      { id: 'jira', title: "Centro de Servicios (Jira)", href: "/curso-induccion/jira", icon: MessageSquare, description: "Cómo solicitar soporte y reportar incidentes." },
      { id: 'teamviewer', title: "TeamViewer", href: "/curso-induccion/teamviewer", icon: Users, description: "Uso de la herramienta para soporte remoto." },
    ]
  },
  {
    title: "Herramientas de Colaboración (Microsoft 365)",
    lessons: [
      { id: 'marca', title: "Personalización de Marca", href: "/curso-induccion/marca", icon: Palette, description: "Uso correcto de la identidad visual de la empresa." },
      { id: 'onedrive', title: "OneDrive", href: "/curso-induccion/onedrive/conceptos", icon: Cloud, description: "Manejo y respaldo de archivos en la nube." },
      { id: 'outlook', title: "Outlook", href: "/curso-induccion/outlook/agregar-cuenta", icon: Mail, description: "Configuración y uso del correo electrónico." },
    ]
  },
   {
    title: "Pasos Finales",
    lessons: [
      { id: 'foro', title: "Foro de Preguntas", href: "/curso-induccion/foro", icon: MessageCircle, description: "Comparte tus dudas y consulta las de otros." },
      { id: 'valoracion', title: "Valoración del Curso", href: "/curso-induccion/valoracion", icon: Star, description: "Ayúdanos a mejorar con tu opinión." },
      { id: 'evaluacion', title: "Evaluación Final", href: "/curso-induccion/evaluacion", icon: Award, description: "Demuestra lo aprendido y obtén tu certificado." },
    ]
  },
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

  const getIsLessonCompleted = (lessonId: string) => {
      if (lessonId === 'onedrive') {
          return ['onedrive-conceptos', 'onedrive-configuracion', 'onedrive-movil'].every(sub => completedLessons.includes(sub));
      }
      if (lessonId === 'outlook') {
          return ['outlook-agregar-cuenta', 'outlook-correos', 'outlook-adjuntos', 'outlook-recuperar', 'outlook-firma'].every(sub => completedLessons.includes(sub));
      }
      return completedLessons.includes(lessonId);
  }

  return (
    <div className="w-full space-y-6">
       <header className="relative w-full h-52 bg-cover bg-center rounded-lg overflow-hidden flex flex-col justify-center items-center text-white">
            <Image
              src="https://i.ibb.co/VvzSZgM/descarga-1.png"
              alt="Bienvenida al Campus TI"
              fill
              className="object-cover"
              data-ai-hint="welcome banner"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
            <div className="relative z-10 text-center p-4">
                <Image src="https://i.ibb.co/VWKHwtkh/logo-mutualser.png" alt="Mutualser Logo" width={200} height={80} className="object-contain mx-auto mb-4" />
                <h1 className="text-xl md:text-2xl font-bold tracking-tight">BIENVENIDOS AL CAMPUS DE TECNOLOGÍA DE INFORMACIÓN</h1>
                <p className="text-sm md:text-base text-white/90 mt-1">- Educación sin límites -</p>
            </div>
        </header>

        <CourseProgressIndicator />

        <Card>
          <CardHeader>
            <CardTitle>Inducción General TI</CardTitle>
            <CardDescription>Explora los módulos para comenzar tu aprendizaje sobre nuestras herramientas y procesos.</CardDescription>
          </CardHeader>
          <CardContent>
            <Accordion type="multiple" defaultValue={['Introducción y Acceso']} className="w-full">
              {lessonModules.map((module) => (
                <AccordionItem value={module.title} key={module.title}>
                  <AccordionTrigger className="text-lg font-semibold hover:no-underline">
                    <div className="flex items-center gap-3">
                      <div className="bg-primary/10 p-2 rounded-full">
                        <Wrench className="h-5 w-5 text-primary" />
                      </div>
                      <span>{module.title}</span>
                    </div>
                  </AccordionTrigger>
                  <AccordionContent className="pt-2 pl-4">
                    <div className="space-y-3">
                      {module.lessons.map((lesson) => {
                        const isCompleted = getIsLessonCompleted(lesson.id);
                        return (
                          <Link href={lesson.href} key={lesson.id} className="block">
                            <div className="flex items-center p-3 group hover:bg-muted/50 transition-colors duration-200 cursor-pointer rounded-md border">
                                <lesson.icon className="h-5 w-5 text-gray-500 mr-4" />
                                <div className="flex-grow">
                                    <p className="font-semibold text-gray-800 group-hover:text-primary">{lesson.title}</p>
                                    <p className="text-xs text-muted-foreground">{lesson.description}</p>
                                </div>
                                {isCompleted && <CheckCircle className="h-5 w-5 text-green-500" />}
                            </div>
                          </Link>
                        )
                      })}
                    </div>
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </CardContent>
        </Card>
    </div>
  );
}
