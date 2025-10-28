
"use client";

import { useEffect, useState, useRef } from 'react';
import mermaid from 'mermaid';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { ArrowLeft, Send, ShieldCheck, Calculator, Plane, FileCheck, Banknote, Landmark, type LucideIcon, PlayCircle } from 'lucide-react';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Skeleton } from '@/components/ui/skeleton';


const flowchartDefinition = `
graph TD
    A[1. Solicitud de Viaje] --> B{2. Aprobación del Viaje};
    B -- Aprobado --> C[3. Asignación de Viáticos];
    B -- Rechazado --> A_End((Fin del Proceso));
    C --> D[4. Ejecución del Viaje];
    D --> E[5. Rendición de Cuentas];
    E --> F{6. Revisión y Aprobación};
    F -- Aprobado --> G[7. Proceso de Pago];
    F -- Con Novedades --> E;
    G --> H((Fin del Proceso));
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
  }
});

interface ProcessStep {
    icon: LucideIcon;
    title: string;
    description: string;
    details: string[];
}

const processSteps: ProcessStep[] = [
    {
        icon: Send,
        title: "1. Solicitud de Viaje",
        description: "El colaborador inicia el proceso creando una solicitud formal de viáticos.",
        details: [
            "Se ingresa al 'Módulo Financiero' del portal de TI.",
            "Se completa el formulario con datos como fechas, destino y motivo del viaje.",
            "El sistema calcula un presupuesto preliminar basado en tablas predefinidas.",
            "La solicitud se envía y queda en estado 'Pendiente'."
        ]
    },
    {
        icon: ShieldCheck,
        title: "2. Aprobación del Viaje",
        description: "El líder de proceso o superior inmediato revisa y autoriza la solicitud.",
        details: [
            "El aprobador recibe una notificación sobre la nueva solicitud.",
            "Revisa los detalles, la justificación y el presupuesto estimado.",
            "Si todo es correcto, aprueba la solicitud con su firma digital.",
            "Si hay inconsistencias, la solicitud se rechaza con observaciones para su corrección."
        ]
    },
    {
        icon: Calculator,
        title: "3. Asignación de Viáticos",
        description: "El área financiera liquida y asigna los fondos correspondientes.",
        details: [
            "La solicitud aprobada llega al área financiera.",
            "Se verifica el cálculo de transporte, alimentación y hospedaje.",
            "Se genera la orden para el desembolso del dinero al colaborador.",
            "El estado de la solicitud cambia a 'Aprobado'."
        ]
    },
    {
        icon: Plane,
        title: "4. Ejecución del Viaje",
        description: "El colaborador realiza el viaje según lo planificado.",
        details: [
            "El colaborador recibe los fondos para cubrir sus gastos.",
            "Realiza las actividades programadas en el destino.",
            "Es fundamental que guarde todos los soportes y facturas de los gastos incurridos."
        ]
    },
    {
        icon: FileCheck,
        title: "5. Rendición de Cuentas",
        description: "Al regresar, el colaborador debe legalizar los gastos del viaje.",
        details: [
            "Se recopilan todas las facturas y soportes (transporte, peajes, alimentación, etc.).",
            "Se adjuntan estos soportes a la solicitud original en el portal.",
            "Se completa un informe final de gastos, comparando lo asignado vs. lo gastado."
        ]
    },
    {
        icon: Landmark,
        title: "6. Revisión y Aprobación de Gastos",
        description: "El área financiera o de auditoría revisa la legalización.",
        details: [
            "Se validan los soportes adjuntados con los gastos reportados.",
            "Se verifica que los gastos cumplan con las políticas de la empresa.",
            "Si hay diferencias, se solicita al colaborador realizar los ajustes necesarios.",
            "Una vez todo está en orden, se aprueba la rendición."
        ]
    },
    {
        icon: Banknote,
        title: "7. Proceso de Pago o Reembolso",
        description: "Se realiza el cierre financiero del viaje.",
        details: [
            "Si el colaborador gastó menos, se gestiona la devolución del dinero sobrante.",
            "Si gastó más (con justificación y aprobación), se procesa el reembolso correspondiente.",
            "La solicitud se marca como 'Pagado' o 'Cerrado' en el sistema, finalizando el ciclo."
        ]
    }
];

export default function ViaticosPresentationPage() {
    const [loadingDiagram, setLoadingDiagram] = useState(true);
    const diagramRef = useRef<HTMLDivElement>(null);
    const videoUrl = "https://api.media.atlassian.com/file/0013264a-d024-4bd4-966b-0d6c9fde3fb8/artifact/video_1280.mp4/binary/cdn?client=0ba56815-f35b-44a6-96ba-f5c44011e314&collection=contentId-3392241665&max-age=2592000&token=eyJhbGciOiJIUzI1NiJ9.eyJpc3MiOiIwYmE1NjgxNS1mMzViLTQ0YTYtOTZiYS1mNWM0NDAxMWUzMTQiLCJhY2Nlc3MiOnsidXJuOmZpbGVzdG9yZTpjb2xsZWN0aW9uOmNvbnRlbnRJZC0zMzkyMjQxNjY1IjpbInJlYWQiXX0sImV4cCI6MTc1Mjc2MjAyNywibmJmIjoxNzUyNzU5MTQ3LCJhYUlkIjoiNWJmNDE5MzY2N2U0ZDExNzUxNjZjZDNlIn0.Aqgda3Ulpy3tlxA5ZGT5M_27eihHhfbV-oRLpHnJKAo";

    useEffect(() => {
        let isMounted = true;
        const diagramId = 'viaticos-flowchart-svg';
        
        async function renderDiagram() {
          if (diagramRef.current && isMounted) {
            diagramRef.current.innerHTML = '';
            setLoadingDiagram(true);
            try {
              const { svg } = await mermaid.render(diagramId, flowchartDefinition);
              if(isMounted && diagramRef.current) {
                diagramRef.current.innerHTML = svg;
              }
            } catch (error) {
              console.error("Error rendering mermaid diagram:", error);
               if(isMounted && diagramRef.current) {
                diagramRef.current.innerHTML = '<p class="text-destructive">Error al cargar el diagrama.</p>';
              }
            } finally {
              if (isMounted) {
                setLoadingDiagram(false);
              }
            }
          }
        }
        
        const timer = setTimeout(renderDiagram, 100);

        return () => {
            isMounted = false;
            clearTimeout(timer);
        };
    }, []);

    return (
        <div className="w-full space-y-8">
            <div className="flex justify-between items-center">
                <h1 className="text-xl font-bold">Presentación: Flujo del Proceso de Viáticos</h1>
                <Button asChild variant="outline">
                    <Link href="/presentacion">
                        <ArrowLeft className="mr-2 h-4 w-4" /> Volver
                    </Link>
                </Button>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>Diagrama de Flujo General</CardTitle>
                    <CardDescription>
                        Una vista simplificada del ciclo de vida de una solicitud de viáticos.
                    </CardDescription>
                </CardHeader>
                <CardContent className="flex justify-center items-center p-6 bg-gray-50 rounded-b-lg">
                    {loadingDiagram ? <Skeleton className="h-[400px] w-full max-w-2xl" /> : 
                        <div ref={diagramRef} className="w-full max-w-2xl mermaid-container" />
                    }
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle>Etapas Detalladas del Proceso</CardTitle>
                    <CardDescription>
                        Explora cada paso del flujo de trabajo, desde la solicitud hasta el pago final.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <Accordion type="single" collapsible className="w-full" defaultValue="item-0">
                        {processSteps.map((step, index) => (
                            <AccordionItem value={`item-${index}`} key={step.title}>
                                <AccordionTrigger className="text-lg font-semibold hover:no-underline">
                                    <div className="flex items-center gap-3">
                                        <div className="bg-primary/10 p-2 rounded-full">
                                            <step.icon className="h-6 w-6 text-primary" />
                                        </div>
                                        <span>{step.title}</span>
                                    </div>
                                </AccordionTrigger>
                                <AccordionContent className="pt-2 pl-12">
                                    <p className="text-base text-muted-foreground mb-4">{step.description}</p>
                                    <ul className="space-y-2">
                                        {step.details.map((detail, i) => (
                                            <li key={i} className="flex items-start gap-2 text-sm">
                                                <ShieldCheck className="h-4 w-4 mt-0.5 text-green-500 flex-shrink-0" />
                                                <span>{detail}</span>
                                            </li>
                                        ))}
                                    </ul>
                                </AccordionContent>
                            </AccordionItem>
                        ))}
                         <AccordionItem value="item-video">
                            <AccordionTrigger className="text-lg font-semibold hover:no-underline">
                                <div className="flex items-center gap-3">
                                    <div className="bg-primary/10 p-2 rounded-full">
                                        <PlayCircle className="h-6 w-6 text-primary" />
                                    </div>
                                    <span>Video Tutorial</span>
                                </div>
                            </AccordionTrigger>
                            <AccordionContent className="pt-4 pl-12">
                               <p className="text-base text-muted-foreground mb-4">
                                   Observa el proceso completo en este video tutorial para una mejor comprensión.
                               </p>
                               <div className="bg-gray-100 dark:bg-gray-800 p-2 rounded-lg">
                                  <video
                                    className="w-full rounded-md"
                                    controls
                                    src={videoUrl}
                                  >
                                    Tu navegador no soporta la etiqueta de video.
                                  </video>
                                </div>
                            </AccordionContent>
                        </AccordionItem>
                    </Accordion>
                </CardContent>
            </Card>
        </div>
    );
}
