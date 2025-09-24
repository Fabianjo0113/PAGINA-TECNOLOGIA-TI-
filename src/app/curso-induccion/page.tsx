
"use client";

import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { KeyRound, FileSignature, Globe, MessageSquare, Palette, Cloud, Mail, ArrowRight, CheckCircle, MonitorPlay, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useEffect, useState } from "react";
import { auth } from "@/lib/firebase";
import { getUserCourseProgress } from "@/lib/actions";
import { onAuthStateChanged } from "firebase/auth";

const lessons = [
  { id: 'sistemas', title: "Inducción de Sistemas", href: "/curso-induccion/sistemas", icon: FileSignature, description: "Políticas y buen uso de los recursos tecnológicos." },
  { id: 'dominio', title: "Ingreso al Dominio", href: "/curso-induccion/dominio", icon: Globe, description: "Aprende a acceder a la red corporativa." },
  { id: 'contrasena', title: "Cambio de Contraseña", href: "/curso-induccion/contrasena", icon: KeyRound, description: "Mantén tu cuenta segura." },
  { id: 'jira', title: "Centro de Servicios (Jira)", href: "/curso-induccion/jira", icon: MessageSquare, description: "Cómo solicitar soporte y reportar incidentes." },
  { id: 'teamviewer', title: "TeamViewer", href: "/curso-induccion/teamviewer", icon: Users, description: "Uso de la herramienta para soporte remoto." },
  { id: 'marca', title: "Personalización de Marca", href: "/curso-induccion/marca", icon: Palette, description: "Uso correcto de la identidad visual de la empresa." },
  { id: 'onedrive-conceptos', title: "OneDrive", href: "/curso-induccion/onedrive/conceptos", icon: Cloud, description: "Manejo y respaldo de archivos en la nube." },
  { id: 'outlook-agregar-cuenta', title: "Outlook", href: "/curso-induccion/outlook/agregar-cuenta", icon: Mail, description: "Configuración y uso del correo electrónico." },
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

  const totalCount = lessons.length;
  const completedCount = completedLessons.length;
  const progress = totalCount > 0 ? (completedCount / totalCount) * 100 : 0;

  return (
    <div className="w-full space-y-8">
      <header
        className="relative w-full h-64 bg-cover bg-center rounded-lg overflow-hidden flex flex-col justify-end p-8 text-white"
        style={{ backgroundImage: "url('https://i.ibb.co/sJRX9CtC/descarga-12.png')" }}
      >
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-black/20 z-0" />
        <div className="relative z-10">
          <h1 className="text-3xl md:text-4xl font-bold tracking-tight animate-in fade-in zoom-in-95 duration-500" style={{ textShadow: '2px 2px 4px rgba(0,0,0,0.5)' }}>
            COMPETENCIAS BÁSICAS TECNOLÓGICAS Y OFIMÁTICAS
          </h1>
          <p className="mt-2 text-lg md:text-xl max-w-3xl animate-in fade-in zoom-in-95 duration-500 delay-200" style={{ textShadow: '1px 1px 2px rgba(0,0,0,0.5)' }}>
            Bienvenido/a. Selecciona una lección para comenzar tu aprendizaje.
          </p>
          <div className="mt-4 max-w-xl">
            <div className="flex justify-between text-sm font-medium">
                <span>Progreso del Curso</span>
                <span>{Math.round(progress)}% Completo</span>
            </div>
            <Progress value={progress} className="w-full h-2 mt-1" />
          </div>
        </div>
      </header>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {lessons.map((lesson) => {
          const isCompleted = completedLessons.includes(lesson.id);
          return (
            <Card key={lesson.id} className="flex flex-col group hover:border-primary transition-all duration-300 hover:shadow-xl hover:-translate-y-2">
              <CardHeader className="flex-grow">
                <div className="flex justify-between items-start">
                  <div className="bg-primary/10 text-primary w-fit p-3 rounded-full mb-4">
                      <lesson.icon className="h-8 w-8" />
                  </div>
                  {isCompleted && (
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
                    {isCompleted ? 'Repasar Lección' : 'Iniciar Lección'} <ArrowRight className="ml-2 h-4 w-4" />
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
