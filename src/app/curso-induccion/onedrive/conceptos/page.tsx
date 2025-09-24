
"use client";

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, ArrowRight, Cloud, RefreshCw, Archive, Clock, Users, Link as LinkIcon, ShieldCheck } from 'lucide-react';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { CourseProgressIndicator } from "@/components/course-progress-indicator";
import { LessonCompletionButton } from "@/components/lesson-completion-button";

const concepts = [
    {
        icon: Cloud,
        title: "Almacenamiento en la Nube",
        description: "Guarda tus archivos de forma segura en los servidores de Microsoft en lugar de ocupar espacio en tu disco duro."
    },
    {
        icon: RefreshCw,
        title: "Sincronización Automática",
        description: "Los cambios que hagas en un archivo se actualizan automáticamente en todos tus dispositivos conectados."
    },
    {
        icon: Archive,
        title: "Respaldo y Backup",
        description: "Protege tu información contra pérdidas por daños en el equipo, robos o borrados accidentales."
    },
    {
        icon: Users,
        title: "Colaboración en Tiempo Real",
        description: "Varios usuarios pueden trabajar en el mismo documento de Word, Excel o PowerPoint simultáneamente."
    },
    {
        icon: Clock,
        title: "Historial de Versiones",
        description: "Restaura versiones anteriores de un archivo si cometes un error o necesitas ver un cambio pasado."
    },
    {
        icon: LinkIcon,
        title: "Compartir de Forma Segura",
        description: "Envía enlaces a tus archivos en lugar de adjuntos pesados, controlando quién puede ver o editar."
    }
];

export default function OneDriveConceptsPage() {
  
  return (
    <div className="w-full space-y-8">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">Lección: Conceptos Clave de OneDrive</h1>
        <Button asChild variant="outline">
          <Link href="/curso-induccion">
            <ArrowLeft className="mr-2 h-4 w-4" /> Volver al Curso
          </Link>
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>¿Qué es OneDrive y por qué es tan importante?</CardTitle>
          <CardDescription>
            OneDrive es mucho más que un simple disco duro en internet. Es una herramienta poderosa que transforma la manera en que trabajamos, colaboramos y protegemos nuestra información. Es la pieza central de nuestra estrategia de respaldo seguro de datos.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
            <div className="relative w-full h-64 rounded-lg overflow-hidden border">
                <Image src="https://i.ibb.co/9jPRCsB/Captura-de-pantalla-2025-07-17-124501.png" alt="Ecosistema de OneDrive" layout="fill" objectFit="cover" data-ai-hint="cloud ecosystem diagram" />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {concepts.map((concept, index) => (
                    <div key={index} className="flex items-start gap-4 p-4 border rounded-lg bg-muted/40">
                        <div className="bg-primary/10 text-primary p-3 rounded-full mt-1">
                            <concept.icon className="h-6 w-6"/>
                        </div>
                        <div>
                            <h3 className="font-semibold">{concept.title}</h3>
                            <p className="text-sm text-muted-foreground">{concept.description}</p>
                        </div>
                    </div>
                ))}
            </div>

            <Accordion type="single" collapsible>
                <AccordionItem value="item-1">
                    <AccordionTrigger className="font-semibold text-lg">
                        <div className="flex items-center gap-2"><ShieldCheck className="text-primary"/><span>Política de Respaldo Seguro</span></div>
                    </AccordionTrigger>
                    <AccordionContent className="text-base space-y-2">
                        <p>En Mutual SER, es <span className="font-bold">obligatorio</span> el uso de OneDrive para el almacenamiento de toda la información relacionada con el trabajo. Los archivos guardados únicamente en los discos locales del computador no se consideran respaldados y son responsabilidad del usuario.</p>
                        <p>La sincronización de las carpetas <span className="font-semibold">Escritorio, Documentos e Imágenes</span> es la configuración estándar y no debe ser alterada. Esto garantiza que tu trabajo diario quede protegido automáticamente.</p>
                    </AccordionContent>
                </AccordionItem>
            </Accordion>

        </CardContent>
      </Card>
      
      <CourseProgressIndicator />
      
      <div className="flex justify-between items-center">
           <Button asChild variant="outline">
              <Link href="/curso-induccion/marca">
                <ArrowLeft className="mr-2 h-4 w-4" /> Lección Anterior
              </Link>
          </Button>
          <LessonCompletionButton lessonId="onedrive-conceptos" nextLessonUrl="/curso-induccion/onedrive/configuracion" />
      </div>
    </div>
  );
}
