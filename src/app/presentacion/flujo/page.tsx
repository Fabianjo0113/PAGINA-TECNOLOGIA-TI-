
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

export default function FlujoGeneralPage() {
    const [loadingDiagram, setLoadingDiagram] = useState(true);
    const diagramRef = useRef<HTMLDivElement>(null);
    
    useEffect(() => {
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
              fontSize: '12px',
              clusterBkg: '#FFFFFF', 
              clusterBorder: '#DEE2E6', 
            }
        });

        let isMounted = true;
        
        const renderDiagram = async () => {
            if (diagramRef.current && isMounted) {
                try {
                    const { svg } = await mermaid.render('workflow-diagram-general-svg', workflowDiagram);
                    if (isMounted) {
                        diagramRef.current.innerHTML = svg;
                    }
                } catch (error) {
                    console.error("Error rendering mermaid diagram:", error);
                    if (isMounted && diagramRef.current) {
                        diagramRef.current.innerHTML = '<p class="text-destructive">Error al cargar el diagrama.</p>';
                    }
                } finally {
                    if (isMounted) {
                        setLoadingDiagram(false);
                    }
                }
            }
        };
        
        // Use a timeout to ensure the DOM is ready for mermaid
        const timer = setTimeout(renderDiagram, 100);

        return () => {
            isMounted = false;
            clearTimeout(timer);
        };
    }, []);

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
                    {loadingDiagram ? (
                        <Skeleton className="h-[400px] w-full" />
                    ) : (
                        <div ref={diagramRef} className="w-full mermaid-container" />
                    )}
                </CardContent>
            </Card>
        </div>
    );
}
