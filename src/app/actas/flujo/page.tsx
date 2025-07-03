
"use client";

import { useEffect, useState } from 'react';
import mermaid from 'mermaid';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { ArrowLeft, Download, Loader2 } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { Document, Packer, Paragraph, ImageRun, TextRun, HeadingLevel, AlignmentType } from 'docx';
import { saveAs } from 'file-saver';

const flowchartDefinition = `
graph TD
    subgraph "Fase de Creación"
        A(Inicio) --> B{Login de Usuario};
        B --> C[Seleccionar 'Checklist de mantenimientos'];
        C --> D[Llenar Datos de Usuario y Equipo];
        D --> E{¿Buscar por Serial?};
        E -- Sí --> F[Buscar Acta Anterior];
        F --> G{¿Datos Encontrados?};
        G -- Sí --> H[Autocompletar Datos];
        G -- No --> I[Llenado Manual];
        E -- No --> I;
        H --> J[Completar Checklists y Firmas];
        I --> J;
    end

    subgraph "Fase de Guardado"
        J --> K[Click en 'Guardar Acta'];
        K --> L[Sistema Genera Consecutivo];
        L --> M[Guarda Acta en Base de Datos];
        M --> N{¿Guardado Exitoso?};
        N -- Sí --> O[Notificación de Éxito];
        N -- No --> P[Notificación de Error];
    end

    subgraph "Fase Post-Creación"
        O --> Q[Redirección a Vista Previa];
        Q --> R{Acciones Posibles};
        R -- Descargar --> S[Generar PDF];
        R -- Editar --> T[Crear Nueva Acta Basada en la Actual];
        R -- Volver --> U[Ir al Listado de Actas];
    end
    
    P --> K;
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
  const [svg, setSvg] = useState('');
  const [loading, setLoading] = useState(true);
  const [isExporting, setIsExporting] = useState(false);

  useEffect(() => {
    async function renderDiagram() {
      try {
        const { svg } = await mermaid.render('flowchart-svg', flowchartDefinition);
        setSvg(svg);
      } catch (error) {
        console.error("Error rendering mermaid diagram:", error);
      } finally {
        setLoading(false);
      }
    }
    const timer = setTimeout(renderDiagram, 100);
    return () => clearTimeout(timer);
  }, []);

  const handleExportToWord = async () => {
    if (!svg) {
      console.error("SVG content is not available for export.");
      return;
    }
    setIsExporting(true);
  
    try {
      const image = new Image();
      // Use a data URI to avoid tainting the canvas
      const url = 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(svg)));

      const pngBlob = await new Promise<Blob | null>((resolve) => {
        image.onload = () => {
          const canvas = document.createElement('canvas');
          const padding = 20;
          canvas.width = image.width + padding * 2;
          canvas.height = image.height + padding * 2;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.fillStyle = 'white';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            ctx.drawImage(image, padding, padding);
            canvas.toBlob((blob) => resolve(blob), 'image/png');
          } else {
            resolve(null);
          }
        };
        image.onerror = () => {
          console.error("Could not load SVG as image.");
          resolve(null);
        };
        image.src = url;
      });
  
      if (!pngBlob) throw new Error("Failed to convert SVG to PNG.");
      
      const imageBuffer = await pngBlob.arrayBuffer();
  
      const doc = new Document({
        sections: [{
          children: [
            new Paragraph({
                text: "Diagrama de Flujo del Proceso de Mantenimiento",
                heading: HeadingLevel.HEADING_1,
                alignment: AlignmentType.CENTER,
                spacing: { after: 400 },
            }),
            new Paragraph({
              children: [
                new ImageRun({
                  data: imageBuffer,
                  transformation: {
                    width: 600,
                    height: (600 / image.width) * image.height,
                  },
                }),
              ],
            }),
             new Paragraph({
              text: "Código Fuente del Diagrama (Editable)",
              heading: HeadingLevel.HEADING_2,
              spacing: { before: 400, after: 200 },
            }),
            new Paragraph({
              children: [
                new TextRun({
                  text: "Puedes copiar este código y pegarlo en un editor en línea como mermaid.live para editar el diagrama.",
                  italics: true,
                  color: "888888",
                  size: 18, // 9pt
                }),
              ],
               spacing: { after: 100 },
            }),
            new Paragraph({
              text: flowchartDefinition.trim(),
              style: "code",
            }),
          ],
        }],
        styles: {
            paragraphStyles: [
                {
                    id: "code",
                    name: "Code Block",
                    basedOn: "Normal",
                    next: "Normal",
                    run: {
                      font: {
                          name: "Consolas",
                      },
                      size: 18, // 9pt
                    },
                    paragraph: {
                        border: {
                            top: { style: "single", size: 4, color: "auto" },
                            bottom: { style: "single", size: 4, color: "auto" },
                            left: { style: "single", size: 4, color: "auto" },
                            right: { style: "single", size: 4, color: "auto" },
                        },
                        shading: {
                            type: "clear",
                            fill: "F1F1F1",
                            color: "auto",
                        },
                        indent: { left: 400, right: 400 },
                        spacing: { before: 200, after: 200, line: 276 },
                    },
                },
            ],
        },
      });
  
      const docxBlob = await Packer.toBlob(doc);
      saveAs(docxBlob, "diagrama-flujo-mantenimiento.docx");
  
    } catch (error) {
      console.error("Error exporting to Word:", error);
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="w-full">
        <div className="flex justify-between items-center mb-8">
            <h1 className="text-3xl font-bold">Diagrama de Flujo del Proceso</h1>
             <div className="flex items-center gap-2">
              <Button onClick={handleExportToWord} variant="outline" disabled={isExporting || loading}>
                {isExporting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Download className="mr-2 h-4 w-4" />}
                {isExporting ? 'Exportando...' : 'Exportar a Word'}
              </Button>
              <Button asChild variant="outline">
                <Link href="/actas">
                  <ArrowLeft className="mr-2 h-4 w-4" /> Volver al Listado
                </Link>
              </Button>
            </div>
        </div>
        <Card>
            <CardHeader>
                <CardTitle>Flujo de Creación de Acta de Mantenimiento</CardTitle>
                <CardDescription>Este diagrama describe el proceso completo desde la creación hasta la visualización de un acta de mantenimiento.</CardDescription>
            </CardHeader>
            <CardContent className="flex justify-center items-center p-6 bg-gray-50 rounded-b-lg">
              {loading ? (
                 <Skeleton className="h-[600px] w-full" />
              ) : (
                <div dangerouslySetInnerHTML={{ __html: svg }} className="w-full mermaid-container" />
              )}
            </CardContent>
        </Card>
    </div>
  );
}
