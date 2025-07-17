
"use client";

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { ArrowLeft, ArrowRight, PlayCircle, CheckCircle, Target, Lock, UserCheck } from 'lucide-react';
import { CourseProgressIndicator } from "@/components/course-progress-indicator";

const objectives = [
  "Conocer cómo acceder al dominio corporativo desde tu equipo de trabajo.",
  "Aprender a ingresar tus credenciales correctamente.",
  "Comprender la importancia de mantener tu información protegida.",
  "Aplicar buenas prácticas de seguridad, como el cambio periódico de la contraseña."
];

const steps = [
  "Ubícate frente al computador asignado.",
  "En la pantalla de inicio de sesión, ingresa:",
  "Usuario: usuario@mutualser.org",
  "Contraseña: La que te fue entregada previamente.",
  "Haz clic en “Iniciar sesión”.",
  "Una vez dentro, podrás disfrutar de todas las aplicaciones y recursos disponibles para tu trabajo diario."
];

const securityTips = [
  "Confidencialidad: Tu usuario y contraseña son personales. No los compartas.",
  "Contraseñas seguras: Utiliza combinaciones que incluyan letras, números y caracteres especiales.",
  "Actualización periódica: Cambia tu contraseña de forma regular para evitar riesgos de seguridad.",
  "Responsabilidad digital: Tu acceso es exclusivo y protege la información institucional."
];

export default function DomainAccessPage() {
  const videoUrl = "https://mutualsereps.sharepoint.com/sites/COMPETENCIASBASICASTECNOLOGICASYOFIMATICAS/_layouts/15/embed.aspx?UniqueId=555bc541-f3cf-4a24-8cf9-e376dd8572c0&embed=%7B%22ust%22%3Atrue%2C%22hv%22%3A%22Read%22%7D&referrer=StreamWebApp&referrerScenario=EmbedDialog.Create";

  return (
    <div className="w-full space-y-8">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">Lección: Ingreso al Dominio Corporativo</h1>
        <Button asChild variant="outline">
          <Link href="/curso-induccion">
            <ArrowLeft className="mr-2 h-4 w-4" /> Volver al Curso
          </Link>
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Procedimiento de Ingreso al Dominio</CardTitle>
          <CardDescription>
            Como parte fundamental del proceso de inducción, el ingreso al dominio corporativo garantiza que cada colaborador tenga acceso seguro y personalizado a las herramientas digitales de Mutual Ser. Esta etapa es clave para comenzar a operar eficientemente en el ecosistema tecnológico de la organización.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
            <p className="text-sm text-muted-foreground">
                Acceder al dominio te permitirá disfrutar de aplicaciones empresariales, gestionar correos electrónicos, compartir documentos y conectarte con tus compañeros. Este tutorial te guiará paso a paso en el proceso de inicio de sesión y te brindará recomendaciones para proteger tu información.
            </p>
            
            <Accordion type="multiple" defaultValue={['item-1']} className="w-full">
                <AccordionItem value="item-1">
                    <AccordionTrigger className="text-lg font-semibold">
                       <Target className="mr-2 h-5 w-5 text-primary" /> Objetivos del Tutorial
                    </AccordionTrigger>
                    <AccordionContent>
                        <ul className="space-y-2 pt-2 pl-4">
                            {objectives.map((obj, index) => (
                                <li key={index} className="flex items-start gap-2">
                                    <CheckCircle className="h-4 w-4 mt-1 text-green-500" />
                                    <span>{obj}</span>
                                </li>
                            ))}
                        </ul>
                    </AccordionContent>
                </AccordionItem>
                <AccordionItem value="item-2">
                    <AccordionTrigger className="text-lg font-semibold">
                       <UserCheck className="mr-2 h-5 w-5 text-primary" /> Pasos para el Ingreso al Dominio
                    </AccordionTrigger>
                    <AccordionContent>
                        <ul className="space-y-2 pt-2 pl-4">
                            {steps.map((step, index) => (
                                <li key={index} className={`flex items-start gap-2 ${step.includes('Usuario:') || step.includes('Contraseña:') ? 'pl-6' : ''}`}>
                                    <CheckCircle className="h-4 w-4 mt-1 text-green-500" />
                                    <span>{step}</span>
                                </li>
                            ))}
                        </ul>
                    </AccordionContent>
                </AccordionItem>
                 <AccordionItem value="item-3">
                    <AccordionTrigger className="text-lg font-semibold">
                       <Lock className="mr-2 h-5 w-5 text-primary" /> Recomendaciones de Seguridad
                    </AccordionTrigger>
                    <AccordionContent>
                       <ul className="space-y-2 pt-2 pl-4">
                            {securityTips.map((tip, index) => (
                                <li key={index} className="flex items-start gap-2">
                                    <CheckCircle className="h-4 w-4 mt-1 text-green-500" />
                                    <span>{tip}</span>
                                </li>
                            ))}
                        </ul>
                    </AccordionContent>
                </AccordionItem>
                 <AccordionItem value="item-4">
                    <AccordionTrigger className="text-lg font-semibold">
                       <PlayCircle className="mr-2 h-5 w-5 text-primary" /> Tutorial en Video
                    </AccordionTrigger>
                    <AccordionContent>
                        <div className="bg-gray-100 dark:bg-gray-800 p-6 rounded-lg text-center mt-2">
                            <p className="text-muted-foreground mb-6">
                                Si prefieres una guía visual, haz clic en el botón de abajo para ver el video tutorial en una nueva pestaña.
                            </p>
                            <Button asChild size="lg">
                            <a href={videoUrl} target="_blank" rel="noopener noreferrer">
                                <PlayCircle className="mr-2 h-5 w-5" />
                                Ver Video
                            </a>
                            </Button>
                        </div>
                    </AccordionContent>
                </AccordionItem>
            </Accordion>
        </CardContent>
      </Card>
      
      <CourseProgressIndicator />
      
      <div className="flex justify-between">
           <Button asChild variant="outline">
              <Link href="/curso-induccion/sistemas">
                <ArrowLeft className="mr-2 h-4 w-4" /> Lección Anterior
              </Link>
          </Button>
          <Button asChild>
              <Link href="/curso-induccion/contrasena">
                Siguiente Lección <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
          </Button>
      </div>
    </div>
  );
}
