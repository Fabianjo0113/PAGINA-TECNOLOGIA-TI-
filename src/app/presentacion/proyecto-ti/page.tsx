
"use client";

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { ArrowLeft, GitBranch, Layers, BrainCircuit, Puzzle, BarChart2, GanttChart, ShieldCheck } from 'lucide-react';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { PageHeader } from "@/components/page-header";
import { useEffect, useRef, useState } from "react";
import mermaid from "mermaid";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";

const architectureDiagram = `
graph LR
    subgraph "Usuario Final"
        A(Técnico / Gestor)
    end

    subgraph "Plataforma Central"
        B[Portal de Soporte y Operaciones<br><span class='text-xs font-normal text-gray-500'>Fireestudio (Next.js/React)</span>]
    end

    subgraph "Backend y Servicios (Google Cloud)"
        C[Firebase Authentication<br><span class='text-xs font-normal text-gray-500'>SSO Corporativo</span>]
        D[Cloud Firestore<br><span class='text-xs font-normal text-gray-500'>Base de Datos NoSQL</span>]
        E[Cloud Storage<br><span class='text-xs font-normal text-gray-500'>Archivos, Firmas, PDFs</span>]
        F[Cloud Functions<br><span class='text-xs font-normal text-gray-500'>Automatizaciones</span>]
    end
    
    subgraph "Integraciones Externas"
        G[Jira Service Management<br><span class='text-xs font-normal text-gray-500'>Gestión de Tickets</span>]
        H[Google Workspace<br><span class='text-xs font-normal text-gray-500'>Colaboración (Opcional)</span>]
        I[BigQuery<br><span class='text-xs font-normal text-gray-500'>Analítica Avanzada</span>]
    end

    A -- Accede a --> B
    B -- Autentica con --> C
    B -- Lee/Escribe datos en --> D
    B -- Almacena archivos en --> E
    D -- Dispara (triggers) --> F
    F -- Sincroniza con --> G
    F -- Genera reportes a --> H
    D -- Exporta datos a --> I
`;

const workflowDiagram = `
graph TD
    subgraph "Flujo Operativo Estándar"
        A[Inicio: Tarea de Mantenimiento] --> B{Busca Equipo en Portal};
        B -- Cédula o Serial --> C[Inventario General];
        C -- Datos del Equipo --> D[Crear/Editar Acta de Mantenimiento];
        D -- Registra Actividad --> E{¿Requiere Traslado?};
        E -- Sí --> F[Generar Guía de Remisión];
        E -- No --> G[Finalizar y Firmar Acta];
        F -- Confirma Recepción --> G;
        G -- Actualización Automática --> C;
    end
`;

