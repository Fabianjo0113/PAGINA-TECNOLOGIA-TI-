"use client";

import { useEffect, useState, useRef } from 'react';
import mermaid from 'mermaid';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { ArrowLeft, Download, Loader2, Workflow } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import jsPDF from 'jspdf';
import 'jspdf-autotable';

const flowchartDefinition = `
graph LR
    subgraph "Acceso y Roles"
        A((Inicio)) --> B{Login};
        B --> C[Menú Principal];
        C --> R_Admin([Admin]);
        C --> R_Auxiliar([Auxiliar TI]);
        C --> R_Usuario([Usuario General]);
    end

    subgraph "Módulo: Gestión de Activos y Mantenimiento"
        M1(Inventario General)
        M2(Cronograma Mant.)
        
        R_Admin --> M1;
        R_Auxiliar --> M1;

        R_Admin --> M2;
        R_Auxiliar --> M2;

        M1 --> M1_1{Seleccionar Equipo};
        M1_1 --> M1_2[Crear/Ver Acta de Mantenimiento];
        
        M2 --> M2_1{Programar Tareas};
        M2_1 --> M1_2;

        M1_2 --> M1_3[Llenar Checklist y Firmar];
        M1_3 --> M1_4(Guardar/Generar PDF);
        M1_4 --> M1_5((Fin Mant.));
    end

    subgraph "Módulo: Gestión Documental"
        D1(Gestión de Actas);
        
        R_Admin --> D1;
        R_Auxiliar --> D1;

        D1 --> D1_1[Acta Entrega/Retiro];
        D1 --> D1_2[Informe Técnico];
        D1 --> D1_3[Remisiones];
        
        D1_1 & D1_2 & D1_3 --> M1_4;
    end
    
    subgraph "Módulo: Financiero (Admin)"
        F1(Dashboard Financiero);
        F2(Solicitudes de Viáticos);
        F3(Tabla de Viáticos);

        R_Admin --> F1;
        R_Admin --> F2;
        R_Admin --> F3;

        F2 --> F2_1{Aprobación/Rechazo};
        F2_1 --> F2_2((Fin Viático));
    end

    subgraph "Módulo: e-lab Tienda Interna"
        T1(Tienda)
        T2(Gestión de Productos)
        T3(Historial de Pedidos)

        R_Admin --> T2;
        R_Admin --> T3;
        R_Auxiliar --> T1;
        R_Auxiliar --> T3;
        
        T1 --> T1_1[Solicitar Productos];
        T1_1 --> T3;
        
        T3 --> T3_1{Actualizar Estado Pedido};
        T3_1 -- "Despachado" --> D1_3;
    end

    subgraph "Módulo: Capacitación y Soporte"
        S1(Curso de Inducción);
        S2(Base de Conocimiento IA);
        S3(Tutoriales);
        
        R_Usuario --> S1;
        R_Usuario --> S2;
        R_Usuario --> S3;
    end
    
    subgraph "Módulo: Administración (Admin)"
        AD1(Gestión de Usuarios);
        AD2(Dashboard de Reportes);
        AD3(Configuración General);
        
        R_Admin --> AD1;
        R_Admin --> AD2;
        R_Admin --> AD3;
    end

    style R_Admin fill:#f9f,stroke:#333,stroke-width:2px
    style R_Auxiliar fill:#bbf,stroke:#333,stroke-width:2px
    style R_Usuario fill:#dfd,stroke:#333,stroke-width:2px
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
  const [loading, setLoading] = useState(true);
  const [isExporting, setIsExporting] = useState(false);
  const diagramRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let isMounted = true;
    async function renderDiagram() {
      if (diagramRef.current && isMounted) {
        try {
          if (diagramRef.current.getAttribute('data-mermaid-rendered')) {
            setLoading(false);
            return;
          }
          const { svg } = await mermaid.render('general-flowchart-svg', flowchartDefinition);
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
        if(diagramRef.current) {
            diagramRef.current.innerHTML = '';
            diagramRef.current.removeAttribute('data-mermaid-rendered');
        }
    };
  }, []);

  const handleExportToPdf = async () => {
    if (!diagramRef.current?.innerHTML) return;
    setIsExporting(true);
  
    try {
      const svgElement = diagramRef.current.querySelector('svg');
      if (!svgElement) throw new Error("SVG element not found for PDF export.");

      const svgData = new XMLSerializer().serializeToString(svgElement);
      const pdf = new jsPDF({ orientation: 'l', unit: 'mm', format: 'legal' });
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
              {loading && (
                 <Skeleton className="h-[600px] w-full" />
              )}
              <div ref={diagramRef} className={loading ? 'hidden' : 'w-full mermaid-container'} />
            </CardContent>
        </Card>
    </div>
  );
}