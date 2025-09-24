
"use client";

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, Paperclip, Cloud, Link2, Share2, ArrowRight } from 'lucide-react';
import { CourseProgressIndicator } from "@/components/course-progress-indicator";
import { LessonCompletionButton } from "@/components/lesson-completion-button";

const attachmentTypes = [
    {
        title: "Adjuntar archivo tradicional",
        description: "Esta es la forma clásica. Haz clic en 'Adjuntar archivo' y selecciona un documento desde tu computador. Es útil para archivos pequeños, pero no es la opción más eficiente para la colaboración.",
        icon: Paperclip,
        image: "https://i.ibb.co/V95wYwR/paso2.png",
        aiHint: "traditional attachment"
    },
    {
        title: "Compartir enlace de OneDrive (Recomendado)",
        description: "En lugar de adjuntar el archivo, selecciona 'Compartir vínculo'. Busca el archivo en tu OneDrive y pégalo en el correo. Esto tiene grandes ventajas: no hay límite de tamaño, todos trabajan sobre la misma versión y puedes controlar los permisos de edición.",
        icon: Link2,
        image: "https://i.ibb.co/gJFqg6b/tipografia.png",
        aiHint: "share onedrive link"
    },
    {
        title: "Adjuntar como copia desde OneDrive",
        description: "Si necesitas enviar una 'foto' del documento en un momento específico, puedes adjuntarlo como una copia. Outlook tomará el archivo de tu OneDrive y creará una copia estática que se adjunta al correo, similar a un archivo tradicional.",
        icon: Share2,
        image: "https://i.ibb.co/VWKHwtkh/logo-mutualser.png",
        aiHint: "attach as copy"
    }
];

export default function OutlookAttachmentsPage() {
  return (
    <div className="w-full space-y-8">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">Lección: Manejo de Archivos Adjuntos</h1>
        <Button asChild variant="outline">
          <Link href="/curso-induccion">
            <ArrowLeft className="mr-2 h-4 w-4" /> Volver al Curso
          </Link>
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Adjuntar y Compartir Archivos en Outlook</CardTitle>
          <CardDescription>
            Con la integración de OneDrive, hay formas más inteligentes de compartir archivos que el método tradicional.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {attachmentTypes.map((type, index) => (
            <div key={index} className="flex flex-col md:flex-row items-start gap-6 p-4 border rounded-lg">
              <div className="flex-1 space-y-2">
                <div className="flex items-center gap-3">
                    <div className="bg-primary/10 p-2 rounded-full">
                        <type.icon className="h-6 w-6 text-primary" />
                    </div>
                    <h3 className="text-xl font-semibold">{type.title}</h3>
                </div>
                <p className="text-muted-foreground">{type.description}</p>
              </div>
              <div className="flex-shrink-0 w-full md:w-1/3">
                <Image 
                  src={type.image} 
                  alt={type.title} 
                  width={600} 
                  height={400} 
                  className="rounded-lg shadow-md border object-cover w-full"
                  data-ai-hint={type.aiHint}
                />
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
      
      <CourseProgressIndicator />

      <div className="flex justify-between items-center">
          <Button asChild variant="outline">
              <Link href="/curso-induccion/outlook/correos">
                <ArrowLeft className="mr-2 h-4 w-4" /> Lección Anterior
              </Link>
          </Button>
          <LessonCompletionButton lessonId="outlook-adjuntos" nextLessonUrl="/curso-induccion/outlook/recuperar" />
      </div>
    </div>
  );
}
