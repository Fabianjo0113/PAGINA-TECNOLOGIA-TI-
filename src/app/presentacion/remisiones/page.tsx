"use client";

import { useEffect, useState, useRef } from 'react';
import mermaid from 'mermaid';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { ArrowLeft, Workflow, Truck, CheckCircle, Database, Search, AlertTriangle, Cloud, FileCog, Signature } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { Progress } from '@/components/ui/progress';

const flowchartDefinition = `
graph TD
    subgraph "Creación"
        A[Admin crea Remisión] --> B{Completa Origen y Destino};
        B --> C[Añade elementos a enviar];
        C --> D[Firma digitalmente la entrega];
    end

    subgraph "Tránsito"
        D --> E(Remisión guardada como 'Pendiente');
        E --> F[Transporte físico de los elementos];
    end
    
    subgraph "Recepción"
        G[Usuario busca en 'Gestión de Remisiones'] --> H{Selecciona Remisión Pendiente};
        H --> I[Verifica los elementos recibidos];
        I --> J[Completa datos y firma la recepción];
        J --> K(Remisión actualizada a 'Recibido');
        K --> L((Fin del Proceso));
    end
`;

mermaid.initialize({
  startOnLoad: false,
  theme: 'base',
  themeVariables: {
    background: '#ffffff',
    primaryColor: '#F8F9FA', 
    primaryTextColor: '#1C2B3A', 
    primaryBorderColor: '#DEE2E6', 
    lineColor: '#3B82F6', 
    textColor: '#030712', 
    fontSize: '14px',
    clusterBkg: '#FFFFFF', 
    clusterBorder: '#DEE2E6', 
  }
});

