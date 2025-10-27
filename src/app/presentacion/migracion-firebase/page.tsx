"use client";

import { useEffect, useState, useRef } from 'react';
import mermaid from 'mermaid';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { ArrowLeft, Loader2, Workflow, AlertTriangle, ShieldCheck, Database, GitBranch, FileText, Download } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import { useToast } from '@/hooks/use-toast';

const flowchartDefinition = `
graph TD
    subgraph "Cuenta Gratuita (Personal)"
        A[Firebase Studio] --> P[Proyecto Existente];
        P -- Lleno --> L1[Límite 1GB];
        P -- Inestable --> L2[Pérdida de Configuración];
        L1 & L2 --> R1{Bloqueo y Lentitud};
        A --> X1(X Exportación Directa);
    end

    subgraph "Cuenta Corporativa (Deseada)"
        B[Google Cloud] --> FP[Proyecto Firebase Corp.];
        FP -- Objetivo --> P_Migrado(Proyecto Migrado);
    end

    subgraph "Estrategias de Migración"
        S1{Actualizar a Plan de Pago} --> S1_Desc[Usuario no desea en cuenta personal];
        S2{Migración Manual} --> S2_Desc[Posible pero lento];
    end

    subgraph "Desafío Principal"
        D1[Usuario con Permisos Admin] -- Intenta usar --> B;
        B -- Redirige a --> A;
        D1 -- Crea --> D2{Nuevos Recursos en Cuenta Personal};
        D2 -- No en --> FP;
        D1 --> Problema{Problema de Permisos o Configuración};
    end

    R1 --> S1;
    R1 --> S2;
    X1 --> S1;

    style A fill:#f9f,stroke:#333,stroke-width:2px
    style B fill:#bbf,stroke:#333,stroke-width:2px
    style L1 fill:#fecaca,stroke:#b91c1c
    style L2 fill:#fecaca,stroke:#b91c1c
    style R1 fill:#ef4444,stroke:#b91c1c,color:white
    style X1 fill:#fee2e2,stroke:#ef4444
    style Problema fill:#ffedd5,stroke:#f97316
`;

mermaid.initialize({
  startOnLoad: false,
  theme: 'base',
  themeVariables: {
    background: '#ffffff',
    primaryColor: '#F8F9FA',
    primaryTextColor: '#1C2B3A',
    primaryBorderColor: '#DEE2E6',
    lineColor: '#4B5563',
    textColor: '#030712',
    fontSize: '14px',
  },
  flowchart: {
    curve: 'basis',
  },
});

