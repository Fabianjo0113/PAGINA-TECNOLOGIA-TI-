
"use client";

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, ArrowRight, Trash2, ArchiveRestore, Clock } from 'lucide-react';
import { CourseProgressIndicator } from "@/components/course-progress-indicator";
import { LessonCompletionButton } from "@/components/lesson-completion-button";

const steps = [
    {
        title: "Paso 1: Ve a la carpeta 'Elementos eliminados'",
        description: "En el panel de carpetas de Outlook, a la izquierda, encontrarás una carpeta llamada 'Elementos eliminados'. Haz clic en ella para ver todos los correos que has borrado recientemente.",
        imageSrc: "https://i.ibb.co/L5kscfK/paso1.png",
        aiHint: "deleted items folder"
    },
    {
        title: "Paso 2: Recuperar correos eliminados recientemente",
        description: "Busca el correo que deseas recuperar. Haz clic derecho sobre él y selecciona 'Mover' > 'Otra carpeta...' y elige la bandeja de entrada o la carpeta donde quieras guardarlo.",
        imageSrc: "https://i.ibb.co/5cQ7Gz7/paso3.png",
        aiHint: "move email option"
    },
    {
        title: "Paso 3: Recuperar correos eliminados permanentemente",
        description: "Si no encuentras el correo en 'Elementos eliminados', es posible que ya haya sido vaciada. En ese caso, haz clic en la opción 'Recuperar elementos eliminados de esta carpeta' en la parte superior. Esto abrirá una nueva ventana con correos que aún se pueden recuperar por un tiempo limitado.",
        imageSrc: "https://i.ibb.co/V95wYwR/paso2.png",
        aiHint: "recover deleted items permanently"
    },
    {
        title: "Paso 4: Selecciona y restaura",
        description: "En la ventana de recuperación, selecciona los correos que necesitas y haz clic en 'Restaurar elementos seleccionados'. Los correos volverán a la carpeta 'Elementos eliminados', desde donde podrás moverlos a su ubicación final.",
        imageSrc: "https://i.ibb.co/LgLg96S/paso4.png",
        aiHint: "restore selected items"
    }
];

export default function OutlookRecoverPage() {
  return (
    <div className="w-full space-y-8">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">Lección: Recuperar Correos Eliminados</h1>
        <Button asChild variant="outline">
          <Link href="/curso-induccion">
            <ArrowLeft className="mr-2 h-4 w-4" /> Volver al Curso
          </Link>
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><ArchiveRestore className="text-primary"/><span>¿Borraste un correo por error? ¡No te preocupes!</span></CardTitle>
          <CardDescription>
            Outlook guarda tus correos eliminados por un tiempo, dándote la oportunidad de recuperarlos.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="bg-blue-50 border-l-4 border-blue-400 p-4 rounded-r-lg">
            <div className="flex items-center gap-3">
              <Clock className="h-6 w-6 text-blue-600"/>
              <div>
                <h4 className="font-bold">Importante:</h4>
                <p className="text-sm text-blue-800">Los correos en la carpeta 'Elementos eliminados' y en la ventana de recuperación se eliminan permanentemente después de un tiempo (generalmente 30 días). ¡Actúa rápido si necesitas recuperar algo!</p>
              </div>
            </div>
          </div>

          {steps.map((step, index) => (
            <div key={index} className="flex flex-col md:flex-row items-start gap-6 p-4 border rounded-lg">
              <div className="flex-1 space-y-2">
                <h3 className="text-xl font-semibold">{step.title}</h3>
                <p className="text-muted-foreground">{step.description}</p>
              </div>
              <div className="flex-shrink-0 w-full md:w-1/3">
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
              <Link href="/curso-induccion/outlook/adjuntos">
                <ArrowLeft className="mr-2 h-4 w-4" /> Lección Anterior
              </Link>
          </Button>
          <LessonCompletionButton lessonId="outlook-recuperar" nextLessonUrl="/curso-induccion/outlook/firma" />
      </div>
    </div>
  );
}
