
"use client";

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, ArrowRight, Smartphone, Download, Share2 } from 'lucide-react';
import { CourseProgressIndicator } from "@/components/course-progress-indicator";
import { LessonCompletionButton } from "@/components/lesson-completion-button";

const steps = [
    {
        title: "Paso 1: Descarga la App",
        description: "Ve a la App Store (iOS) o Google Play Store (Android) y busca 'Microsoft OneDrive'. Descarga e instala la aplicación oficial.",
        imageSrc: "https://i.ibb.co/hRmNq6qD/Imagen4.png",
        aiHint: "app store download"
    },
    {
        title: "Paso 2: Inicia Sesión",
        description: "Abre la aplicación e inicia sesión con tu cuenta de correo corporativo (usuario@mutualser.com). Es el mismo usuario y contraseña que usas en tu computador.",
        imageSrc: "https://i.ibb.co/1qK9fcz/paleta-colores.png",
        aiHint: "mobile login screen"
    },
    {
        title: "Paso 3: Explora tus Archivos",
        description: "Una vez dentro, verás las mismas carpetas y archivos que tienes en tu computador (Escritorio, Documentos, etc.). Puedes abrir, ver y editar documentos directamente desde tu dispositivo móvil.",
        imageSrc: "https://i.ibb.co/VWKHwtkh/logo-mutualser.png",
        aiHint: "file explorer mobile"
    },
    {
        title: "Paso 4: Comparte y Colabora",
        description: "Mantén presionado un archivo para ver las opciones de compartir. Puedes enviar un enlace a tus compañeros para que vean o editen el documento, facilitando el trabajo en equipo desde cualquier lugar.",
        imageSrc: "https://i.ibb.co/gJFqg6b/tipografia.png",
        aiHint: "share file mobile"
    }
];

export default function OneDriveMobilePage() {
  return (
    <div className="w-full space-y-8">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">Lección: OneDrive en tu Dispositivo Móvil</h1>
        <Button asChild variant="outline">
          <Link href="/curso-induccion">
            <ArrowLeft className="mr-2 h-4 w-4" /> Volver al Curso
          </Link>
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><Smartphone className="text-primary"/><span>Accede a tus Archivos desde Cualquier Lugar</span></CardTitle>
          <CardDescription>
            Con la aplicación móvil de OneDrive, tu oficina te acompaña a donde vayas. Aprende a instalarla y sacarle el máximo provecho.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {steps.map((step, index) => (
            <div key={index} className="flex flex-col md:flex-row items-start gap-6 p-4 border rounded-lg bg-muted/20">
               <div className="flex-1 space-y-2">
                <h3 className="text-xl font-semibold flex items-center gap-2">
                    <div className="bg-primary/10 text-primary rounded-full h-8 w-8 flex items-center justify-center font-bold">
                        {index + 1}
                    </div>
                    {step.title}
                </h3>
                <p className="text-muted-foreground pl-12">{step.description}</p>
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
              <Link href="/curso-induccion/onedrive/configuracion">
                <ArrowLeft className="mr-2 h-4 w-4" /> Lección Anterior
              </Link>
          </Button>
          <LessonCompletionButton lessonId="onedrive-movil" nextLessonUrl="/curso-induccion/outlook/agregar-cuenta" />
      </div>
    </div>
  );
}
