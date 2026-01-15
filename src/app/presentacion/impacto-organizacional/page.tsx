"use client";

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { ArrowLeft, TrendingUp, Search, Handshake, DollarSign, BrainCircuit, Users, Workflow } from 'lucide-react';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import React, { useEffect, useRef, useState } from 'react';
import mermaid from 'mermaid';
import { Skeleton } from '@/components/ui/skeleton';

const diagramBeforeAfter = `
graph TD
    subgraph "Antes: Proceso Manual y Fragmentado"
        A[Solicitud en Papel/Email] --> B{Aprobación Manual};
        B --> C[Registro en Excel Local];
        C --> D[Escaneo y Archivo Físico];
        D --> E((Datos Descentralizados y Lentos));
    end

    subgraph "Después: Ecosistema Digital Integrado"
        F[Solicitud en Portal] --> G{Flujo de Aprobación Digital};
        G --> H[Registro en Base de Datos Centralizada];
        H --> I[Generación de PDF y Trazabilidad];
        I --> J((Datos en Tiempo Real y Auditables));
    end

    style A fill:#fecaca,stroke:#b91c1c,stroke-width:2px
    style B fill:#fecaca,stroke:#b91c1c,stroke-width:2px
    style C fill:#fecaca,stroke:#b91c1c,stroke-width:2px
    style D fill:#fecaca,stroke:#b91c1c,stroke-width:2px
    style E fill:#ef4444,stroke:#991b1b,stroke-width:2px,color:#fff

    style F fill:#dbeafe,stroke:#1d4ed8,stroke-width:2px
    style G fill:#dbeafe,stroke:#1d4ed8,stroke-width:2px
    style H fill:#dbeafe,stroke:#1d4ed8,stroke-width:2px
    style I fill:#dbeafe,stroke:#1d4ed8,stroke-width:2px
    style J fill:#2563eb,stroke:#1e3a8a,stroke-width:2px,color:#fff
`;

const diagramPillars = `
graph TD
    subgraph "Fundamento: Portal de Soporte y Operaciones TI"
        M(Módulos: Actas, Inventario, Viáticos, e-lab, etc.)
    end

    subgraph "Ejes Estratégicos"
        P1[<b style='font-size:14px'>Eficiencia Administrativa</b><br>Reducción de tiempos<br>Automatización]
        P2[<b style='font-size:14px'>Blindaje Patrimonial</b><br>Trazabilidad de activos<br>Control de stock]
        P3[<b style='font-size:14px'>Gobernanza y Transparencia</b><br>Datos centralizados<br>Auditoría simplificada]
        P4[<b style='font-size:14px'>Cultura y Escalabilidad</b><br>Autogestión<br>Crecimiento modular]
    end

    M --> P1
    M --> P2
    M --> P3
    M --> P4

    subgraph "Resultado de Valor"
        R((<b style='font-size:18px; color:#166534'>Excelencia Operativa<br>y Rentabilidad</b>))
    end
    
    P1 --> R
    P2 --> R
    P3 --> R
    P4 --> R

    style M fill:#e0f2fe,stroke:#0369a1,stroke-width:2px
    style R fill:#dcfce7,stroke:#166534,stroke-width:4px
`;


