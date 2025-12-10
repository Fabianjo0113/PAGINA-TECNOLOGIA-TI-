
"use client";

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { ArrowLeft, Workflow, BookOpen, CheckCircle, Brain, AlertTriangle, Cloud, Settings, Award } from 'lucide-react';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { PageHeader } from "@/components/page-header";
import { useEffect, useRef, useState } from "react";
import mermaid from "mermaid";
import { Skeleton } from "@/components/ui/skeleton";

const workflowDiagram = `
graph TD
    subgraph "Planificación"
        A[("Cronograma de Mantenimiento")] --> B{Identificar Equipo/Usuario};
    end

    subgraph "Ejecución y Registro"
        B -- Cédula o Serial --> C[Crear Acta de Mantenimiento];
        D[("Inventario General")] --> C;
        C -- Actualiza --> D;
    end

    subgraph "Logística"
        E[Necesidad de Traslado] --> F[Crear Guía de Remisión];
        D -- Consulta --> F;
    end

    subgraph "Ciclo de Soporte"
        G[Necesidad de Repuesto] --> H(Tienda e-lab);
        H --> F;
    end

    C --> G;
    C --> E;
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


export default function ManualGestionOperacionesPage() {
    const [loadingDiagram, setLoadingDiagram] = useState(true);
    const diagramRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        let isMounted = true;
        const diagramId = 'workflow-diagram-svg';
        async function renderDiagram() {
          if (diagramRef.current && isMounted) {
            diagramRef.current.innerHTML = ''; 
            try {
              const { svg } = await mermaid.render(diagramId, workflowDiagram);
              if(isMounted && diagramRef.current) {
                diagramRef.current.innerHTML = svg;
              }
            } catch (error) {
              console.error("Error rendering mermaid diagram:", error);
               if(isMounted && diagramRef.current) {
                diagramRef.current.innerHTML = '<p class="text-destructive">Error al cargar el diagrama.</p>';
              }
            } finally {
              if (isMounted) {
                setLoadingDiagram(false);
              }
            }
          }
        }
        const timer = setTimeout(renderDiagram, 100);
        return () => {
            isMounted = false;
            clearTimeout(timer);
        };
    }, []);

    return (
        <div className="w-full space-y-6">
            <PageHeader 
                title="Manual de Usuario: Módulo de Gestión y Operaciones"
                description="Guía completa sobre el funcionamiento y la integración de Actas, Remisiones, Inventario y Cronograma de Mantenimiento."
            />

            <Accordion type="multiple" defaultValue={['item-0', 'item-1']} className="w-full space-y-4">
                <AccordionItem value="item-0">
                    <AccordionTrigger className="text-xl font-semibold bg-muted px-4 rounded-lg">Justificación y Objetivos</AccordionTrigger>
                    <AccordionContent className="pt-4 space-y-4">
                        <Card>
                            <CardHeader><CardTitle>Justificación</CardTitle></CardHeader>
                            <CardContent>
                                <p>La gestión de activos de TI y las operaciones de soporte en una organización distribuida geográficamente requiere un sistema centralizado y estandarizado. La falta de trazabilidad en los mantenimientos, traslados de equipos y gestión de inventario puede generar sobrecostos, pérdida de activos e ineficiencias operativas. Este módulo busca resolver estos desafíos mediante la digitalización y automatización de los flujos de trabajo clave.</p>
                            </CardContent>
                        </Card>
                         <Card>
                            <CardHeader><CardTitle>Objetivos</CardTitle></CardHeader>
                            <CardContent>
                                <ul className="list-disc pl-5 space-y-2">
                                    <li><b>Centralizar</b> el registro de todos los mantenimientos preventivos a través de actas digitales.</li>
                                    <li><b>Automatizar</b> la actualización del inventario de TI basado en las actividades de mantenimiento.</li>
                                    <li><b>Estandarizar</b> el proceso de traslado de equipos entre sedes mediante guías de remisión digitales.</li>
                                    <li><b>Mejorar la trazabilidad</b> y el ciclo de vida de cada activo tecnológico.</li>
                                    <li><b>Optimizar la planificación</b> de tareas de soporte mediante un cronograma de mantenimiento integrado.</li>
                                </ul>
                            </CardContent>
                        </Card>
                    </AccordionContent>
                </AccordionItem>

                 <AccordionItem value="item-1">
                    <AccordionTrigger className="text-xl font-semibold bg-muted px-4 rounded-lg">Diagrama de Flujo y Metodología</AccordionTrigger>
                    <AccordionContent className="pt-4 space-y-4">
                        <Card>
                            <CardHeader><CardTitle>Diagrama de Flujo General</CardTitle></CardHeader>
                            <CardContent className="flex justify-center items-center p-6 bg-gray-50 rounded-b-lg">
                                {loadingDiagram ? (
                                    <Skeleton className="h-[400px] w-full" />
                                ) : (
                                    <div ref={diagramRef} className="w-full mermaid-container" />
                                )}
                            </CardContent>
                        </Card>
                        <Card>
                            <CardHeader><CardTitle>Metodología y Flujo de Trabajo</CardTitle></CardHeader>
                            <CardContent className="space-y-4">
                                <div>
                                    <h3 className="font-semibold text-lg">1. Planificación: El Cronograma de Mantenimiento</h3>
                                    <p className="text-muted-foreground">El ciclo comienza con la planificación. El técnico de soporte debe consultar el **Cronograma de Mantenimiento** (disponible en la sección de Inventario General) para visualizar las tareas asignadas por fecha, municipio y regional. Esto permite una organización eficiente de las actividades diarias y semanales.</p>
                                </div>
                                 <div>
                                    <h3 className="font-semibold text-lg">2. Ejecución: Creación del Acta de Mantenimiento</h3>
                                    <p className="text-muted-foreground">Al realizar un mantenimiento, el técnico debe crear una nueva **Acta de Mantenimiento**. El paso más importante aquí es la búsqueda inicial:</p>
                                    <ul className="list-disc pl-6 mt-2 text-sm space-y-1">
                                        <li><b>Búsqueda por Cédula o Serial:</b> Antes de llenar cualquier campo, se debe buscar el equipo por la cédula del usuario o el serial del activo principal.</li>
                                        <li><b>Integración con Inventario:</b> Si se encuentra una coincidencia, el sistema precarga automáticamente toda la información del equipo y del usuario desde la base de datos del **Inventario General**, evitando duplicados y asegurando la consistencia de los datos.</li>
                                        <li><b>Registro y Finalización:</b> Se completan los checklists, observaciones y firmas. Al finalizar el acta, el sistema automáticamente actualiza el registro del equipo en el inventario, marcando la fecha del último mantenimiento.</li>
                                    </ul>
                                </div>
                                 <div>
                                    <h3 className="font-semibold text-lg">3. Logística: Guías de Remisión</h3>
                                    <p className="text-muted-foreground">Cuando es necesario mover un equipo (por ejemplo, para una reparación mayor o reasignación), se debe generar una **Guía de Remisión**:</p>
                                    <ul className="list-disc pl-6 mt-2 text-sm space-y-1">
                                        <li><b>Origen en Inventario:</b> La remisión se vincula a los equipos existentes en el inventario para garantizar que se está moviendo un activo conocido.</li>
                                        <li><b>Trazabilidad:</b> El documento digital registra quién entrega, quién recibe, el estado del equipo y la fecha, proporcionando un rastro auditable del traslado.</li>
                                    </ul>
                                </div>
                                 <div>
                                    <h3 className="font-semibold text-lg">4. Integraciones Futuras y Resultados</h3>
                                    <p className="text-muted-foreground">Este módulo está diseñado para escalar. Se proyecta integrar alertas automáticas para mantenimientos próximos, análisis de fallos recurrentes y una gestión de costos asociada a las reparaciones y traslados. El resultado esperado es una reducción en el tiempo de inactividad, una mayor vida útil de los activos y un control de inventario más preciso y confiable.</p>
                                </div>
                            </CardContent>
                        </Card>
                    </AccordionContent>
                </AccordionItem>
            </Accordion>
        </div>
    );
}
