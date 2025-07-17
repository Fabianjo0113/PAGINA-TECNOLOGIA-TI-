
"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { ArrowLeft, ArrowRight, LifeBuoy, Link2 } from 'lucide-react';
import { Separator } from "@/components/ui/separator";

export default function JiraServiceCenterPage() {
  const jiraPortalUrl = "https://mutualsereps.atlassian.net/servicedesk/customer/portals";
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
            <div className="flex items-center gap-3">
                <LifeBuoy className="h-8 w-8 text-primary"/>
                <CardTitle className="text-2xl">Centro de Servicio</CardTitle>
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
            
            <div className="pt-4 space-y-4">
              <p className="text-base leading-relaxed">
                <span className="font-semibold text-primary">Objetivo:</span> Facilitar el uso apropiado que deben tener los usuarios, al momento de gestionar un Ticket dentro herramienta del centro de servicio. Se asignará una serie de pasos en el cuanto se indica el proceso de la gestión del Ticket.
              </p>
              
               <div className="bg-gray-100 dark:bg-gray-800 p-6 rounded-lg text-center mt-2">
                  <p className="text-muted-foreground mb-6">
                      Para gestionar tus solicitudes o reportar incidentes, utiliza el portal de Jira Service Management.
                  </p>
                  <Button asChild size="lg">
                    <a href={jiraPortalUrl} target="_blank" rel="noopener noreferrer">
                        <Link2 className="mr-2 h-5 w-5" />
                        Acceder al Portal de Jira
                    </a>
                  </Button>
              </div>
            </div>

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
