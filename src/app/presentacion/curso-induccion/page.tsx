"use client";

import { useEffect, useState, useRef } from 'react';
import mermaid from 'mermaid';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { ArrowLeft, Workflow, BookOpen, CheckCircle, Brain, AlertTriangle, Cloud, Settings, Award } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { Progress } from '@/components/ui/progress';

const flowchartDefinition = `
graph TD
    A[Inicio: Acceso al Curso] --> B{Lecciones Teóricas};
    B --> C[Uso de Herramientas: Jira, OneDrive, Outlook];
    C --> D[Políticas de Seguridad y Buen Uso];
    D --> E[Participación en Foro (Opcional)];
    E --> F[Valoración del Curso];
    F --> G(Evaluación Final);
    G -- >80% --> H[Certificado de Finalización];
    G -- <80% --> I{Repasar Módulos};
    I --> G;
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

export default function CursoInduccionPresentationPage() {
    const [loadingDiagram, setLoadingDiagram] = useState(true);
    const diagramRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        let isMounted = true;
        async function renderDiagram() {
          if (diagramRef.current && isMounted) {
            try {
              if(diagramRef.current.getAttribute('data-mermaid-rendered')) {
                  setLoadingDiagram(false);
                  return;
              }
              const { svg } = await mermaid.render('curso-flowchart-svg', flowchartDefinition);
              if(isMounted && diagramRef.current) {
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
            if (diagramRef.current) {
                diagramRef.current.innerHTML = '';
                diagramRef.current.removeAttribute('data-mermaid-rendered');
            }
        };
    }, []);

    return (
        <div className="w-full space-y-6">
            <div className="flex justify-between items-center">
                <h1 className="text-3xl font-bold">Informe: Módulo de Curso de Inducción</h1>
                <Button asChild variant="outline">
                    <Link href="/presentacion">
                        <ArrowLeft className="mr-2 h-4 w-4" /> Volver
                    </Link>
                </Button>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2"><BookOpen className="text-primary"/><span>Justificación y Alcance</span></CardTitle>
                    <CardDescription>Estandariza y automatiza el proceso de capacitación inicial para los nuevos integrantes del equipo de TI, asegurando una base de conocimiento homogénea.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4 text-muted-foreground">
                    <p>El proceso de incorporación de nuevos auxiliares de TI requería de un acompañamiento manual y repetitivo. Este módulo de e-learning centraliza todo el material de inducción, permitiendo a los nuevos colaboradores aprender a su propio ritmo y liberando tiempo del equipo senior. El sistema garantiza que todos los temas clave sean cubiertos y evaluados.</p>
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2"><Workflow className="text-primary"/><span>Flujo del Aprendizaje</span></CardTitle>
                </CardHeader>
                <CardContent className="flex justify-center items-center p-6 bg-gray-50 rounded-b-lg">
                    {loadingDiagram ? (
                        <Skeleton className="h-[400px] w-full" />
                    ) : (
                        <div ref={diagramRef} className="w-full mermaid-container" />
                    )}
                </CardContent>
            </Card>

            <Card>
                 <CardHeader>
                    <CardTitle className="flex items-center gap-2"><Brain className="text-primary"/><span>Componentes y Funcionalidades</span></CardTitle>
                </CardHeader>
                <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="flex items-start gap-3 p-3 rounded-lg bg-muted/50">
                        <BookOpen className="h-5 w-5 text-primary mt-1"/>
                        <div>
                            <h4 className="font-semibold">Contenido Estructurado</h4>
                            <p className="text-sm text-muted-foreground">Lecciones organizadas por módulos temáticos: políticas, acceso al dominio, uso de herramientas (Jira, OneDrive, Outlook), etc.</p>
                        </div>
                    </div>
                     <div className="flex items-start gap-3 p-3 rounded-lg bg-muted/50">
                        <Progress value={50} className="w-5 h-5 mt-1"/>
                        <div>
                            <h4 className="font-semibold">Seguimiento de Progreso</h4>
                            <p className="text-sm text-muted-foreground">El sistema registra las lecciones completadas por cada usuario, mostrando una barra de progreso general.</p>
                        </div>
                    </div>
                     <div className="flex items-start gap-3 p-3 rounded-lg bg-muted/50">
                        <Award className="h-5 w-5 text-primary mt-1"/>
                        <div>
                            <h4 className="font-semibold">Evaluación Final</h4>
                            <p className="text-sm text-muted-foreground">Un cuestionario de selección múltiple y verdadero/falso que evalúa los conocimientos adquiridos en el curso.</p>
                        </div>
                    </div>
                     <div className="flex items-start gap-3 p-3 rounded-lg bg-muted/50">
                        <Settings className="h-5 w-5 text-primary mt-1"/>
                        <div>
                            <h4 className="font-semibold">Navegación Condicional</h4>
                            <p className="text-sm text-muted-foreground">Los usuarios solo pueden avanzar a la siguiente lección tras marcar la actual como completada, asegurando un aprendizaje secuencial.</p>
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
                            <li className="flex items-center gap-2"><CheckCircle className="h-4 w-4 text-green-500"/>Estructura de lecciones y módulos.</li>
                            <li className="flex items-center gap-2"><CheckCircle className="h-4 w-4 text-green-500"/>Sistema de seguimiento de progreso por usuario.</li>
                            <li className="flex items-center gap-2"><CheckCircle className="h-4 w-4 text-green-500"/>Foro de discusión y formulario de valoración.</li>
                            <li className="flex items-center gap-2"><CheckCircle className="h-4 w-4 text-green-500"/>Evaluación final con sistema de calificación y reintentos.</li>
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
                                    <li>Generación automática del certificado en PDF.</li>
                                </ul>
                            </div>
                        </div>
                         <div className="flex items-start gap-3">
                            <Cloud className="h-5 w-5 text-blue-500 mt-1 flex-shrink-0"/>
                            <div>
                                <h4 className="font-semibold">Proyección Futura</h4>
                                 <ul className="list-disc pl-5 text-sm text-muted-foreground">
                                    <li>Crear un panel de administrador para ver el progreso de todos los usuarios.</li>
                                    <li>Expandir el campus con nuevos cursos (ej: Ciberseguridad, Power BI).</li>
                                    <li>Integrar videos y contenido multimedia interactivo en las lecciones.</li>
                                </ul>
                            </div>
                        </div>
                     </CardContent>
                </Card>
            </div>
        </div>
    );
}