export default function MigracionFirebasePage() {
  const [loading, setLoading] = useState(true);
  const [isExporting, setIsExporting] = useState(false);
  const { toast } = useToast();
  const diagramRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let isMounted = true;
    async function renderDiagram() {
      if (diagramRef.current && isMounted) {
        diagramRef.current.innerHTML = ''; // Limpiar antes de renderizar
        try {
          const { svg } = await mermaid.render('migracion-flowchart-svg', flowchartDefinition);
          if (isMounted && diagramRef.current) {
            diagramRef.current.innerHTML = svg;
          }
        } catch (error) {
          console.error("Error rendering mermaid diagram:", error);
          if (isMounted && diagramRef.current) {
            diagramRef.current.innerHTML = '<p class="text-destructive">Error al cargar el diagrama.</p>';
          }
        } finally {
            if(isMounted) {
                setLoading(false);
            }
        }
      }
    }
    renderDiagram();
    return () => {
        isMounted = false;
        // Clean up the container when the component unmounts
        if (diagramRef.current) {
            diagramRef.current.innerHTML = '';
        }
    };
  }, []);

  const handleExportPdf = async () => {
    if (!diagramRef.current?.innerHTML) {
        toast({ title: "Error", description: "El diagrama aún no se ha cargado.", variant: "destructive" });
        return;
    }
    setIsExporting(true);
    toast({ title: "Generando PDF...", description: "Esto puede tardar un momento." });

    try {
        const svgElement = diagramRef.current.querySelector('svg');
        if (!svgElement) throw new Error("SVG not found");

        const svgData = new XMLSerializer().serializeToString(svgElement);

        const pdf = new jsPDF({ orientation: 'p', unit: 'mm', format: 'letter' });
        const margin = 15;
        const pageWidth = pdf.internal.pageSize.getWidth();
        const pageHeight = pdf.internal.pageSize.getHeight();
        let y = margin;

        pdf.setFontSize(18);
        pdf.text("Resumen: Migración de Proyecto Firebase", pageWidth / 2, y, { align: 'center' });
        y += 15;
        
        pdf.setFontSize(14);
        pdf.text("Diagrama del Problema", margin, y);
        y += 5;

        // Add Diagram
        const image = new Image();
        const url = 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(svgData)));
        const pngDataUrl = await new Promise<string | null>((resolve) => {
            image.onload = () => {
                const canvas = document.createElement('canvas');
                canvas.width = image.width + 40;
                canvas.height = image.height + 40;
                const ctx = canvas.getContext('2d');
                if (ctx) {
                    ctx.fillStyle = 'white';
                    ctx.fillRect(0, 0, canvas.width, canvas.height);
                    ctx.drawImage(image, 20, 20);
                    resolve(canvas.toDataURL('image/png'));
                } else { resolve(null); }
            };
            image.onerror = () => { resolve(null); };
            image.src = url;
        });

        if (pngDataUrl) {
            const imgProps = pdf.getImageProperties(pngDataUrl);
            const imgWidth = pageWidth - margin * 2;
            const imgHeight = (imgProps.height * imgWidth) / imgProps.width;
            if (y + imgHeight > pageHeight - margin) {
                pdf.addPage();
                y = margin;
            }
            pdf.addImage(pngDataUrl, 'PNG', margin, y, imgWidth, imgHeight);
            y += imgHeight + 10;
        }

        // Add Summary Text
        if (y + 10 > pageHeight - margin) {
            pdf.addPage();
            y = margin;
        }
        pdf.setFontSize(14);
        pdf.text("Resumen Detallado del Caso", margin, y);
        y += 10;

        const summarySections = [
            {
                title: "Situación Actual y Limitaciones",
                content: "Un usuario está intentando migrar un proyecto de Firebase de una cuenta gratuita a una cuenta corporativa en Google Cloud. La versión gratuita de Firebase Studio presenta varias limitaciones que dificultan este proceso. Se menciona que en ocasiones se pierde la configuración y la conexión con el proyecto, lo que interrumpe el trabajo. Además, la versión gratuita impone un límite de almacenamiento de 1 GB, el cual ya está lleno, ralentizando los procesos y evitando la adición de nuevo contenido. La principal barrera es la imposibilidad de exportar el proyecto directamente desde la cuenta gratuita a un archivo para su posterior importación en la cuenta corporativa. Cualquier intento de exportación o de usar funcionalidades avanzadas en la cuenta gratuita requiere la actualización a un plan de pago como \"Blaze\" o \"Pay As You Go\", lo que el usuario quiere evitar en su cuenta personal."
            },
            {
                title: "Posibles Soluciones y Estrategias de Migración",
                content: "Se ha sugerido la opción de actualizar la cuenta actual a un plan \"Pay As You Go\" para superar las limitaciones de almacenamiento y permitir la exportación del proyecto. Sin embargo, el usuario prefiere no usar su cuenta personal con un plan de pago. Otra alternativa explorada es la migración manual, copiando y pegando el código de los módulos individuales del proyecto, lo cual es posible pero consume mucho tiempo, aunque evita el pago adicional. Se ha creado una cuenta corporativa en Google Cloud y se ha otorgado acceso a los usuarios relevantes. El objetivo es mover el proyecto existente a esta nueva cuenta corporativa sin empezar desde cero, aprovechando el progreso ya logrado."
            },
            {
                title: "Desafíos Técnicos y Permisos",
                content: "Al intentar trabajar en el entorno corporativo, el usuario encuentra dificultades para iniciar Firebase Studio desde la cuenta de Google Cloud Platform (GCP) corporativa y asociar los proyectos creados con esta cuenta. Cuando se intenta crear algo nuevo, se genera en la cuenta personal del usuario en lugar de la corporativa, a pesar de que el usuario tiene permisos de administrador de Firebase y rol de usuario de Gemini en el proyecto corporativo. Esto sugiere un problema de permisos o de configuración que impide que Firebase Studio reconozca la cuenta corporativa como el destino predeterminado para nuevos proyectos o para la asociación del proyecto existente. Se requiere una investigación más profunda sobre cómo integrar Firebase Studio directamente con el proyecto de GCP corporativo y asegurar que los nuevos elementos se creen en el espacio correcto. La sesión concluye con la necesidad de documentar el caso y un compromiso de investigar el problema de permisos y la integración de Firebase Studio con la cuenta corporativa."
            }
        ];

        summarySections.forEach(section => {
            if (y + 10 > pageHeight - margin) {
                pdf.addPage();
                y = margin;
            }
            pdf.setFontSize(12);
            pdf.setFont('helvetica', 'bold');
            pdf.text(section.title, margin, y);
            y += 7;
            
            pdf.setFontSize(10);
            pdf.setFont('helvetica', 'normal');
            const splitText = pdf.splitTextToSize(section.content, pageWidth - margin * 2);
            
            for (const line of splitText) {
                if (y + 5 > pageHeight - margin) {
                    pdf.addPage();
                    y = margin;
                }
                pdf.text(line, margin, y);
                y += 5;
            }
            y += 5;
        });

        pdf.save('resumen-migracion-firebase.pdf');
        toast({ title: "PDF Generado", description: "El documento se ha descargado exitosamente." });

    } catch (error) {
        console.error("Error generating PDF:", error);
        toast({ title: "Error", description: "No se pudo generar el PDF.", variant: "destructive" });
    } finally {
        setIsExporting(false);
    }
  };


  return (
    <div className="w-full space-y-6">
        <div className="flex justify-between items-center">
            <h1 className="text-xl font-bold">Resumen: Migración de Proyecto Firebase</h1>
            <div className="flex gap-2">
                <Button variant="outline" onClick={handleExportPdf} disabled={loading || isExporting}>
                    {isExporting ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : <Download className="mr-2 h-4 w-4" />}
                    {isExporting ? 'Exportando...' : 'Descargar PDF'}
                </Button>
                <Button asChild variant="outline">
                    <Link href="/presentacion">
                        <ArrowLeft className="mr-2 h-4 w-4" /> Volver a Presentaciones
                    </Link>
                </Button>
            </div>
        </div>

        <Card>
            <CardHeader>
                <CardTitle className="flex items-center gap-2"><GitBranch className="text-primary"/><span>Diagrama del Problema</span></CardTitle>
                <CardDescription>Visualización del flujo, los bloqueos y los desafíos en la migración del proyecto.</CardDescription>
            </CardHeader>
            <CardContent className="flex justify-center items-center p-6 bg-muted rounded-b-lg min-h-[400px]">
              {loading && (
                 <Skeleton className="h-[500px] w-full" />
              )}
              <div ref={diagramRef} className={loading ? 'hidden' : 'w-full'} />
            </CardContent>
        </Card>

        <Card>
             <CardHeader>
                <CardTitle className="flex items-center gap-2"><FileText className="text-primary"/><span>Resumen Detallado del Caso</span></CardTitle>
                <CardDescription>Análisis de la situación actual, las soluciones exploradas y los desafíos técnicos encontrados.</CardDescription>
            </CardHeader>
            <CardContent>
                <Accordion type="multiple" defaultValue={['item-1']} className="w-full">
                    <AccordionItem value="item-1">
                        <AccordionTrigger className="text-lg font-semibold">
                            <div className="flex items-center gap-3"><AlertTriangle className="h-5 w-5 text-destructive" /><span>Situación Actual y Limitaciones</span></div>
                        </AccordionTrigger>
                        <AccordionContent className="pt-2 pl-4 text-base text-muted-foreground space-y-2">
                           <p>Un usuario está intentando migrar un proyecto de Firebase de una cuenta gratuita a una cuenta corporativa en Google Cloud. La versión gratuita de Firebase Studio presenta varias limitaciones que dificultan este proceso. Se menciona que en ocasiones se pierde la configuración y la conexión con el proyecto, lo que interrumpe el trabajo.</p>
                           <p>Además, la versión gratuita impone un límite de almacenamiento de 1 GB, el cual ya está lleno, ralentizando los procesos y evitando la adición de nuevo contenido. La principal barrera es la imposibilidad de exportar el proyecto directamente desde la cuenta gratuita a un archivo para su posterior importación en la cuenta corporativa. Cualquier intento de exportación o de usar funcionalidades avanzadas en la cuenta gratuita requiere la actualización a un plan de pago como "Blaze" o "Pay As You Go", lo que el usuario quiere evitar en su cuenta personal.</p>
                        </AccordionContent>
                    </AccordionItem>
                    <AccordionItem value="item-2">
                        <AccordionTrigger className="text-lg font-semibold">
                           <div className="flex items-center gap-3"><ShieldCheck className="h-5 w-5 text-green-600" /><span>Posibles Soluciones y Estrategias</span></div>
                        </AccordionTrigger>
                        <AccordionContent className="pt-2 pl-4 text-base text-muted-foreground space-y-2">
                            <p>Se ha sugerido la opción de actualizar la cuenta actual a un plan "Pay As You Go" para superar las limitaciones de almacenamiento y permitir la exportación del proyecto. Sin embargo, el usuario prefiere no usar su cuenta personal con un plan de pago. Otra alternativa explorada es la migración manual, copiando y pegando el código de los módulos individuales del proyecto, lo cual es posible pero consume mucho tiempo, aunque evita el pago adicional.</p>
                            <p>Se ha creado una cuenta corporativa en Google Cloud y se ha otorgado acceso a los usuarios relevantes. El objetivo es mover el proyecto existente a esta nueva cuenta corporativa sin empezar desde cero, aprovechando el progreso ya logrado.</p>
                        </AccordionContent>
                    </AccordionItem>
                     <AccordionItem value="item-3">
                        <AccordionTrigger className="text-lg font-semibold">
                           <div className="flex items-center gap-3"><Database className="h-5 w-5 text-blue-500" /><span>Desafíos Técnicos y Permisos</span></div>
                        </AccordionTrigger>
                        <AccordionContent className="pt-2 pl-4 text-base text-muted-foreground space-y-2">
                            <p>Al intentar trabajar en el entorno corporativo, el usuario encuentra dificultades para iniciar Firebase Studio desde la cuenta de Google Cloud Platform (GCP) corporativa y asociar los proyectos creados con esta cuenta. Cuando se intenta crear algo nuevo, se genera en la cuenta personal del usuario en lugar de la corporativa, a pesar de que el usuario tiene permisos de administrador de Firebase y rol de usuario de Gemini en el proyecto corporativo.</p>
                            <p>Esto sugiere un problema de permisos o de configuración que impide que Firebase Studio reconozca la cuenta corporativa como el destino predeterminado para nuevos proyectos o para la asociación del proyecto existente. Se requiere una investigación más profunda sobre cómo integrar Firebase Studio directamente con el proyecto de GCP corporativo y asegurar que los nuevos elementos se creen en el espacio correcto. La sesión concluye con la necesidad de documentar el caso y un compromiso de investigar el problema de permisos y la integración de Firebase Studio con la cuenta corporativa.</p>
                        </AccordionContent>
                    </AccordionItem>
                </Accordion>
            </CardContent>
        </Card>
    </div>
  );
}