export default function ImpactoOrganizacionalPage() {
    const [loadingDiagram1, setLoadingDiagram1] = useState(true);
    const [loadingDiagram2, setLoadingDiagram2] = useState(true);
    const diagramRef1 = useRef<HTMLDivElement>(null);
    const diagramRef2 = useRef<HTMLDivElement>(null);

     useEffect(() => {
        let isMounted = true;
        mermaid.initialize({
            startOnLoad: false,
            theme: 'base',
            themeVariables: {
                background: '#FFFFFF',
                primaryColor: '#F9FAFB',
                primaryTextColor: '#111827',
                primaryBorderColor: '#E5E7EB',
                lineColor: '#3B82F6',
                textColor: '#1F2937',
                fontSize: '12px',
            }
        });

        const renderDiagram = async (ref: React.RefObject<HTMLDivElement>, definition: string, id: string, setLoading: (l:boolean) => void) => {
            if (ref.current) {
                try {
                    const { svg } = await mermaid.render(id, definition);
                    if(isMounted && ref.current) ref.current.innerHTML = svg;
                } catch (error) {
                    console.error("Error rendering mermaid diagram:", error);
                    if(isMounted && ref.current) ref.current.innerHTML = '<p class="text-destructive">Error al cargar el diagrama.</p>';
                } finally {
                    if(isMounted) setLoading(false);
                }
            }
        };

        const timer1 = setTimeout(() => renderDiagram(diagramRef1, diagramBeforeAfter, 'beforeAfterDiagram', setLoadingDiagram1), 100);
        const timer2 = setTimeout(() => renderDiagram(diagramRef2, diagramPillars, 'pillarsDiagram', setLoadingDiagram2), 100);
        
        return () => {
            isMounted = false;
            clearTimeout(timer1);
            clearTimeout(timer2);
        }
    }, []);

    return (
        <div className="w-full space-y-6">
            <PageHeader 
                title="Impacto Organizacional: Transformación Digital y Excelencia Operativa"
                description="Este proyecto trasciende la gestión tradicional de TI para implantar un ecosistema digital transversal que impacta directamente en la eficiencia, gobernanza y rentabilidad de la organización."
            />
            
            <Accordion type="multiple" defaultValue={["item-0", "item-1"]} className="w-full space-y-4">
                 <AccordionItem value="item-0" className="border rounded-lg overflow-hidden bg-card">
                    <AccordionTrigger className="hover:bg-muted/50 px-4 py-3 text-lg font-semibold">
                       <Workflow className="mr-2 h-5 w-5 text-primary" /> Visualización de la Transformación
                    </AccordionTrigger>
                    <AccordionContent className="p-4 pt-0 space-y-4">
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-center">
                            <Card className="h-full">
                                <CardHeader><CardTitle>Flujo de Proceso: Antes vs. Después</CardTitle></CardHeader>
                                <CardContent className="flex justify-center items-center p-2 bg-gray-50/50 rounded-b-lg min-h-[300px]">
                                    {loadingDiagram1 ? <Skeleton className="h-[300px] w-full" /> : <div ref={diagramRef1} className="w-full mermaid-container" />}
                                </CardContent>
                            </Card>
                             <Card className="h-full">
                                <CardHeader><CardTitle>Arquitectura de Valor Estratégico</CardTitle></CardHeader>
                                <CardContent className="flex justify-center items-center p-2 bg-gray-50/50 rounded-b-lg min-h-[300px]">
                                    {loadingDiagram2 ? <Skeleton className="h-[300px] w-full" /> : <div ref={diagramRef2} className="w-full mermaid-container" />}
                                </CardContent>
                            </Card>
                        </div>
                    </AccordionContent>
                </AccordionItem>
                <AccordionItem value="item-1" className="border rounded-lg overflow-hidden bg-card">
                    <AccordionTrigger className="hover:bg-muted/50 px-4 py-3 text-lg font-semibold">
                       Análisis Estratégico y Puntos de Dolor Solucionados
                    </AccordionTrigger>
                    <AccordionContent className="p-4 pt-0 space-y-4">
                         <Card>
                            <CardHeader><CardTitle>Ejes Estratégicos</CardTitle></CardHeader>
                            <CardContent>
                                <ul className="list-disc space-y-3 pl-5 text-muted-foreground">
                                    <li><strong className="text-foreground">Maximización de la Eficiencia Administrativa:</strong> Al digitalizar flujos críticos como viáticos, actas y remisiones, reducimos drásticamente la carga operativa y los tiempos de respuesta, permitiendo que las áreas de negocio se enfoquen en actividades de valor en lugar de trámites burocráticos.</li>
                                    <li><strong className="text-foreground">Blindaje Financiero y Patrimonial:</strong> A través de una trazabilidad absoluta del ciclo de vida de los activos y una gestión inteligente de inventarios ('e-lab'), mitigamos pérdidas, optimizamos el stock de repuestos y garantizamos la extensión de la vida útil de la infraestructura tecnológica.</li>
                                    <li><strong className="text-foreground">Gobernanza y Transparencia:</strong> Establecemos una "Fuente Única de Verdad" que elimina la dispersión de información, asegurando la integridad de los datos y facilitando auditorías precisas mediante controles de acceso y flujos de aprobación estandarizados.</li>
                                    <li><strong className="text-foreground">Cultura de Autogestión y Escalabilidad:</strong> Fomentamos una cultura organizacional moderna mediante herramientas de autoservicio y una arquitectura modular escalable preparada para acompañar el crecimiento futuro de Mutualser.</li>
                                </ul>
                            </CardContent>
                        </Card>
                         <Card>
                            <CardHeader><CardTitle>Puntos de Dolor Clave Solucionados</CardTitle></CardHeader>
                             <CardContent>
                                <ul className="list-disc space-y-3 pl-5 text-muted-foreground">
                                    <li><strong className="text-foreground">Desburocratización Operativa:</strong> Eliminación de cuellos de botella mediante la automatización de procesos transversales (gestión de viáticos, remisiones y actas), reduciendo el error humano y acelerando los flujos de trabajo interdepartamentales.</li>
                                    <li><strong className="text-foreground">Inteligencia de Negocios (BI):</strong> Transformación del área de tecnología de un centro de costos a un socio estratégico, proporcionando a la dirección dashboards en tiempo real para la toma de decisiones basada en datos financieros y operativos precisos.</li>
                                    <li><strong className="text-foreground">Optimización de OPEX (Gastos Operativos):</strong> Reducción tangible de costos mediante el mantenimiento preventivo de activos, el control de fugas de inventario en bodega y la reutilización eficiente de componentes a través del módulo 'e-lab'.</li>
                                    <li><strong className="text-foreground">Trazabilidad 360°:</strong> Visibilidad total y en tiempo real sobre la ubicación, estado y responsable de cada activo de la compañía, garantizando el cumplimiento normativo y el control patrimonial.</li>
                                </ul>
                             </CardContent>
                        </Card>
                        <Card>
                            <CardHeader><CardTitle>Elevator Pitch</CardTitle></CardHeader>
                            <CardContent>
                                <blockquote className="border-l-4 border-primary pl-4 italic text-muted-foreground">
                                    "El proyecto implementa una plataforma de gestión integral que digitaliza, automatiza y centraliza la operación logística y administrativa de la organización. Su impacto radica en la eliminación de ineficiencias operativas (reducción de tiempos en trámites y viáticos), el aseguramiento del patrimonio tecnológico (control total de inventario y mantenimientos) y la evolución hacia una cultura basada en datos, donde la toma de decisiones estratégicas se respalda en indicadores de rendimiento en tiempo real y una fuente única de información confiable."
                                </blockquote>
                            </CardContent>
                        </Card>
                    </AccordionContent>
                </AccordionItem>
            </Accordion>
        </div>
    );
}
