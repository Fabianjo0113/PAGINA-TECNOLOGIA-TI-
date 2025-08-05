
"use client";

import { useEffect, useState } from 'react';
import mermaid from 'mermaid';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { ArrowLeft, Download, Loader2, Workflow } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import jsPDF from 'jspdf';
import 'jspdf-autotable';

const flowchartDefinition = `
graph TD
    subgraph "Portal de Acceso"
        A(Inicio) --> B{Login};
        B -- "Auxiliar de TI" --> C[Menú Principal];
        B -- "Admin" --> C;
    end

    subgraph "Módulo de Mantenimiento"
        C --> D[Mantenimiento];
        D --> E[Inventario];
        E --> F[Seleccionar Equipo];
        F --> G[Crear Acta de Mantenimiento];
        G --> H[Guardar y Generar PDF];
        D --> I[Programar Mantenimiento];
        I --> J[Cronograma Mensual];
    end

    subgraph "Módulo de Gestión de Actas"
        C -- "Admin" --> K[Gestión de Actas];
        K --> L[Acta de Entrega/Retiro];
        K --> M[Informe Técnico];
    end
    
    subgraph "Módulo Financiero"
        C --> N[Financiera];
        N --> O[Solicitud de Viáticos];
        O --> P[Historial y Aprobación];
        N --> Q[Tabla de Viáticos];
    end

    subgraph "Tienda e-lab (Admin)"
        C -- "Admin" --> R[e-lab Tienda];
        R --> S[Gestionar Productos];
        R --> T[Ver Pedidos];
        T --> U[Actualizar Estado de Pedido];
        U -- "Estado: Despachado" --> V[Generar Remisión Automática];
    end

    subgraph "Capacitación y Ayuda"
        C --> W[Curso de Inducción];
        C -- "Admin" --> X[Tutoriales];
        C -- "Admin" --> Y[Base de Conocimiento con IA];
    end
    
    subgraph "Administración (Admin)"
        C -- "Admin" --> Z[Administración];
        Z --> AA[Gestión de Usuarios];
        Z --> AB[Dashboard de Reportes];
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

export default function GeneralFlowchartPage() {
  const [svg, setSvg] = useState('');
  const [loading, setLoading] = useState(true);
  const [isExporting, setIsExporting] = useState(false);

  useEffect(() => {
    async function renderDiagram() {
      try {
        const { svg } = await mermaid.render('general-flowchart-svg', flowchartDefinition);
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

  const handleExportToPdf = async () => {
    if (!svg) return;
    setIsExporting(true);
  
    try {
      const pdf = new jsPDF({ orientation: 'l', unit: 'mm', format: 'legal' });
      const image = new Image();
      const url = 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(svg)));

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
  
      if (!pngDataUrl) throw new Error("Failed to convert SVG to PNG.");
      
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = pdf.internal.pageSize.getHeight();
      const margin = 15;
      const contentWidth = pdfWidth - margin * 2;
      const contentHeight = pdfHeight - margin * 2;

      pdf.setFontSize(18);
      pdf.text("Flujograma General del Portal de TI", pdfWidth / 2, margin, { align: 'center' });

      const imgWidth = image.width;
      const imgHeight = image.height;
      const aspectRatio = imgHeight / imgWidth;
      
      let imgPdfWidth = contentWidth;
      let imgPdfHeight = contentWidth * aspectRatio;

      if (imgPdfHeight > contentHeight) {
          imgPdfHeight = contentHeight;
          imgPdfWidth = contentHeight / aspectRatio;
      }
      
      const x = (pdfWidth - imgPdfWidth) / 2;
      const y = margin + 10;
      
      pdf.addImage(pngDataUrl, 'PNG', x, y, imgPdfWidth, imgPdfHeight);
      pdf.save("flujograma-general-portal-ti.pdf");
  
    } catch (error) {
      console.error("Error exporting to PDF:", error);
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="w-full">
        <div className="flex justify-between items-center mb-8">
            <h1 className="text-3xl font-bold">Flujograma General del Portal</h1>
             <div className="flex items-center gap-2">
              <Button onClick={handleExportToPdf} variant="outline" disabled={isExporting || loading}>
                {isExporting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Download className="mr-2 h-4 w-4" />}
                {isExporting ? 'Exportando...' : 'Exportar a PDF'}
              </Button>
              <Button asChild variant="outline">
                <Link href="/presentacion">
                  <ArrowLeft className="mr-2 h-4 w-4" /> Volver a Presentación
                </Link>
              </Button>
            </div>
        </div>
        <Card>
            <CardHeader>
                <CardTitle className="flex items-center gap-2"><Workflow className="text-primary"/><span>Flujo de Procesos y Módulos</span></CardTitle>
                <CardDescription>Este diagrama describe la interacción entre los diferentes módulos del portal de TI y los roles de usuario.</CardDescription>
            </CardHeader>
            <CardContent className="flex justify-center items-center p-6 bg-gray-50 rounded-b-lg min-h-[600px]">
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
