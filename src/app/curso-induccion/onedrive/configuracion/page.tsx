
"use client";

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, ArrowRight, Settings, CheckCircle } from 'lucide-react';
import { CourseProgressIndicator } from "@/components/course-progress-indicator";
import { LessonCompletionButton } from "@/components/lesson-completion-button";

const steps = [
    {
        title: "Paso 1: Iniciar sesión",
        description: "Busca OneDrive en tu computador (generalmente ya está instalado) y ábrelo. Inicia sesión con tu cuenta de correo corporativo (usuario@mutualser.com) y tu contraseña.",
        imageSrc: "https://i.ibb.co/gJFqg6b/tipografia.png",
        aiHint: "login screen"
    },
    {
        title: "Paso 2: Elegir carpetas para sincronizar",
        description: "OneDrive te preguntará qué carpetas de tu equipo deseas sincronizar con la nube. Por defecto, se seleccionan Escritorio, Documentos e Imágenes. Es altamente recomendable mantener esta configuración para asegurar que tus archivos más importantes estén siempre respaldados.",
        imageSrc: "https://i.ibb.co/9jPRCsB/Captura-de-pantalla-2025-07-17-124501.png",
        aiHint: "folder selection sync"
    },
    {
        title: "Paso 3: Conocer los estados de los archivos",
        description: "Una vez configurado, verás nuevos iconos de estado junto a tus archivos. El icono de nube significa que el archivo está solo en línea (ahorrando espacio), y el check verde significa que está disponible localmente en tu dispositivo.",
        imageSrc: "https://i.ibb.co/L5T5Tj2/image-20250331-220948.png",
        aiHint: "file status icons"
    },
    {
        title: "Paso 4: ¡Listo para usar!",
        description: "¡Felicidades! Tus carpetas principales ahora se sincronizan automáticamente. Cualquier archivo que guardes en Escritorio, Documentos o Imágenes estará seguro en la nube y accesible desde cualquier dispositivo.",
        imageSrc: "https://i.ibb.co/VWKHwtkh/logo-mutualser.png",
        aiHint: "success confirmation"
    }
];

export default function OneDriveSetupPage() {
  return (
    <div className="w-full space-y-8">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">Lección: Configuración de OneDrive en tu Equipo</h1>
        <Button asChild variant="outline">
          <Link href="/curso-induccion">
            <ArrowLeft className="mr-2 h-4 w-4" /> Volver al Curso
          </Link>
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><Settings className="text-primary"/><span>Configuración Inicial de OneDrive</span></CardTitle>
          <CardDescription>
            Sigue estos sencillos pasos para configurar la sincronización de tus carpetas más importantes y mantener tu información segura.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {steps.map((step, index) => (
            <div key={index} className="flex flex-col md:flex-row items-start gap-6 p-4 border rounded-lg bg-muted/20">
              <div className="flex-shrink-0 bg-primary/10 text-primary rounded-full p-3 mt-1">
                <CheckCircle className="h-6 w-6" />
              </div>
              <div className="flex-1 space-y-2">
                <h3 className="text-xl font-semibold">{step.title}</h3>
                <p className="text-muted-foreground">{step.description}</p>
              </div>
              <div className="flex-shrink-0 w-full md:w-1/3 mt-4 md:mt-0">
                <Image
                  src={step.imageSrc}
                  alt={step.title}
                  width={600}
                  height={400}
                  className="rounded-lg shadow-md border object-cover w-full"
                  data-ai-hint={step.aiHint}
                />
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
      
      <CourseProgressIndicator />
      
      <div className="flex justify-between items-center">
           <Button asChild variant="outline">
              <Link href="/curso-induccion/onedrive/conceptos">
                <ArrowLeft className="mr-2 h-4 w-4" /> Lección Anterior
              </Link>
          </Button>
          <LessonCompletionButton lessonId="onedrive-configuracion" nextLessonUrl="/curso-induccion/onedrive/movil" />
      </div>
    </div>
  );
}
