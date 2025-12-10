
"use client";

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { ArrowLeft, Database, ShieldCheck, UserCheck, BarChart2, CloudCog, Zap, Layers, GitBranch, GanttChart, DollarSign, Puzzle, CheckCircle, Target, Book, BrainCircuit } from 'lucide-react';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";

const sections = [
    {
        icon: Zap,
        title: "Resumen Ejecutivo",
        content: [
            { subTitle: "Situación Inicial", text: "Los procesos se realizan “manual”, en documentos físicos y archivos Excel/Word; sin trazabilidad, con duplicidad de datos y alta carga operativa. Falta de informes a la mano, documentos escaneados por todos lados, entre más opciones que no se pueden medir." },
            { subTitle: "Necesidad", text: "Unificar, digitalizar y automatizar procesos críticos del soporte y operaciones TI (actas, remisiones, viáticos, informes técnicos e inventarios)." },
            { subTitle: "Solución Propuesta", text: "Un Portal de Soporte y Operaciones construido sobre Fireestudio, integrando Google Cloud (infraestructura corporativa) y Jira (gestión de incidencias y proyectos)." },
            { subTitle: "Resultado Esperado", text: "Reducción de tiempos, mejora de la trazabilidad, control centralizado, reportes en tiempo real y capacidad para crecer modularmente según las prioridades del negocio." },
        ]
    },
    {
        icon: Layers,
        title: "Problema y Contexto",
        content: [
            {
                subTitle: "Procesos Manuales",
                text: "Actas, remisiones, informes y controles se manejaban en Excel/Word y carpetas físicas, generando retrabajo por versiones duplicadas y errores manuales frecuentes."
            },
            {
                subTitle: "Falta de Trazabilidad y Visibilidad",
                text: "Cero trazabilidad: difícil auditar, hacer seguimiento o consolidar información. Inventarios y bodegas regionales gestionados con Excel por asistentes administrativas: alto esfuerzo, baja visibilidad."
            },
            {
                subTitle: "Impacto Negativo",
                text: "Tiempos muertos en la creación de documentos, dificultad para controlar remisiones y viáticos, e información fragmentada y no estandarizada."
            }
        ]
    },
    {
        icon: GitBranch,
        title: "Origen y Evolución del Proyecto",
        content: [
            {
                subTitle: "Inicio (MVP)",
                text: "El proyecto se concibió inicialmente para digitalizar únicamente el Acta de Mantenimiento Preventivo."
            },
            {
                subTitle: "Descubrimiento y Expansión",
                text: "Se identificó el alto potencial de la herramienta para resolver múltiples necesidades operativas, definiendo una visión modular para incluir remisiones, viáticos, inventario, informes técnicos y más."
            },
            {
                subTitle: "Enfoque Progresivo",
                text: "La estrategia es crecer poco a poco, priorizando módulos de mayor impacto operativo, con despliegues iterativos y mejoras continuas basadas en la retroalimentación."
            }
        ]
    },
    {
        icon: BrainCircuit,
        title: "Arquitectura y Tecnología",
        content: [
             {
                subTitle: "¿Por qué Fireestudio?",
                text: "Diseñado para ser usable con conocimientos básicos de desarrollo, permite total control y personalización, es escalable y modular, tiene un costo menor que plataformas externas y se alinea con la propiedad interna de los datos y soluciones."
            },
            {
                subTitle: "Aprovechamiento de Google Cloud",
                text: "Se utiliza como estándar corporativo para garantizar seguridad, disponibilidad y escalabilidad. Incluye Firebase Authentication (SSO), Cloud Firestore (base de datos NoSQL), Cloud Storage (almacenamiento) y Cloud Functions (automatizaciones)."
            },
            {
                subTitle: "Arquitectura Técnica de Alto Nivel",
                text: "Front-end con Fireestudio Web (React/Next.js). Back-end con Firebase (Auth, Firestore, Storage, Functions). Integraciones clave con Jira (API REST) y opcionalmente con Google Workspace y BigQuery para análisis avanzados."
            },
        ]
    },
    {
        icon: Puzzle,
        title: "Módulos Funcionales y Flujos Clave",
        content: [
             {
                subTitle: "Módulos Principales",
                text: "Actas de Mantenimiento y Entrega/Retiro, Remisiones, Portal de Viáticos, Informes Técnicos, Inventario Tecnológico, Soporte con Jira y Encuestas de Satisfacción."
            },
            {
                subTitle: "Flujo de Trabajo: Antes vs. Después",
                text: "• Actas: De Word + firma manual + escaneo a formulario digital con firma electrónica y PDF automático.\n• Remisiones: De Excel por región y correos a un sistema centralizado con estados visibles en tiempo real.\n• Inventario: De hojas de cálculo manuales a un registro único con histórico de cambios y control de stock.\n• Viáticos: De planillas manuales a un flujo digital de solicitud, aprobación y liquidación."
            }
        ]
    },
    {
        icon: BarChart2,
        title: "Resultados y Métricas (KPIs)",
        content: [
            { subTitle: "Operativos", text: "Reducción del tiempo de creación de actas, disminución de retrabajo y aumento de la trazabilidad de registros." },
            { subTitle: "Atención/Soporte", text: "Disminución del tiempo de resolución de incidencias y mejora en el cumplimiento de SLAs." },
            { subTitle: "Administrativos", text: "Reducción del tiempo de conciliación de viáticos y aumento de la exactitud del inventario a >98%." },
            { subTitle: "Adopción", text: "Monitoreo de usuarios activos por mes, tasa de uso por módulo y encuestas de satisfacción (NPS)." },
        ]
    },
    {
        icon: GanttChart,
        title: "Plan de Implementación y Roadmap",
        content: [
            { subTitle: "Fase 1 - MVP (4–6 semanas)", text: "Acta de Mantenimiento Preventivo y Actas de Entrega/Retiro con integración básica a Jira." },
            { subTitle: "Fase 2 - Operación (4–6 semanas)", text: "Módulos de Remisiones e Inventario/Bodegas con reportes básicos." },
            { subTitle: "Fase 3 - Administración (4 semanas)", text: "Portal de Viáticos, Informes técnicos y Encuestas de satisfacción." },
            { subTitle: "Roadmap 12 Meses", text: "Q1: MVP y tablero operativo. Q2: Remisiones, inventario y firmas digitales. Q3: Viáticos automatizados y base de conocimiento. Q4: Analítica avanzada con BigQuery y optimización." },
        ]
    },
    {
        icon: ShieldCheck,
        title: "Gobernanza, Seguridad y Riesgos",
        content: [
            { subTitle: "Gobernanza y Seguridad", text: "Control de acceso por rol, reglas de seguridad en Firestore, cifrado de datos, auditoría de cambios y respaldos periódicos." },
            { subTitle: "Riesgos y Mitigaciones", text: "• Adopción del usuario: Mitigado con capacitación y soporte continuo.\n• Calidad de datos: Mitigado con plantillas de importación y validaciones.\n• Dependencia de APIs: Mitigado con colas, reintentos y fallback manual." },
        ]
    },
];

