
"use client";

import { useEffect, useState } from 'react';
import mermaid from 'mermaid';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { ArrowLeft, Download, Loader2, FileWord } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import jsPDF from 'jspdf';
import { Packer, Document, Paragraph, TextRun, ImageRun } from 'docx';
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
  const [exportType, setExportType] = useState<'pdf' | 'docx' | null>(null);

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
  
  const getPngDataUrl = async (svgContent: string): Promise<string | null> => {
      const image = new Image();
      const url = 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(svgContent)));

      return new Promise<string | null>((resolve) => {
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
            resolve(canvas.toDataURL('image/png'));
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
  };

  const handleExportToPdf = async () => {
    if (!svg) return;
    setIsExporting(true);
    setExportType('pdf');
  
    try {
      const pdf = new jsPDF({ orientation: 'p', unit: 'mm', format: 'letter' });
      const pngDataUrl = await getPngDataUrl(svg);
      if (!pngDataUrl) throw new Error("Failed to convert SVG to PNG.");
      
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const margin = 15;
      const contentWidth = pdfWidth - margin * 2;
      
      const img = new Image();
      img.src = pngDataUrl;
      await new Promise(resolve => { img.onload = resolve; });

      pdf.setFontSize(18);
      pdf.text("Diagrama de Flujo del Proceso de Mantenimiento", pdfWidth / 2, margin, { align: 'center' });

      const aspectRatio = img.height / img.width;
      const imgPdfHeight = contentWidth * aspectRatio;
      
      let currentY = margin + 10;
      pdf.addImage(pngDataUrl, 'PNG', margin, currentY, contentWidth, imgPdfHeight);
      currentY += imgPdfHeight + 10;

      const checkAndAddPage = (heightNeeded: number) => {
        if (currentY + heightNeeded > pdf.internal.pageSize.getHeight() - margin) {
            pdf.addPage();
            currentY = margin;
        }
      }

      checkAndAddPage(20);
      pdf.setFontSize(14);
      pdf.text("Código Fuente del Diagrama (Editable)", margin, currentY);
      currentY += 7;

      checkAndAddPage(5);
      pdf.setFontSize(9);
      pdf.setTextColor(100);
      pdf.text("Puedes copiar este código y pegarlo en un editor en línea como mermaid.live para editar.", margin, currentY);
      currentY += 10;

      checkAndAddPage(10);
      pdf.setFontSize(8);
      pdf.setFont('courier', 'normal');
      pdf.setTextColor(0);

      const codeLines = pdf.splitTextToSize(flowchartDefinition.trim(), contentWidth);
      
      for (const line of codeLines) {
        checkAndAddPage(4);
        pdf.text(line, margin, currentY);
        currentY += 4;
      }

      pdf.save("diagrama-flujo-mantenimiento.pdf");
  
    } catch (error) {
      console.error("Error exporting to PDF:", error);
    } finally {
      setIsExporting(false);
      setExportType(null);
    }
  };

  const handleExportToDocx = async () => {
    if (!svg) return;
    setIsExporting(true);
    setExportType('docx');

    try {
        const pngDataUrl = await getPngDataUrl(svg);
        if (!pngDataUrl) throw new Error("Failed to convert SVG to PNG data URL.");

        // We need the raw buffer from the data URL
        const response = await fetch(pngDataUrl);
        const imageBuffer = await response.blob();
        
        const doc = new Document({
            sections: [{
                properties: {},
                children: [
                    new Paragraph({
                        text: "Diagrama de Flujo del Proceso de Mantenimiento",
                        heading: "Heading1",
                        alignment: "center",
                    }),
                    new Paragraph({
                        children: [
                            new ImageRun({
                                data: imageBuffer,
                                transformation: {
                                    width: 600,
                                    height: 750,
                                },
                            }),
                        ],
                    }),
                    new Paragraph({
                      text: "\nCódigo Fuente del Diagrama (Editable)",
                      heading: "Heading2",
                    }),
                     new Paragraph({
                        children: [new TextRun({
                            text: flowchartDefinition.trim(),
                            font: "Courier New",
                            size: 16, // 8pt
                        })],
                        style: "code",
                    }),
                ],
            }],
             styles: {
                paragraphStyles: [{
                    id: "code",
                    name: "Code Block",
                    basedOn: "Normal",
                    next: "Normal",
                    quickFormat: true,
                    run: {
                        font: "Courier New",
                        size: 16,
                    },
                     paragraph: {
                        spacing: {
                            line: 240, // single line spacing
                        },
                    },
                }],
            }
        });

        const blob = await Packer.toBlob(doc);
        saveAs(blob, "diagrama-flujo.docx");

    } catch (error) {
        console.error("Error exporting to DOCX:", error);
    } finally {
        setIsExporting(false);
        setExportType(null);
    }
  };


  return (
    <div className="w-full">
        <div className="flex justify-between items-center mb-8">
            <h1 className="text-3xl font-bold">Diagrama de Flujo del Proceso</h1>
             <div className="flex items-center gap-2">
              <Button onClick={handleExportToPdf} variant="outline" disabled={isExporting}>
                {isExporting && exportType === 'pdf' ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Download className="mr-2 h-4 w-4" />}
                {isExporting && exportType === 'pdf' ? 'Exportando...' : 'Exportar a PDF'}
              </Button>
               <Button onClick={handleExportToDocx} variant="outline" disabled={isExporting}>
                {isExporting && exportType === 'docx' ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <FileWord className="mr-2 h-4 w-4" />}
                {isExporting && exportType === 'docx' ? 'Exportando...' : 'Exportar a Word'}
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

    