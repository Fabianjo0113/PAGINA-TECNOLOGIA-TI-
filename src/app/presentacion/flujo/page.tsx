
"use client";

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { PageHeader } from "@/components/page-header";
import { useEffect, useRef, useState } from "react";
import mermaid from "mermaid";
import { Skeleton } from "@/components/ui/skeleton";
import { Workflow } from "lucide-react";

// Diagrama mejorado con iconos y estilos
const workflowDiagram = `
graph TD
    subgraph "1. Planificación y Desplazamiento"
        style A fill:#E0F2FE,stroke:#0284C7
        A[💡 Inicio: Ticket de Soporte o Tarea Programada] --> B{¿Requiere desplazamiento?};
        B -- Sí --> C[✈️ Crear Solicitud de Viático];
        C --> D{Aprobación de Viático};
        D -- Aprobado --> E[📍 Técnico se desplaza a Sede];
        B -- No --> E;
    end

    subgraph "2. Ejecución en Sitio"
        style F fill:#FEF3C7,stroke:#D97706
        style G fill:#FEF3C7,stroke:#D97706
        style H fill:#FEF3C7,stroke:#D97706
        E --> F[🔍 Buscar Equipo en Inventario];
        F --> G[🔧 Diligenciar Acta de Mantenimiento];
        G --> H{¿Necesita repuesto/traslado?};
    end

    subgraph "3. Logística y Suministros"
        style I fill:#D1FAE5,stroke:#059669
        style J fill:#D1FAE5,stroke:#059669
        style K fill:#D1FAE5,stroke:#059669
        style L fill:#D1FAE5,stroke:#059669
        style M fill:#D1FAE5,stroke:#059669
        
        H -- Repuesto --> I[📦 Pedido en Tienda e-lab];
        I --> J[✅ Admin aprueba y despacha];
        
        H -- Traslado --> L[🚚 Crear Guía de Remisión];
        L --> M[🚛 Equipo viaja a Bodega/Taller];
    end

    subgraph "4. Finalización y Cierre"
        style O fill:#E5E7EB,stroke:#4B5563
        style P fill:#E5E7EB,stroke:#4B5563
        style Q fill:#E5E7EB,stroke:#4B5563
        
        H -- No --> O[✍️ Usuario firma Acta de Conformidad];
        J --> O;
        M --> O;
        
        O --> P[💾 Técnico finaliza Acta Digitalmente];
        P -- Actualiza --> F;
        P -- Cierra Ticket --> Q[🎯 Incidencia Resuelta en Jira];
    end

    classDef default fill:#fff,stroke:#333,stroke-width:2px,font-size:12px;
`;

interface MermaidDiagramProps {
  id: string;
  chart: string;
}

const MermaidDiagram = ({ id, chart }: MermaidDiagramProps) => {
  const [svg, setSvg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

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
        // Ensure the chart definition is a string
        const chartString = typeof chart === 'string' ? chart : '';
        if(!chartString) {
            setError("La definición del diagrama está vacía.");
            return;
        }
        const { svg } = await mermaid.render(id, chartString);
        setSvg(svg);
        setError(null);
      } catch (e: any) {
        console.error(`Error rendering mermaid diagram ${id}:`, e);
        setError("No se pudo cargar el diagrama. Revisa la sintaxis.");
        setSvg(null);
      }
    };
    
    // Defer rendering slightly to ensure the DOM is fully ready
    const timer = setTimeout(renderDiagram, 100);
    return () => clearTimeout(timer);
  }, [id, chart]);

  if (error) {
    return <p className="text-destructive text-center p-4">{error}</p>;
  }

  if (!svg) {
    return <Skeleton className="h-[400px] w-full" />;
  }

  return <div dangerouslySetInnerHTML={{ __html: svg }} className="w-full mermaid-container flex justify-center" />;
};


export default function FlujoGeneralPage() {
    return (
        <div className="w-full space-y-6">
            <PageHeader 
                title="Flujograma General del Portal"
                description="Diagrama del ciclo de vida de una operación de soporte, desde la planificación hasta la resolución, mostrando la interacción entre los módulos principales."
            />

            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <Workflow className="text-primary"/>
                        <span>Ciclo de Vida de una Operación de Soporte</span>
                    </CardTitle>
                </CardHeader>
                <CardContent className="flex justify-center items-center p-2 sm:p-6 bg-muted/30 rounded-b-lg">
                    <MermaidDiagram id="general-workflow-v2" chart={workflowDiagram} />
                </CardContent>
            </Card>
        </div>
    );
}
