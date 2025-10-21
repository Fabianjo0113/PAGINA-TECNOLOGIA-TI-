
"use client";

import { useEffect, useState, useRef } from 'react';
import mermaid from 'mermaid';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { ArrowLeft, Download, Loader2, FileText, Workflow, Search, Database, CheckCircle, SlidersHorizontal, AlertTriangle, Cloud, Code } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { Progress } from '@/components/ui/progress';

const flowchartDefinition = `
graph TD
    subgraph "Flujo de Mantenimiento Preventivo"
        A(Inicio) --> B{Seleccionar 'Crear Acta'};
        B --> C{¿Equipo nuevo o existente?};
        C -- Existente --> D[Buscar por Serial];
        D --> E{¿Encontrado?};
        E -- Sí --> F[Autocompletar datos];
        C -- Nuevo --> G[Llenar datos manualmente];
        E -- No --> G;
        F --> H[Completar Checklist];
        G --> H;
        H --> I[Capturar Firmas Digitales];
        I --> J[Guardar Acta];
        J --> K(Acta almacenada en Firestore);
        K --> L[Generar PDF];
        L --> M((Fin));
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

export default function ActaFlowchartPage() {
  const [loading, setLoading] = useState(true);
  const diagramRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let isMounted = true;

    async function renderDiagram() {
      if (diagramRef.current) {
        try {
            // Ensure Mermaid only renders once
            if (diagramRef.current.getAttribute('data-mermaid-rendered')) {
                setLoading(false);
                return;
            }
          const { svg } = await mermaid.render('flowchart-svg-acta', flowchartDefinition);
          if (isMounted && diagramRef.current) {
            diagramRef.current.innerHTML = svg;
            diagramRef.current.setAttribute('data-mermaid-rendered', 'true');
          }
        } catch (error) {
          console.error("Error rendering mermaid diagram:", error);
        } finally {
            if (isMounted) {
                setLoading(false);
            }
        }
      }
    }

    renderDiagram();

    return () => {
      isMounted = false;
      if (diagramRef.current) {
        diagramRef.current.innerHTML = '';
        diagramRef.current.removeAttribute('data-mermaid-rendered');
      }
    };
  }, []);

  return (
    <div className="w-full space-y-6">
        <div className="flex justify-between items-center">
            <h1 className="text-3xl font-bold">Informe: Módulo de Gestión de Actas</h1>
             <Button asChild variant="outline">
                <Link href="/presentacion">
                  <ArrowLeft className="mr-2 h-4 w-4" /> Volver a Presentaciones
                </Link>
              </Button>
        </div>

        <Card>
            <CardHeader>
                <CardTitle className="flex items-center gap-2"><FileText className="text-primary"/><span>Justificación y Alcance</span></CardTitle>
                <CardDescription>Este módulo digitaliza y centraliza la creación de actas de mantenimiento y de entrega/retiro de equipos, reemplazando procesos manuales y propensos a errores.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 text-muted-foreground">
                <p>La gestión de actas en papel o en hojas de cálculo descentralizadas dificultaba la trazabilidad del historial de mantenimientos, generaba inconsistencias y consumía tiempo valioso. Este módulo soluciona estos problemas al proporcionar un formulario digital estandarizado, una base de datos centralizada y la generación automática de documentos.</p>
            </CardContent>
        </Card>

        <Card>
            <CardHeader>
                <CardTitle className="flex items-center gap-2"><Workflow className="text-primary"/><span>Flujo del Proceso</span></CardTitle>
            </CardHeader>
            <CardContent className="flex justify-center items-center p-6 bg-gray-50 rounded-b-lg">
              {loading && <Skeleton className="h-[400px] w-full" />}
              <div ref={diagramRef} className={loading ? 'hidden' : 'w-full mermaid-container'} />
            </CardContent>
        </Card>

        <Card>
             <CardHeader>
                <CardTitle className="flex items-center gap-2"><SlidersHorizontal className="text-primary"/><span>Componentes y Funcionalidades</span></CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="flex items-start gap-3 p-3 rounded-lg bg-muted/50">
                    <Search className="h-5 w-5 text-primary mt-1"/>
                    <div>
                        <h4 className="font-semibold">Búsqueda y Autocompletado</h4>
                        <p className="text-sm text-muted-foreground">Permite buscar un equipo por su número de serial y autocompletar la información del usuario y del dispositivo, agilizando la creación de nuevas actas.</p>
                    </div>
                </div>
                 <div className="flex items-start gap-3 p-3 rounded-lg bg-muted/50">
                    <FileText className="h-5 w-5 text-primary mt-1"/>
                    <div>
                        <h4 className="font-semibold">Formulario Digital</h4>
                        <p className="text-sm text-muted-foreground">Formularios estandarizados para actas de mantenimiento y de entrega/retiro con checklists, campos de texto y captura de firmas digitales.</p>
                    </div>
                </div>
                 <div className="flex items-start gap-3 p-3 rounded-lg bg-muted/50">
                    <Database className="h-5 w-5 text-primary mt-1"/>
                    <div>
                        <h4 className="font-semibold">Base de Datos Centralizada</h4>
                        <p className="text-sm text-muted-foreground">Toda la información se almacena de forma segura en Firestore, creando un historial completo y auditable.</p>
                    </div>
                </div>
                 <div className="flex items-start gap-3 p-3 rounded-lg bg-muted/50">
                    <Download className="h-5 w-5 text-primary mt-1"/>
                    <div>
                        <h4 className="font-semibold">Exportación a PDF</h4>
                        <p className="text-sm text-muted-foreground">Genera un documento PDF con formato profesional de cada acta, listo para ser archivado o enviado.</p>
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
                        <li className="flex items-center gap-2"><CheckCircle className="h-4 w-4 text-green-500"/>Formulario de Mantenimiento Preventivo.</li>
                        <li className="flex items-center gap-2"><CheckCircle className="h-4 w-4 text-green-500"/>Formulario de Entrega/Retiro.</li>
                        <li className="flex items-center gap-2"><CheckCircle className="h-4 w-4 text-green-500"/>Generación de PDF para ambos tipos de acta.</li>
                        <li className="flex items-center gap-2"><CheckCircle className="h-4 w-4 text-green-500"/>Historial y búsqueda de actas.</li>
                        <li className="flex items-center gap-2"><CheckCircle className="h-4 w-4 text-green-500"/>Firmas digitales.</li>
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
                                <li>Notificaciones automáticas por correo para mantenimientos próximos a vencer.</li>
                                <li>Integración con el módulo de Inventario para actualizar estado de equipos.</li>
                            </ul>
                        </div>
                    </div>
                     <div className="flex items-start gap-3">
                        <Cloud className="h-5 w-5 text-blue-500 mt-1 flex-shrink-0"/>
                        <div>
                            <h4 className="font-semibold">Proyección Futura</h4>
                             <ul className="list-disc pl-5 text-sm text-muted-foreground">
                                <li>Reportes avanzados sobre recurrencia de fallos por modelo o marca.</li>
                                <li>Adjuntar PDFs generados directamente a los tickets de Jira Service Management.</li>
                            </ul>
                        </div>
                    </div>
                 </CardContent>
            </Card>
        </div>
    </div>
  );
}
