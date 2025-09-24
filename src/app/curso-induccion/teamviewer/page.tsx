
"use client";

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, ArrowRight, Download, Link2, MonitorPlay, ShieldCheck } from 'lucide-react';
import { CourseProgressIndicator } from "@/components/course-progress-indicator";
import { LessonCompletionButton } from "@/components/lesson-completion-button";

const steps = [
    {
        title: "Paso 1: Descargar TeamViewer",
        description: "El primer paso es descargar el software desde el enlace oficial. Haz clic en el botón de abajo para ir a la página de descarga. Asegúrate de descargar la versión correcta para tu sistema operativo.",
        link: "https://www.teamviewer.com/es-mx/download/windows/",
        linkLabel: "Descargar TeamViewer para Windows"
    },
    {
        title: "Paso 2: Instalación y Configuración",
        description: "Una vez descargado, ejecuta el instalador. Sigue las instrucciones en pantalla. Lo más importante es seleccionar la opción 'Uso no comercial / privado' si es para uso personal, o la opción corporativa si la empresa provee una licencia.",
    },
    {
        title: "Paso 3: Proporcionar Acceso",
        description: "Al abrir TeamViewer, verás una sección llamada 'Permitir el control remoto'. Esta sección muestra 'Su ID' y una 'Contraseña'. Debes proporcionar estos dos datos al técnico de soporte de TI para que pueda acceder a tu equipo.",
    },
    {
        title: "Paso 4: Finalizar la Sesión",
        description: "Una vez que el técnico haya terminado, puedes cerrar la sesión de TeamViewer simplemente cerrando la ventana de la aplicación. Esto revocará el acceso inmediatamente. Nunca dejes una sesión de TeamViewer abierta sin supervisión.",
    }
];

export default function TeamViewerPage() {
  
  return (
    <div className="w-full space-y-8">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">Lección: Uso de TeamViewer para Soporte Remoto</h1>
        <Button asChild variant="outline">
          <Link href="/curso-induccion">
            <ArrowLeft className="mr-2 h-4 w-4" /> Volver al Curso
          </Link>
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><MonitorPlay className="text-primary"/><span>TeamViewer: Tu Conexión con Soporte Técnico</span></CardTitle>
          <CardDescription>
            TeamViewer es una herramienta esencial que nos permite brindarte asistencia técnica de manera remota, rápida y segura. Aprende cómo utilizarla para que podamos ayudarte a resolver cualquier inconveniente con tu equipo.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
            <div className="relative w-full h-64 rounded-lg overflow-hidden border">
                <Image src="https://i.ibb.co/L519V3B/image.png" alt="Interfaz de TeamViewer" layout="fill" objectFit="cover" data-ai-hint="application interface" />
            </div>

            {steps.map((step, index) => (
                <div key={index} className="flex items-start gap-4">
                    <div className="flex flex-col items-center gap-1">
                        <div className="bg-primary text-primary-foreground rounded-full h-8 w-8 flex items-center justify-center font-bold">
                            {index + 1}
                        </div>
                        {index < steps.length - 1 && <div className="w-px h-16 bg-border"></div>}
                    </div>
                    <div className="flex-1 pb-8">
                        <h3 className="font-semibold text-lg">{step.title}</h3>
                        <p className="text-muted-foreground mt-1">{step.description}</p>
                        {step.link && (
                             <Button asChild size="sm" className="mt-2">
                                <a href={step.link} target="_blank" rel="noopener noreferrer">
                                    <Download className="mr-2 h-4 w-4" />
                                    {step.linkLabel}
                                </a>
                            </Button>
                        )}
                    </div>
                </div>
            ))}
            
            <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4 rounded-r-lg">
                <div className="flex items-center gap-3">
                    <ShieldCheck className="h-6 w-6 text-yellow-600"/>
                    <div>
                        <h4 className="font-bold">¡Importante!</h4>
                        <p className="text-sm text-yellow-800">Comparte tu ID y contraseña de TeamViewer únicamente con personal de soporte de TI verificado de Mutual SER. Nunca lo compartas con personas desconocidas.</p>
                    </div>
                </div>
            </div>
        </CardContent>
      </Card>

      <CourseProgressIndicator />
      
      <div className="flex justify-between items-center">
           <Button asChild variant="outline">
              <Link href="/curso-induccion/jira">
                <ArrowLeft className="mr-2 h-4 w-4" /> Lección Anterior
              </Link>
          </Button>
          <LessonCompletionButton lessonId="teamviewer" nextLessonUrl="/curso-induccion/marca" />
      </div>
    </div>
  );
}