export default function ProyectoTIPresentationPage() {
    const [loadingArch, setLoadingArch] = useState(true);
    const [loadingFlow, setLoadingFlow] = useState(true);
    const archDiagramRef = useRef<HTMLDivElement>(null);
    const flowDiagramRef = useRef<HTMLDivElement>(null);
    
    useEffect(() => {
        mermaid.initialize({ startOnLoad: false, theme: 'base', themeVariables: { primaryColor: '#f0f2f5', primaryTextColor: '#1f2937', lineColor: '#3b82f6', textColor: '#1f2937' } });
        
        const renderDiagram = async (ref: React.RefObject<HTMLDivElement>, definition: string, id: string, setLoading: (loading: boolean) => void) => {
            if (ref.current) {
                try {
                    const { svg } = await mermaid.render(id, definition);
                    if (ref.current) ref.current.innerHTML = svg;
                } catch (error) {
                    console.error(`Error rendering mermaid diagram ${id}:`, error);
                    if (ref.current) ref.current.innerHTML = '<p class="text-destructive">Error al cargar diagrama.</p>';
                } finally {
                    setLoading(false);
                }
            }
        };
        
        const timer1 = setTimeout(() => renderDiagram(archDiagramRef, architectureDiagram, 'arch-diag', setLoadingArch), 100);
        const timer2 = setTimeout(() => renderDiagram(flowDiagramRef, workflowDiagram, 'flow-diag', setLoadingFlow), 100);

        return () => { clearTimeout(timer1); clearTimeout(timer2); };
    }, []);

    return (
        <div className="w-full space-y-6">
            <PageHeader 
                title="Presentación de Proyecto: Portal de Soporte y Operaciones TI"
                description="Una visión integral del proyecto, su arquitectura, objetivos y hoja de ruta para la transformación digital de las operaciones de TI."
            />

            <Accordion type="multiple" defaultValue={['item-0', 'item-1']} className="w-full space-y-4">
                <AccordionItem value="item-0">
                    <AccordionTrigger className="text-xl font-semibold bg-muted px-4 rounded-lg">Resumen Ejecutivo</AccordionTrigger>
                    <AccordionContent className="pt-4 space-y-4">
                        <Card>
                          <CardHeader><CardTitle>Visión General</CardTitle></CardHeader>
                          <CardContent className="grid md:grid-cols-2 gap-6">
                              <div><h4 className="font-semibold text-primary">Situación Inicial</h4><p className="text-sm text-muted-foreground">Procesos manuales en documentos físicos y Excel, sin trazabilidad, con duplicidad de datos y alta carga operativa.</p></div>
                              <div><h4 className="font-semibold text-primary">Necesidad</h4><p className="text-sm text-muted-foreground">Unificar, digitalizar y automatizar procesos críticos de soporte y operaciones TI (actas, remisiones, viáticos, inventarios).</p></div>
                              <div><h4 className="font-semibold text-primary">Solución Propuesta</h4><p className="text-sm text-muted-foreground">Un portal web construido sobre Fireestudio, integrando Google Cloud y Jira para una gestión centralizada.</p></div>
                              <div><h4 className="font-semibold text-primary">Resultado Esperado</h4><p className="text-sm text-muted-foreground">Reducción de tiempos, mejora de la trazabilidad, control centralizado y reportes en tiempo real.</p></div>
                          </CardContent>
                        </Card>
                    </AccordionContent>
                </AccordionItem>

                 <AccordionItem value="item-1">
                    <AccordionTrigger className="text-xl font-semibold bg-muted px-4 rounded-lg">Arquitectura y Flujo de Trabajo</AccordionTrigger>
                    <AccordionContent className="pt-4 grid grid-cols-1 lg:grid-cols-2 gap-6">
                       <Card>
                           <CardHeader><CardTitle className="flex items-center gap-2"><BrainCircuit/> Arquitectura de la Solución</CardTitle></CardHeader>
                           <CardContent className="flex justify-center items-center p-4 bg-gray-50 rounded-b-lg">
                                {loadingArch ? <Skeleton className="h-[400px] w-full" /> : <div ref={archDiagramRef} className="w-full mermaid-container" />}
                           </CardContent>
                       </Card>
                        <Card>
                           <CardHeader><CardTitle className="flex items-center gap-2"><GitBranch/> Flujo de Trabajo Operativo</CardTitle></CardHeader>
                           <CardContent className="flex justify-center items-center p-4 bg-gray-50 rounded-b-lg">
                                {loadingFlow ? <Skeleton className="h-[400px] w-full" /> : <div ref={flowDiagramRef} className="w-full mermaid-container" />}
                           </CardContent>
                       </Card>
                    </AccordionContent>
                </AccordionItem>
                
                 <AccordionItem value="item-2">
                    <AccordionTrigger className="text-xl font-semibold bg-muted px-4 rounded-lg">Módulos y KPIs</AccordionTrigger>
                    <AccordionContent className="pt-4 grid grid-cols-1 md:grid-cols-2 gap-6">
                       <Card>
                           <CardHeader><CardTitle className="flex items-center gap-2"><Puzzle/> Módulos Funcionales</CardTitle></CardHeader>
                           <CardContent className="space-y-2">
                              {['Actas de Mantenimiento', 'Actas de Entrega/Retiro', 'Remisiones Organizacionales', 'Portal de Viáticos', 'Informes Técnicos', 'Inventario y Bodegas', 'Soporte (Jira Bridge)', 'Encuestas de Satisfacción'].map(item => <Badge key={item} variant="secondary">{item}</Badge>)}
                           </CardContent>
                       </Card>
                       <Card>
                           <CardHeader><CardTitle className="flex items-center gap-2"><BarChart2/> Indicadores de Éxito (KPIs)</CardTitle></CardHeader>
                           <CardContent className="space-y-2 text-sm">
                               <p><b>Operativos:</b> ↓ Tiempo creación actas, ↓ Retrabajo, ↑ Trazabilidad.</p>
                               <p><b>Atención:</b> ↓ Tiempo resolución incidencias, ↑ Cumplimiento SLA.</p>
                               <p><b>Administrativos:</b> ↓ Tiempo conciliación viáticos, ↑ Exactitud de inventario.</p>
                               <p><b>Adopción:</b> Usuarios activos/mes, NPS, tasa de uso por módulo.</p>
                           </CardContent>
                       </Card>
                    </AccordionContent>
                </AccordionItem>
                 <AccordionItem value="item-3">
                    <AccordionTrigger className="text-xl font-semibold bg-muted px-4 rounded-lg">Roadmap y Fases del Proyecto</AccordionTrigger>
                    <AccordionContent className="pt-4">
                        <Card>
                            <CardHeader><CardTitle className="flex items-center gap-2"><GanttChart/> Hoja de Ruta Propuesta</CardTitle></CardHeader>
                            <CardContent>
                               <ul className="space-y-4">
                                   <li><strong className="text-primary">Fase 1 (MVP - 4 a 6 semanas):</strong> Actas de Mantenimiento y Entrega/Retiro, integración básica con Jira.</li>
                                   <li><strong className="text-primary">Fase 2 (Operación - 4 a 6 semanas):</strong> Módulos de Remisiones e Inventario/Bodegas con reportes operativos.</li>
                                   <li><strong className="text-primary">Fase 3 (Administración - 4 semanas):</strong> Portal de Viáticos, Informes Técnicos y Encuestas de Satisfacción.</li>
                                   <li><strong className="text-primary">Fase 4 (Optimización - Continuo):</strong> Dashboards avanzados, analítica y mejoras de UX.</li>
                               </ul>
                            </CardContent>
                        </Card>
                    </AccordionContent>
                </AccordionItem>
            </Accordion>
        </div>
    );
}
