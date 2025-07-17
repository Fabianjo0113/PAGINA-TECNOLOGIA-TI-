
"use client";

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, Mail, Send, Reply, Forward, ArrowRight } from 'lucide-react';
import { CourseProgressIndicator } from "@/components/course-progress-indicator";
import { LessonCompletionButton } from "@/components/lesson-completion-button";

const steps = [
  {
    title: "Crear un nuevo correo electrónico",
    description: "Para redactar un nuevo mensaje, haz clic en el botón 'Correo nuevo' que se encuentra en la esquina superior izquierda de la pantalla. Se abrirá una nueva ventana para que escribas tu mensaje.",
    icon: Mail,
    image: "https://i.ibb.co/L5kscfK/paso1.png",
    alt: "Botón de Correo Nuevo en Outlook"
  },
  {
    title: "Completar los campos del correo",
    description: "Una vez en la ventana de nuevo mensaje, debes completar los campos 'Para' (destinatario), 'Asunto' y el cuerpo del mensaje. Puedes agregar destinatarios en copia (CC) o copia oculta (CCO) si es necesario.",
    icon: Send,
    image: "https://i.ibb.co/V95wYwR/paso2.png",
    alt: "Campos Para, Asunto y cuerpo del mensaje en Outlook"
  },
  {
    title: "Responder un correo",
    description: "Para responder a un correo que has recibido, selecciónalo en tu bandeja de entrada y haz clic en el botón 'Responder'. Esto abrirá una ventana de respuesta con el destinatario y el asunto ya completados.",
    icon: Reply,
    image: "https://i.ibb.co/5cQ7Gz7/paso3.png",
    alt: "Botón de Responder en Outlook"
  },
  {
    title: "Reenviar un correo",
    description: "Si necesitas enviar un correo que recibiste a otra persona, utiliza la opción 'Reenviar'. Esto te permitirá editar el cuerpo del mensaje si es necesario antes de enviarlo a un nuevo destinatario.",
    icon: Forward,
    image: "https://i.ibb.co/LgLg96S/paso4.png",
    alt: "Botón de Reenviar en Outlook"
  }
];

export default function OutlookComposePage() {
  return (
    <div className="w-full space-y-8">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">Lección: Crear, Enviar y Responder Correos</h1>
        <Button asChild variant="outline">
          <Link href="/curso-induccion">
            <ArrowLeft className="mr-2 h-4 w-4" /> Volver al Curso
          </Link>
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Introducción a Outlook</CardTitle>
          <CardDescription>
            Aprende los pasos fundamentales para gestionar tus correos electrónicos en Outlook de Microsoft 365.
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
              <Link href="/curso-induccion/outlook/agregar-cuenta">
                <ArrowLeft className="mr-2 h-4 w-4" /> Lección Anterior
              </Link>
          </Button>
          <LessonCompletionButton lessonId="outlook-correos" nextLessonUrl="/curso-induccion/outlook/adjuntos" />
      </div>
    </div>
  );
}
