
"use client";

import { useEffect, useState } from 'react';
import mermaid from 'mermaid';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';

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
    primaryColor: '#F8F9FA', // Corresponds to --secondary
    primaryTextColor: '#1C2B3A', // Corresponds to --secondary-foreground
    primaryBorderColor: '#DEE2E6', // Corresponds to --border
    lineColor: '#3B82F6', // Corresponds to --primary (approximated)
    textColor: '#030712', // Corresponds to --foreground
    fontSize: '14px',
    clusterBkg: '#FFFFFF', // Corresponds to --card
    clusterBorder: '#DEE2E6', // Corresponds to --border
  }
});

export default function ActaFlowchartPage() {
  const [svg, setSvg] = useState('');
  const [loading, setLoading] = useState(true);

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
    // Delay rendering slightly to ensure styles are loaded
    const timer = setTimeout(renderDiagram, 100);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="w-full">
        <div className="flex justify-between items-center mb-8">
            <h1 className="text-3xl font-bold">Diagrama de Flujo del Proceso</h1>
             <Button asChild variant="outline">
              <Link href="/actas">
                <ArrowLeft className="mr-2 h-4 w-4" /> Volver al Listado
              </Link>
            </Button>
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
