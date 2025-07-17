
"use client";

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, PlusCircle, Key, CheckCircle, ArrowRight } from 'lucide-react';
import { CourseProgressIndicator } from "@/components/course-progress-indicator";
import { LessonCompletionButton } from "@/components/lesson-completion-button";

const steps = [
  {
    title: "1. Abrir Outlook y Agregar Cuenta",
    description: "Inicia Outlook. En la esquina superior izquierda, haz clic en 'Archivo' y luego selecciona 'Agregar cuenta'.",
    icon: PlusCircle,
    image: "https://i.ibb.co/L5kscfK/paso1.png",
    alt: "Paso para agregar cuenta en Outlook"
  },
  {
    title: "2. Ingresar Dirección de Correo",
    description: "En la ventana que aparece, escribe tu dirección de correo electrónico completa (ejemplo: tu.nombre@mutualser.com) y haz clic en 'Conectar'.",
    icon: Key,
    image: "https://i.ibb.co/V95wYwR/paso2.png",
    alt: "Ingresar dirección de correo en Outlook"
  },
  {
    title: "3. Ingresar Contraseña",
    description: "Outlook te pedirá que ingreses la contraseña de tu cuenta de correo. Escríbela y haz clic en 'Aceptar'.",
    icon: Key,
    image: "https://i.ibb.co/5cQ7Gz7/paso3.png",
    alt: "Ingresar contraseña en Outlook"
  },
  {
    title: "4. Finalizar Configuración",
    description: "Una vez que Outlook haya verificado tus credenciales, la cuenta se agregará correctamente. Haz clic en 'Finalizar' para completar el proceso. Tu cuenta ahora está lista para usarse.",
    icon: CheckCircle,
    image: "https://i.ibb.co/LgLg96S/paso4.png",
    alt: "Finalizar configuración de cuenta en Outlook"
  }
];

export default function OutlookAddAccountPage() {
  return (
    <div className="w-full space-y-8">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">Lección: Agregar una Cuenta de Correo</h1>
        <Button asChild variant="outline">
          <Link href="/curso-induccion">
            <ArrowLeft className="mr-2 h-4 w-4" /> Volver al Curso
          </Link>
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Configuración Inicial de Outlook</CardTitle>
          <CardDescription>
            Sigue estos pasos para agregar tu cuenta de correo corporativa a la aplicación de Outlook en tu computador.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {steps.map((step, index) => (
            <div key={index} className="flex flex-col md:flex-row items-start gap-6 p-4 border rounded-lg">
              <div className="flex-1 space-y-2">
                <div className="flex items-center gap-3">
                    <div className="bg-primary/10 p-2 rounded-full">
                        <step.icon className="h-6 w-6 text-primary" />
                    </div>
                    <h3 className="text-xl font-semibold">{step.title}</h3>
                </div>
                <p className="text-muted-foreground">{step.description}</p>
              </div>
              <div className="flex-shrink-0 w-full md:w-1/3">
                <Image 
                  src={step.image} 
                  alt={step.alt} 
                  width={600} 
                  height={400} 
                  className="rounded-lg shadow-md border object-cover w-full"
                  data-ai-hint="screenshot application"
                />
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
      
      <CourseProgressIndicator />
      
      <div className="flex justify-between items-center">
           <Button asChild variant="outline">
              <Link href="/curso-induccion/onedrive/movil">
                <ArrowLeft className="mr-2 h-4 w-4" /> Lección Anterior
              </Link>
          </Button>
          <LessonCompletionButton lessonId="outlook-agregar-cuenta" nextLessonUrl="/curso-induccion/outlook/correos" />
      </div>
    </div>
  );
}
