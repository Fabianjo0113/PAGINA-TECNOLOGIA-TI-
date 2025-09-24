
"use client";

import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { KeyRound, FileSignature, Globe, MessageSquare, Palette, Cloud, Mail, CheckCircle, MonitorPlay, Users, BookOpen, Video, Wrench, BrainCircuit, Gavel, Smartphone, Lightbulb, PlayCircle, File } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useEffect, useState, useMemo } from "react";
import { auth } from "@/lib/firebase";
import { getUserCourseProgress } from "@/lib/actions";
import { onAuthStateChanged } from "firebase/auth";
import Image from "next/image";
import { cn } from "@/lib/utils";
import { CourseProgressIndicator } from "@/components/course-progress-indicator";

const lessonModules = [
  {
    title: "Introducción y Acceso",
    lessons: [
      { id: 'sistemas', title: "Inducción de Sistemas", href: "/curso-induccion/sistemas", icon: FileSignature, description: "Políticas y buen uso de los recursos tecnológicos." },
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
  }
];

export default function CampusTIPage() {
  const [completedLessons, setCompletedLessons] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  const allLessons = useMemo(() => lessonModules.flatMap(module => module.lessons), []);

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
      // For grouped lessons like OneDrive and Outlook, we can define completion differently if needed.
      // For now, we just check the main ID, but this could be adapted.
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
        <header className="relative w-full overflow-hidden rounded-lg bg-gray-100 dark:bg-gray-800 border">
            <Image
              src="https://i.ibb.co/VvzSZgM/descarga-1.png"
              alt="Bienvenida"
              width={1200}
              height={250}
              className="w-full h-auto object-cover"
              data-ai-hint="welcome banner"
            />
        </header>

        <CourseProgressIndicator />

        <div className="space-y-6">
            {lessonModules.map((module) => (
                <div key={module.title}>
                    <div className="flex items-center gap-3 mb-4">
                        <div className="w-1 h-8 bg-blue-500 rounded-full" />
                        <h2 className="text-2xl font-bold">{module.title}</h2>
                    </div>
                    <div className="space-y-3">
                        {module.lessons.map((lesson) => {
                             const isCompleted = getIsLessonCompleted(lesson.id);
                             return (
                                <Link href={lesson.href} key={lesson.id}>
                                    <Card className="flex items-center p-4 group hover:bg-muted/50 transition-colors duration-200 cursor-pointer">
                                         <lesson.icon className="h-5 w-5 text-gray-500 mr-4" />
                                         <div className="flex-grow">
                                             <p className="font-semibold text-gray-800 group-hover:text-primary">{lesson.title}</p>
                                         </div>
                                         {isCompleted && <CheckCircle className="h-5 w-5 text-green-500" />}
                                    </Card>
                                </Link>
                             )
                        })}
                    </div>
                </div>
            ))}
        </div>
    </div>
  );
}