export default function TechAnalysisPage() {
    return (
        <div className="w-full space-y-6">
            <div className="flex justify-between items-center">
                <h1 className="text-3xl font-bold">Análisis de Proyecto: Portal de Soporte y Operaciones TI</h1>
                <Button asChild variant="outline">
                    <Link href="/presentacion">
                        <ArrowLeft className="mr-2 h-4 w-4" /> Volver
                    </Link>
                </Button>
            </div>

            <Card className="bg-blue-50 border-blue-200">
                <CardHeader>
                    <CardTitle className="text-blue-900">Visión del Proyecto</CardTitle>
                    <CardDescription className="text-blue-700">
                        Transformar procesos manuales en flujos digitales, trazables y eficientes, aprovechando la infraestructura corporativa de Google Cloud y la flexibilidad de Fireestudio para un crecimiento modular y controlado.
                    </CardDescription>
                </CardHeader>
            </Card>
            
            <Accordion type="multiple" defaultValue={["item-0"]} className="w-full space-y-4">
                {sections.map((section, index) => (
                    <AccordionItem value={`item-${index}`} key={index} className="border rounded-lg overflow-hidden">
                        <AccordionTrigger className="bg-muted hover:bg-muted/80 px-4 py-3 text-lg font-semibold">
                            <div className="flex items-center gap-3">
                                <section.icon className="h-6 w-6 text-primary" />
                                {section.title}
                            </div>
                        </AccordionTrigger>
                        <AccordionContent className="p-4 pt-0 space-y-4">
                            {section.content.map((subSection, subIndex) => (
                                <Card key={subIndex}>
                                    <CardHeader>
                                        <CardTitle className="text-base">{subSection.subTitle}</CardTitle>
                                    </CardHeader>
                                    <CardContent>
                                        <div className="prose prose-sm max-w-none text-muted-foreground" dangerouslySetInnerHTML={{ __html: subSection.text.replace(/\n/g, '<br/>').replace(/•/g, '<li>') }}/>
                                    </CardContent>
                                </Card>
                            ))}
                        </AccordionContent>
                    </AccordionItem>
                ))}
            </Accordion>
        </div>
    );
}
