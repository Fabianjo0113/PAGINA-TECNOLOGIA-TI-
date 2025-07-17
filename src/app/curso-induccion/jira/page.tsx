
"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { ArrowLeft, ArrowRight, LifeBuoy } from 'lucide-react';
import { Separator } from "@/components/ui/separator";

export default function JiraServiceCenterPage() {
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
