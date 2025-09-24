
"use client";

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, ArrowRight, PenSquare, Image as ImageIcon, Sparkles } from 'lucide-react';
import { CourseProgressIndicator } from "@/components/course-progress-indicator";
import { LessonCompletionButton } from "@/components/lesson-completion-button";

const steps = [
    {
        title: "Paso 1: Abrir la configuración de firmas",
        description: "En Outlook, ve a 'Archivo' > 'Opciones' > 'Correo'. En la sección 'Redactar mensajes', haz clic en el botón 'Firmas...'.",
        imageSrc: "https://i.ibb.co/gJFqg6b/tipografia.png",
        aiHint: "outlook options signature"
    },
    {
        title: "Paso 2: Crear una nueva firma",
        description: "En la ventana de Firmas, haz clic en 'Nueva'. Dale un nombre descriptivo a tu firma (ej: 'Firma Corporativa') y haz clic en Aceptar.",
        imageSrc: "https://i.ibb.co/9jPRCsB/Captura-de-pantalla-2025-07-17-124501.png",
        aiHint: "new signature dialog"
    },
    {
        title: "Paso 3: Diseñar tu firma",
        description: "En el cuadro de edición, escribe tu información: Nombre, Cargo, Departamento, y Teléfono. Utiliza las herramientas de formato para ajustar la fuente y el tamaño según el manual de marca.",
        imageSrc: "https://i.ibb.co/L5T5Tj2/image-20250331-220948.png",
        aiHint: "signature editor"
    },
    {
        title: "Paso 4: Añadir el logo de la empresa",
        description: "Haz clic en el icono de imagen en la barra de herramientas del editor y selecciona el archivo del logo de Mutual SER. Ajusta su tamaño si es necesario. ¡Asegúrate de que se vea profesional!",
        imageSrc: "https://i.ibb.co/VWKHwtkh/logo-mutualser.png",
        aiHint: "add image logo"
    },
    {
        title: "Paso 5: Asignar la firma",
        description: "En la parte superior derecha, asegúrate de seleccionar tu nueva firma para 'Mensajes nuevos' y para 'Respuestas o reenvíos'. Haz clic en Aceptar para guardar todo.",
        imageSrc: "https://i.ibb.co/1qK9fcz/paleta-colores.png",
        aiHint: "assign signature"
    }
];

export default function OutlookSignaturePage() {
  return (
    <div className="w-full space-y-8">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">Lección: Configurar tu Firma de Correo</h1>
        <Button asChild variant="outline">
          <Link href="/curso-induccion">
            <ArrowLeft className="mr-2 h-4 w-4" /> Volver al Curso
          </Link>
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><PenSquare className="text-primary"/><span>Tu Sello Profesional en Cada Correo</span></CardTitle>
          <CardDescription>
            Una firma de correo profesional y estandarizada es clave para nuestra imagen corporativa. Aprende a configurarla correctamente.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="bg-green-50 border-l-4 border-green-400 p-4 rounded-r-lg">
            <div className="flex items-center gap-3">
              <Sparkles className="h-6 w-6 text-green-600"/>
              <div>
                <h4 className="font-bold">Pro-Tip:</h4>
                <p className="text-sm text-green-800">Crea una segunda firma más corta para respuestas y reenvíos, que solo incluya tu nombre y cargo. ¡Es más práctico!</p>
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
              <Link href="/curso-induccion/outlook/recuperar">
                <ArrowLeft className="mr-2 h-4 w-4" /> Lección Anterior
              </Link>
          </Button>
          <LessonCompletionButton lessonId="outlook-firma" nextLessonUrl="/curso-induccion/foro" />
      </div>
    </div>
  );
}