export default function RemisionesPresentationPage() {
    const [loadingDiagram, setLoadingDiagram] = useState(true);
    const diagramRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        let isMounted = true;
        async function renderDiagram() {
          if (diagramRef.current && isMounted) {
            try {
              if (diagramRef.current.getAttribute('data-mermaid-rendered')) {
                  setLoadingDiagram(false);
                  return;
              }
              const { svg } = await mermaid.render('remisiones-flowchart-svg', flowchartDefinition);
              if (isMounted && diagramRef.current) {
                diagramRef.current.innerHTML = svg;
                diagramRef.current.setAttribute('data-mermaid-rendered', 'true');
              }
            } catch (error) {
              console.error("Error rendering mermaid diagram:", error);
            } finally {
              if (isMounted) {
                setLoadingDiagram(false);
              }
            }
          }
        }
        renderDiagram();
        return () => {
            isMounted = false;
            if(diagramRef.current) {
                diagramRef.current.innerHTML = '';
                diagramRef.current.removeAttribute('data-mermaid-rendered');
            }
        };
    }, []);

    return (
        <div className="w-full space-y-6">
            <div className="flex justify-between items-center">
                <h1 className="text-3xl font-bold">Informe: Módulo de Remisiones</h1>
                <Button asChild variant="outline">
                    <Link href="/presentacion">
                        <ArrowLeft className="mr-2 h-4 w-4" /> Volver
                    </Link>
                </Button>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2"><Truck className="text-primary"/><span>Justificación y Alcance</span></CardTitle>
                    <CardDescription>Formaliza y documenta el traslado de equipos y otros elementos entre diferentes sedes o bodegas, garantizando la trazabilidad.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4 text-muted-foreground">
                    <p>La necesidad de mover activos tecnológicos entre oficinas es constante. Anteriormente, este proceso carecía de un registro formal, lo que dificultaba el seguimiento y aumentaba el riesgo de pérdidas. El módulo de Remisiones establece un protocolo digital que documenta cada envío con firmas de entrega y recepción, creando un historial auditable.</p>
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2"><Workflow className="text-primary"/><span>Flujo del Proceso</span></CardTitle>
                </CardHeader>
                <CardContent className="flex justify-center items-center p-6 bg-gray-50 rounded-b-lg">
                    {loadingDiagram ? (
                        <Skeleton className="h-[500px] w-full" />
                    ) : (
                        <div ref={diagramRef} className="w-full mermaid-container" />
                    )}
                </CardContent>
            </Card>

            <Card>
                 <CardHeader>
                    <CardTitle className="flex items-center gap-2"><FileCog className="text-primary"/><span>Componentes y Funcionalidades</span></CardTitle>
                </CardHeader>
                <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="flex items-start gap-3 p-3 rounded-lg bg-muted/50">
                        <FileCog className="h-5 w-5 text-primary mt-1"/>
                        <div>
                            <h4 className="font-semibold">Formulario de Creación</h4>
                            <p className="text-sm text-muted-foreground">Permite detallar origen, destino, y los elementos a enviar con su serial, cantidad y descripción.</p>
                        </div>
                    </div>
                     <div className="flex items-start gap-3 p-3 rounded-lg bg-muted/50">
                        <Signature className="h-5 w-5 text-primary mt-1"/>
                        <div>
                            <h4 className="font-semibold">Firmas Digitales</h4>
                            <p className="text-sm text-muted-foreground">Captura las firmas tanto de la persona que entrega como de la que recibe, asegurando la conformidad en ambas partes.</p>
                        </div>
                    </div>
                     <div className="flex items-start gap-3 p-3 rounded-lg bg-muted/50">
                        <Database className="h-5 w-5 text-primary mt-1"/>
                        <div>
                            <h4 className="font-semibold">Historial y Estados</h4>
                            <p className="text-sm text-muted-foreground">Mantiene un registro de todas las remisiones, clasificadas por estado ('Pendiente' o 'Recibido') para un seguimiento fácil.</p>
                        </div>
                    </div>
                     <div className="flex items-start gap-3 p-3 rounded-lg bg-muted/50">
                        <Search className="h-5 w-5 text-primary mt-1"/>
                        <div>
                            <h4 className="font-semibold">Gestión de Recepción</h4>
                            <p className="text-sm text-muted-foreground">Una interfaz dedicada para que los destinatarios confirmen la recepción de los elementos, actualizando el estado de la remisión.</p>
                        </div>
                    </div>
                </CardContent>
            </Card>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <Card>
                    <CardHeader>
                        <CardTitle>Estado y Avance</CardTitle>
                        <CardDescription>Progreso: 100% Funcional</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <Progress value={100} className="w-full" indicatorClassName="bg-green-500" />
                        <ul className="mt-4 space-y-2 text-sm">
                            <li className="flex items-center gap-2"><CheckCircle className="h-4 w-4 text-green-500"/>Formulario de creación de remisiones.</li>
                            <li className="flex items-center gap-2"><CheckCircle className="h-4 w-4 text-green-500"/>Historial de remisiones con estados.</li>
                            <li className="flex items-center gap-2"><CheckCircle className="h-4 w-4 text-green-500"/>Módulo de gestión para confirmar recepción.</li>
                            <li className="flex items-center gap-2"><CheckCircle className="h-4 w-4 text-green-500"/>Captura y visualización de firmas digitales.</li>
                        </ul>
                    </CardContent>
                </Card>
                 <Card>
                    <CardHeader>
                        <CardTitle>Proyección Futura y Faltantes</CardTitle>
                        <CardDescription>Funcionalidades pendientes y mejoras a futuro.</CardDescription>
                    </CardHeader>
                     <CardContent className="space-y-4">
                         <div className="flex items-start gap-3">
                            <AlertTriangle className="h-5 w-5 text-yellow-500 mt-1 flex-shrink-0"/>
                            <div>
                                <h4 className="font-semibold">Faltantes Actuales</h4>
                                <ul className="list-disc pl-5 text-sm text-muted-foreground">
                                    <li>Notificaciones automáticas al crear o recibir una remisión.</li>
                                </ul>
                            </div>
                        </div>
                         <div className="flex items-start gap-3">
                            <Cloud className="h-5 w-5 text-blue-500 mt-1 flex-shrink-0"/>
                            <div>
                                <h4 className="font-semibold">Proyección Futura</h4>
                                 <ul className="list-disc pl-5 text-sm text-muted-foreground">
                                    <li>Integración con el módulo de inventario para actualizar automáticamente la ubicación de los activos.</li>
                                    <li>Generación de reportes de traslados por sedes o por tipo de equipo.</li>
                                </ul>
                            </div>
                        </div>
                     </CardContent>
                </Card>
            </div>
        </div>
    );
}