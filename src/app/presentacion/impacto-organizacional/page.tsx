
"use client";

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { ArrowLeft, TrendingUp, Search, Handshake, DollarSign, BrainCircuit, Users } from 'lucide-react';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";

const impactSections = [
    {
        icon: TrendingUp,
        title: "Maximización de la Eficiencia Administrativa",
        content: "Al digitalizar flujos críticos como viáticos, actas y remisiones, reducimos drásticamente la carga operativa y los tiempos de respuesta, permitiendo que las áreas de negocio se enfoquen en actividades de valor en lugar de trámites burocráticos."
    },
    {
        icon: DollarSign,
        title: "Blindaje Financiero y Patrimonial",
        content: "A través de una trazabilidad absoluta del ciclo de vida de los activos y una gestión inteligente de inventarios ('e-lab'), mitigamos pérdidas, optimizamos el stock de repuestos y garantizamos la extensión de la vida útil de la infraestructura tecnológica."
    },
    {
        icon: Search,
        title: "Gobernanza y Transparencia",
        content: "Establecemos una \"Fuente Única de Verdad\" que elimina la dispersión de información, asegurando la integridad de los datos y facilitando auditorías precisas mediante controles de acceso y flujos de aprobación estandarizados."
    },
    {
        icon: Users,
        title: "Cultura de Autogestión y Escalabilidad",
        content: "Fomentamos una cultura organizacional moderna mediante herramientas de autoservicio y una arquitectura modular escalable preparada para acompañar el crecimiento futuro de Mutualser."
    }
];

const painPointsSolution = [
    {
        title: "Desburocratización Operativa",
        description: "Eliminación de cuellos de botella mediante la automatización de procesos transversales (gestión de viáticos, remisiones y actas), reduciendo el error humano y acelerando los flujos de trabajo interdepartamentales."
    },
    {
        title: "Inteligencia de Negocios (BI)",
        description: "Transformación del área de tecnología de un centro de costos a un socio estratégico, proporcionando a la dirección dashboards en tiempo real para la toma de decisiones basada en datos financieros y operativos precisos."
    },
    {
        title: "Optimización de OPEX (Gastos Operativos)",
        description: "Reducción tangible de costos mediante el mantenimiento preventivo de activos, el control de fugas de inventario en bodega y la reutilización eficiente de componentes a través del módulo 'e-lab'."
    },
    {
        title: "Trazabilidad 360°",
        description: "Visibilidad total y en tiempo real sobre la ubicación, estado y responsable de cada activo de la compañía, garantizando el cumplimiento normativo y el control patrimonial."
    }
];

const elevatorPitch = "El proyecto implementa una plataforma de gestión integral que digitaliza, automatiza y centraliza la operación logística y administrativa de la organización. Su impacto radica en la eliminación de ineficiencias operativas (reducción de tiempos en trámites y viáticos), el aseguramiento del patrimonio tecnológico (control total de inventario y mantenimientos) y la evolución hacia una cultura basada en datos, donde la toma de decisiones estratégicas se respalda en indicadores de rendimiento en tiempo real y una fuente única de información confiable.";

export default function ImpactoOrganizacionalPage() {
    return (
        <div className="w-full space-y-6">
            <PageHeader 
                title="Impacto Organizacional: Transformación Digital y Excelencia Operativa"
                description="Este proyecto trasciende la gestión tradicional de TI para implantar un ecosistema digital transversal que impacta directamente en la eficiencia, gobernanza y rentabilidad de la organización."
            />

            <Accordion type="multiple" defaultValue={["item-0", "item-1", "item-2"]} className="w-full space-y-4">
                
                <AccordionItem value="item-0" className="border rounded-lg overflow-hidden bg-card">
                    <AccordionTrigger className="hover:bg-muted/50 px-4 py-3 text-lg font-semibold">
                       Resumen Ejecutivo y Estratégico
                    </AccordionTrigger>
                    <AccordionContent className="p-4 pt-0 space-y-4">
                         <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {impactSections.map((section, index) => (
                                <Card key={index}>
                                    <CardHeader>
                                        <CardTitle className="flex items-center gap-2 text-base">
                                            <section.icon className="h-5 w-5 text-primary" />
                                            {section.title}
                                        </CardTitle>
                                    </CardHeader>
                                    <CardContent>
                                        <p className="text-sm text-muted-foreground">{section.content}</p>
                                    </CardContent>
                                </Card>
                            ))}
                        </div>
                    </AccordionContent>
                </AccordionItem>
                
                <AccordionItem value="item-1" className="border rounded-lg overflow-hidden bg-card">
                    <AccordionTrigger className="hover:bg-muted/50 px-4 py-3 text-lg font-semibold">
                       Solución a Puntos de Dolor Clave
                    </AccordionTrigger>
                    <AccordionContent className="p-4 pt-0">
                         <ul className="list-disc space-y-3 pl-6 text-muted-foreground mt-4">
                            {painPointsSolution.map((point, pointIndex) => (
                                <li key={pointIndex}>
                                    <strong className="text-foreground">{point.title}:</strong> {point.description}
                                </li>
                            ))}
                        </ul>
                    </AccordionContent>
                </AccordionItem>

                <AccordionItem value="item-2" className="border rounded-lg overflow-hidden bg-card">
                    <AccordionTrigger className="hover:bg-muted/50 px-4 py-3 text-lg font-semibold">
                       Elevator Pitch
                    </AccordionTrigger>
                    <AccordionContent className="p-4 pt-2">
                        <blockquote className="border-l-4 border-primary pl-4 italic text-muted-foreground">
                            {elevatorPitch}
                        </blockquote>
                    </AccordionContent>
                </AccordionItem>

            </Accordion>
        </div>
    );
}
