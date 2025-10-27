"use client";

import { useEffect, useState, useRef } from 'react';
import mermaid from 'mermaid';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { FileText, Workflow, CheckCircle, Search, FileJson, Database } from 'lucide-react';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';

const flowchartDefinition = `
graph TD
    subgraph "Detección y Solicitud"
        A(Inicio de Mantenimiento) --> B{Origen de la solicitud};
        B -->|"Líder de Proceso"| C[Líder crea actividad programada];
        B -->|"Usuario"| D[Usuario reporta problema];
        C --> E(Se crea ticket en JSM);
        D --> E;
    end

    subgraph "Ejecución del Mantenimiento"
        E --> F[Auxiliar de TI recibe el ticket];
        F --> G[Busca equipo en inventario];
        G --> H[Inicia 'Acta de Mantenimiento' desde inventario];
        H --> I[Rellena checklist y observaciones];
        I --> J[Usuario y técnico firman el acta];
    end

    subgraph "Documentación y Cierre"
        J --> K[Guarda el acta en el sistema];
        K --> L{Genera PDF del acta};
        L --> M[Se adjunta PDF al ticket de JSM];
        M --> N(Cierre del caso);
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


export default function AuxiliaresPresentationPage() {
    const [loadingDiagram, setLoadingDiagram] = useState(true);
    const diagramRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        let isMounted = true;
        const diagramId = 'flowchart-svg-presentation-aux';

        async function renderDiagram() {
            if (diagramRef.current && isMounted) {
                diagramRef.current.innerHTML = ''; // Ensure the div is empty before rendering
                setLoadingDiagram(true);
                try {
                    // Make sure mermaid can find the element before rendering
                    const { svg } = await mermaid.render(diagramId, flowchartDefinition);
                    if (diagramRef.current && isMounted) {
                        diagramRef.current.innerHTML = svg;
                    }
                } catch (error) {
                    console.error("Error rendering mermaid diagram:", error);
                    if(diagramRef.current && isMounted) {
                        diagramRef.current.innerHTML = '<p class="text-destructive">Error al cargar el diagrama.</p>';
                    }
                } finally {
                    if (isMounted) {
                        setLoadingDiagram(false);
                    }
                }
            }
        }

        // Delay rendering to ensure DOM is ready and to prevent race conditions
        const timer = setTimeout(renderDiagram, 100);

        return () => {
            isMounted = false;
            clearTimeout(timer);
            // Cleanup on unmount
            if (diagramRef.current) {
                diagramRef.current.innerHTML = '';
            }
        };
    }, []);


    return (
        <div className="w-full space-y-6">
            <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
              <div className="space-y-1">
                  <h1 className="text-2xl font-bold tracking-tight">Presentación para Auxiliares de TI</h1>
                  <p className="text-muted-foreground">Una guía sobre el flujo de trabajo de mantenimiento y gestión de actas.</p>
              </div>
              <Button asChild variant="outline">
                  <Link href="/presentacion">
                    <ArrowLeft className="mr-2 h-4 w-4" /> Volver a Presentaciones
                  </Link>
                </Button>
            </header>

            <Tabs defaultValue="acta">
                <TabsList className="grid w-full grid-cols-2">
                    <TabsTrigger value="acta">Acta de Mantenimiento</TabsTrigger>
                    <TabsTrigger value="flujo">Flujo del Proceso</TabsTrigger>
                </TabsList>
                
                <TabsContent value="acta">
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2"><FileText className="text-primary"/><span>Formato de Acta de Mantenimiento</span></CardTitle>
                            <CardDescription>El formato digital estandariza la recolección de datos durante los mantenimientos preventivos.</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <p>El formulario del acta de mantenimiento es el corazón del sistema. Permite al técnico registrar de manera sistemática toda la información relevante del proceso, desde los datos del equipo y del usuario hasta el checklist de tareas realizadas y las firmas de conformidad.</p>
                            
                            <div className="border-2 border-dashed rounded-lg p-4 bg-gray-50">
                                <h3 className="text-center font-semibold mb-4">Representación Visual del Formato</h3>
                                <div className="w-full bg-white p-4 rounded-lg shadow-lg border">
                                    <div className="flex justify-between items-center pb-2 border-b">
                                        <Image src="https://i.ibb.co/VWKHwtkh/logo-mutualser.png" alt="Logo" width={120} height={30} data-ai-hint="logo company" />
                                        <div className="text-right">
                                            <p className="font-bold text-lg">Checklist de Mantenimiento</p>
                                            <p className="text-sm text-red-600 font-bold">ACTA-00123</p>
                                        </div>
                                    </div>
                                    <div className="mt-4 grid grid-cols-2 gap-4 text-sm">
                                        <div><span className="font-semibold">Usuario:</span> Juan Pérez</div>
                                        <div><span className="font-semibold">Cédula:</span> 123456789</div>
                                        <div><span className="font-semibold">Sede:</span> Oficina Principal</div>
                                        <div><span className="font-semibold">Cargo:</span> Analista</div>
                                    </div>
                                    <div className="mt-4">
                                        <h4 className="font-semibold border-b pb-1 mb-2">Datos del Equipo</h4>
                                        <p className="text-sm"><span className="font-semibold">Tipo:</span> PORTATIL, <span className="font-semibold">Serial:</span> ABC123XYZ</p>
                                    </div>
                                    <div className="mt-4">
                                        <h4 className="font-semibold border-b pb-1 mb-2">Checklist de Tareas</h4>
                                        <div className="flex items-center gap-2 text-sm"><CheckCircle className="h-4 w-4 text-green-500"/> Limpieza de partes internas y externas.</div>
                                        <div className="flex items-center gap-2 text-sm"><CheckCircle className="h-4 w-4 text-green-500"/> Verificación de Antivirus.</div>
                                    </div>
                                    <div className="mt-6 flex justify-between text-center text-sm">
                                        <div>
                                            <div className="w-40 h-16 bg-gray-200 rounded border-2 border-dashed flex items-center justify-center text-gray-400">Firma Usuario</div>
                                            <p className="mt-1 border-t pt-1">Firma Recibido</p>
                                        </div>
                                         <div>
                                            <div className="w-40 h-16 bg-gray-200 rounded border-2 border-dashed flex items-center justify-center text-gray-400">Firma Técnico</div>
                                            <p className="mt-1 border-t pt-1">Firma Entrega</p>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </TabsContent>

                <TabsContent value="flujo">
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2"><Workflow className="text-primary"/><span>Flujo del Proceso de Mantenimiento</span></CardTitle>
                            <CardDescription>Paso a paso del ciclo de vida de un mantenimiento.</CardDescription>
                        </CardHeader>
                         <CardContent className="flex flex-col items-center p-6 bg-gray-50 rounded-b-lg space-y-8">
                            {loadingDiagram && <Skeleton className="h-[500px] w-full" />}
                            <div ref={diagramRef} className={loadingDiagram ? 'hidden' : 'w-full mermaid-container'} />

                            <div className="w-full max-w-4xl space-y-6">
                                <h3 className="text-2xl font-bold text-center">Justificación y Componentes del Módulo</h3>
                                <p className="text-center text-muted-foreground">
                                    Este módulo fue diseñado para reemplazar los procesos manuales basados en Excel y papel, centralizando la información, mejorando la trazabilidad y agilizando el trabajo del equipo de soporte de TI.
                                </p>
                                
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                    <div className="border p-4 rounded-lg bg-white space-y-2">
                                        <div className="flex items-center gap-2">
                                            <FileJson className="h-6 w-6 text-primary"/>
                                            <h4 className="font-semibold">Formulario Dinámico</h4>
                                        </div>
                                        <p className="text-sm text-muted-foreground">Formulario digital que se adapta para capturar toda la información necesaria, incluyendo datos del usuario, equipos, checklists y firmas digitales.</p>
                                    </div>
                                    <div className="border p-4 rounded-lg bg-white space-y-2">
                                        <div className="flex items-center gap-2">
                                            <Search className="h-6 w-6 text-primary"/>
                                            <h4 className="font-semibold">Búsqueda y Reutilización</h4>
                                        </div>
                                        <p className="text-sm text-muted-foreground">Permite buscar actas anteriores por serial de equipo para autocompletar la información del usuario y del dispositivo, ahorrando tiempo y reduciendo errores.</p>
                                    </div>
                                    <div className="border p-4 rounded-lg bg-white space-y-2">
                                        <div className="flex items-center gap-2">
                                            <Database className="h-6 w-6 text-primary"/>
                                            <h4 className="font-semibold">Base de Datos Centralizada</h4>
                                        </div>
                                        <p className="text-sm text-muted-foreground">Toda la información se almacena de forma segura en Firestore, creando un historial completo de mantenimientos accesible desde cualquier lugar.</p>
                                    </div>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </TabsContent>
            </Tabs>
        </div>
    );
}
