
"use client";

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { PageHeader } from "@/components/page-header";
import { useEffect, useRef, useState } from "react";
import mermaid from "mermaid";
import { Skeleton } from "@/components/ui/skeleton";
import { Workflow } from "lucide-react";

const workflowDiagram = `
graph TD
    subgraph " "
        direction LR
        A[<b>Técnico</b><br>Inicia sesión] --> B{¿Necesita Repuesto?};
        B -- Sí --> C[Accede a <b>e-lab Tienda</b>];
        C --> D[Solicita componente<br>y crea Pedido];
        D --> E{Admin Aprueba};
        E -- Sí --> F[Admin despacha<br>y crea <b>Remisión</b>];
        
        B -- No --> G[Busca equipo por serial/cédula<br>en <b>Inventario</b>];
        G --> H[Crea y diligencia<br><b>Acta de Mantenimiento</b>];
        H --> I[Usuario firma el Acta];
        I --> J[Técnico finaliza el Acta];
        J -- Actualiza --> G;
        F --> G;
    end
`;

interface MermaidDiagramProps {
  id: string;
  chart: string;
}

const MermaidDiagram = ({ id, chart }: MermaidDiagramProps) => {
  const [svg, setSvg] = useState<string | null>(null);

  useEffect(() => {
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
      },
    });

    const renderDiagram = async () => {
      try {
        const { svg } = await mermaid.render(id, chart);
        setSvg(svg);
      } catch (error) {
        console.error(`Error rendering mermaid diagram ${id}:`, error);
        setSvg('<p class="text-destructive text-center">Error al cargar el diagrama.</p>');
      }
    };
    
    // Defer rendering to ensure DOM is ready and initialized
    const timer = setTimeout(renderDiagram, 100);
    return () => clearTimeout(timer);
  }, [id, chart]);

  if (!svg) {
    return <Skeleton className="h-[400px] w-full" />;
  }

  return <div dangerouslySetInnerHTML={{ __html: svg }} className="w-full mermaid-container" />;
};


export default function FlujoGeneralPage() {
    return (
        <div className="w-full space-y-6">
            <PageHeader 
                title="Flujograma General del Portal"
                description="Diagrama de la interacción entre los módulos principales y los roles de usuario."
            />

            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2"><Workflow className="text-primary"/><span>Ciclo de Vida de una Operación de Soporte</span></CardTitle>
                </CardHeader>
                <CardContent className="flex justify-center items-center p-6 bg-muted/50 rounded-b-lg">
                    <MermaidDiagram id="general-workflow" chart={workflowDiagram} />
                </CardContent>
            </Card>
        </div>
    );
}
