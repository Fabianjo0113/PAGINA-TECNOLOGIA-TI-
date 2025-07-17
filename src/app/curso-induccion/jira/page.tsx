
"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { ArrowLeft, ArrowRight, LifeBuoy, Link2, Ticket, CheckCircle } from 'lucide-react';
import { Separator } from "@/components/ui/separator";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import Image from "next/image";
import { CourseProgressIndicator } from "@/components/course-progress-indicator";

export default function JiraServiceCenterPage() {
  const jiraPortalUrl = "https://mutualsereps.atlassian.net/wiki/spaces/MDS/pages/3392241665/TI-IO-007+Crear+Caso+en+Jira+Service+Management+para+Revisores+de+Factura";
  const videoUrl = "https://api.media.atlassian.com/file/0013264a-d024-4bd4-966b-0d6c9fde3fb8/artifact/video_1280.mp4/binary/cdn?client=0ba56815-f35b-44a6-96ba-f5c44011e314&collection=contentId-3392241665&max-age=2592000&token=eyJhbGciOiJIUzI1NiJ9.eyJpc3MiOiIwYmE1NjgxNS1mMzViLTQ0YTYtOTZiYS1mNWM0NDAxMWUzMTQiLCJhY2Nlc3MiOnsidXJuOmZpbGVzdG9yZTpjb2xsZWN0aW9uOmNvbnRlbnRJZC0zMzkyMjQxNjY1IjpbInJlYWQiXX0sImV4cCI6MTc1Mjc2MjAyNywibmJmIjoxNzUyNzU5MTQ3LCJhYUlkIjoiNWJmNDE5MzY2N2U0ZDExNzUxNjZjZDNlIn0.Aqgda3Ulpy3tlxA5ZGT5M_27eihHhfbV-oRLpHnJKAo";
  
  return (
    <div className="w-full space-y-8">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">Lección: Centro de Servicio (Jira)</h1>
        <Button asChild variant="outline">
          <Link href="/curso-induccion">
            <ArrowLeft className="mr-2 h-4 w-4" /> Volver al Curso
          </Link>
        </Button>
      </div>

      <Card>
        <CardHeader>
            <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                    <LifeBuoy className="h-8 w-8 text-primary"/>
                    <CardTitle className="text-2xl">Centro de Servicio</CardTitle>
                </div>
                 <Image src="https://i.ibb.co/9jPRCsB/Captura-de-pantalla-2025-07-17-124501.png" alt="Centro de Servicios" width={200} height={50} className="object-contain" data-ai-hint="logo" />
            </div>
        </CardHeader>
        <CardContent className="space-y-6 pt-4">
            <p className="text-base leading-relaxed">
                <span className="font-semibold text-red-600">QUE ES UNA MESA DE SERVICIO O CENTRO DE SERVICIO:</span> Este espacio se crea para que los clientes y colaboradores de Mutual ser aprendan sobre los productos o servicios, ofrecidos por la gerencia T.I, y sirva en la autogestión de incidentes, solicitudes y problemas relacionados con la tecnología en una organización. contribuyendo a mantener un entorno tecnológico efectivo y eficiente. en el uso de herramientas tales como el portal Jira servicie Management la cual utilizamos para la gestión de incidente y solicitudes
            </p>
            
            <Separator />
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-4">
                <div className="space-y-2">
                    <p className="text-base leading-relaxed">
                        <span className="font-semibold text-red-600">Que es un incidente:</span> se conoce como incidente ala interrupción inesperada abruptamente de un servicio que afecta la operación ejemplo tales como fallo a conectarse a internet, equipo de computo con problemas, fallas con alguna aplicación entre otros
                    </p>
                </div>
                <div className="space-y-2">
                     <p className="text-base leading-relaxed">
                        <span className="font-semibold text-red-600">Que es una solicitud:</span> una solicitud consiste en un petición por parte de los usuarios basados en los servicios ofrecidos por parte de la gerencia de tecnología tales como acceso a plataformas, gestión de cuentas de usuarios, solicitud de dispositivos
                    </p>
                </div>
            </div>

            <Separator />
            
             <Accordion type="single" collapsible className="w-full" defaultValue="item-1">
                <AccordionItem value="item-1">
                    <AccordionTrigger className="text-lg font-semibold">
                       <Ticket className="mr-2 h-5 w-5 text-primary" /> Crear un Caso en Jira Service Management
                    </AccordionTrigger>
                    <AccordionContent>
                        <div className="space-y-4 pt-2">
                            <p className="text-muted-foreground">Para reportar un incidente o hacer una solicitud, puedes acceder al centro de servicios de dos maneras:</p>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
                                <div className="space-y-2">
                                    <h4 className="font-medium flex items-center gap-2"><CheckCircle className="h-4 w-4 text-green-500" />Opción 1: Ingresar desde Intramutual</h4>
                                    <p className="text-sm pl-6">Busca el acceso al "Centro de Servicios" en el portal de Intramutual.</p>
                                    <div className="mt-2 flex justify-center p-2 bg-white rounded border">
                                        <Image
                                            src="https://i.ibb.co/L5T5Tj2/image-20250331-220948.png"
                                            alt="Portal Intramutual"
                                            width={300}
                                            height={150}
                                            className="object-contain"
                                            data-ai-hint="intranet portal"
                                        />
                                    </div>
                                </div>
                                <div className="space-y-2">
                                    <h4 className="font-medium flex items-center gap-2"><CheckCircle className="h-4 w-4 text-green-500" />Opción 2: Nuevo portal ZONATIC</h4>
                                    <p className="text-sm pl-6">O puedes digitar directamente el siguiente enlace en tu navegador:</p>
                                     <Button asChild size="sm" className="mt-2 ml-6">
                                        <a href={jiraPortalUrl} target="_blank" rel="noopener noreferrer">
                                            <Link2 className="mr-2 h-4 w-4" />
                                            Jira Service Management
                                        </a>
                                    </Button>
                                </div>
                            </div>
                        </div>
                    </AccordionContent>
                </AccordionItem>
            </Accordion>

            <Separator />

             <div className="pt-4 space-y-4">
              <h3 className="text-xl font-semibold text-primary">Tutorial en Video</h3>
              <div className="bg-gray-100 dark:bg-gray-800 p-4 rounded-lg">
                <video
                  className="w-full rounded-md"
                  controls
                  src={videoUrl}
                >
                  Tu navegador no soporta la etiqueta de video.
                </video>
              </div>
            </div>

        </CardContent>
      </Card>

      <CourseProgressIndicator />
      
       <div className="flex justify-between">
           <Button asChild variant="outline">
              <Link href="/curso-induccion/contrasena">
                <ArrowLeft className="mr-2 h-4 w-4" /> Lección Anterior
              </Link>
          </Button>
          <Button asChild>
              <Link href="/curso-induccion/teamviewer">
                Siguiente Lección <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
          </Button>
      </div>
    </div>
  );
}
