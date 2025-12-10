
"use client";

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { ArrowLeft, GitBranch, Layers, BrainCircuit, Puzzle, BarChart2, GanttChart, ShieldCheck, Home, Wrench, DollarSign, Archive, BookOpen, Settings } from 'lucide-react';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { PageHeader } from "@/components/page-header";
import { useEffect, useRef, useState } from "react";
import mermaid from "mermaid";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";

const architectureDiagram = `
graph LR
    subgraph "Usuario Final"
        A(Técnico / Gestor / Financiero)
    end
    subgraph "Plataforma Central"
        B[Portal de Soporte y Operaciones<br><span class='text-xs font-normal text-gray-500'>Fireestudio (Next.js/React)</span>]
    end
    subgraph "Backend y Servicios (Google Cloud)"
        C[Firebase Authentication<br><span class='text-xs font-normal text-gray-500'>SSO Corporativo</span>]
        D[Cloud Firestore<br><span class='text-xs font-normal text-gray-500'>Base de Datos NoSQL</span>]
        E[Cloud Storage<br><span class='text-xs font-normal text-gray-500'>Archivos, Firmas, PDFs</span>]
        F[Cloud Functions<br><span class='text-xs font-normal text-gray-500'>Automatizaciones</span>]
    end
    subgraph "Integraciones Externas"
        G[Jira Service Management<br><span class='text-xs font-normal text-gray-500'>Gestión de Tickets</span>]
    end
    A -- Accede a --> B
    B -- Autentica con --> C
    B -- Lee/Escribe datos en --> D
    B -- Almacena archivos en --> E
    D -- Dispara (triggers) --> F
    F -- Sincroniza con --> G
`;

const sections = [
    {
        icon: GitBranch,
        title: "Visión Estratégica del Proyecto",
        content: [
            { subTitle: "Resumen Ejecutivo", text: "<b>Situación inicial:</b> Los procesos se realizan “manual”, en documentos físicos y archivos Excel/Word; sin trazabilidad, con duplicidad de datos y alta carga operativa. Falta de informes a la mano, documentos escaneados por todos lados, entre más opciones que no se pueden medir.<br><b>Necesidad:</b> Unificar, digitalizar y automatizar procesos críticos del soporte y operaciones TI (actas, remisiones, viáticos, informes técnicos e inventarios).<br><b>Solución:</b> Portal de Soporte y Operaciones construido sobre Fireestudio, integrando Google Cloud (infraestructura corporativa) y Jira (gestión de incidencias y proyectos).<br><b>Resultado esperado:</b> Reducción de tiempos, mejora de la trazabilidad, control centralizado, reportes en tiempo real y capacidad para crecer modularmente según las prioridades del negocio." },
            { subTitle: "Arquitectura y Tecnología", text: "<b>¿Por qué Fireestudio?</b> Diseñado para ser usable con conocimientos básicos de desarrollo, permite total control y personalización, es escalable y modular, tiene un costo menor que plataformas externas y se alinea con la propiedad interna de los datos y soluciones.<br><b>Aprovechamiento de Google Cloud:</b> Se utiliza como estándar corporativo para garantizar seguridad, disponibilidad y escalabilidad. Incluye Firebase Authentication (SSO), Cloud Firestore (base de datos NoSQL), Cloud Storage (almacenamiento) y Cloud Functions (automatizaciones).<br><b>Integraciones Clave:</b> Con Jira para creación/actualización de tickets desde el portal; enlace bidireccional (portal ↔ Jira)." },
        ]
    },
    {
        icon: Home,
        title: "Dashboard Principal",
        content: [
            { subTitle: "Propósito Estratégico", text: "Ofrecer una vista panorámica y en tiempo real de la actividad del portal, permitiendo a los gestores y administradores tomar decisiones informadas basadas en datos." },
            { subTitle: "Funcionalidades Clave", text: "• <b>Tarjetas de Estadísticas (KPIs):</b> Muestran contadores clave como mantenimientos pendientes, préstamos activos, viáticos por aprobar y pedidos de e-lab.<br>• <b>Gráfico de Actividad:</b> Visualiza la cantidad de actas y otros eventos generados en los últimos 30 días.<br>• <b>Resúmenes Rápidos:</b> Listas de 'Próximas Devoluciones' y 'Mantenimientos Recientes' para una acción inmediata.<br>• <b>Navegación por Pestañas:</b> Permite desglosar la información por módulo (General, Mantenimiento, Viáticos, etc.) para un análisis más profundo." },
            { subTitle: "Valor Aportado", text: "Proporciona una visión 360° del estado operativo del área de TI, facilitando la identificación de cuellos de botella, la supervisión del rendimiento y la planificación de recursos." },
        ]
    },
    {
        icon: Wrench,
        title: "Módulo de Operaciones",
        content: [
            { subTitle: "Actas y Reportes", text: "<b>Propósito:</b> Digitalizar y estandarizar el registro de todas las intervenciones técnicas.<br><b>Funcionalidades:</b> Creación de actas de mantenimiento, actas de entrega/retiro e informes técnicos, con formularios guiados, checklists y captura de firmas digitales. Incluye un historial completo y un potente motor de búsqueda.<br><b>Valor:</b> Elimina el papeleo, asegura la consistencia de la información y crea un registro auditable de cada intervención." },
            { subTitle: "Remisiones y Movimientos", text: "<b>Propósito:</b> Controlar el traslado de activos entre sedes o bodegas.<br><b>Funcionalidades:</b> Generación de guías de remisión digitales, seguimiento de estados (Pendiente, Recibido) y un historial de todos los traslados.<br><b>Valor:</b> Mejora la trazabilidad de los equipos, reduce las pérdidas y optimiza la logística interna." },
            { subTitle: "Préstamo de Equipos", text: "<b>Propósito:</b> Gestionar de forma centralizada el préstamo temporal de equipos.<br><b>Funcionalidades:</b> Formulario de solicitud, calendario de disponibilidad para evitar conflictos, historial de préstamos y un panel para gestionar entregas y devoluciones.<br><b>Valor:</b> Formaliza el proceso de préstamo, asegura la devolución oportuna de los activos y proporciona visibilidad sobre la disponibilidad de equipos." },
        ]
    },
    {
        icon: DollarSign,
        title: "Módulo Financiero",
        content: [
            { subTitle: "Viáticos", text: "<b>Propósito:</b> Automatizar el ciclo completo de solicitud y aprobación de gastos de viaje.<br><b>Funcionalidades:</b> Formulario de solicitud inteligente que calcula tarifas según el destino y las políticas, flujo de aprobación digital, historial de solicitudes y una tabla de tarifas editable por los administradores.<br><b>Valor:</b> Agiliza un proceso administrativo complejo, reduce errores manuales, acelera las aprobaciones y proporciona un registro claro para la contabilidad." },
            { subTitle: "Reembolsos", text: "<b>Propósito:</b> Facilitar la solicitud de reembolso de gastos menores.<br><b>Funcionalidades:</b> Un formato digital para listar gastos, adjuntar soportes (futuro) y calcular totales automáticamente.<br><b>Valor:</b> Estandariza y simplifica un proceso que a menudo es informal y difícil de rastrear." },
        ]
    },
    {
        icon: Archive,
        title: "Módulo Comercial y Stock",
        content: [
             { subTitle: "Inventario TI", text: "<b>Propósito:</b> Servir como la única fuente de verdad para todos los activos tecnológicos de la organización.<br><b>Funcionalidades:</b> Vista de inventario general con filtros y búsqueda, cronograma de mantenimiento preventivo y capacidad para agregar o editar equipos.<br><b>Valor:</b> Proporciona una visibilidad completa del parque tecnológico, facilita la planificación de mantenimientos y la gestión del ciclo de vida de los activos." },
            { subTitle: "Tienda e-lab", text: "<b>Propósito:</b> Gestionar la solicitud y despacho de repuestos y periféricos.<br><b>Funcionalidades:</b> Catálogo de productos, carrito de compras, historial de pedidos, y un panel de administración para gestionar productos y ver reportes de ventas.<br><b>Valor:</b> Optimiza el uso de repuestos, agiliza las reparaciones y proporciona control sobre el stock de componentes." },
            { subTitle: "Gestión de Inventario (Bodega)", text: "<b>Propósito:</b> Controlar el flujo de entrada y salida de repuestos en las bodegas.<br><b>Funcionalidades:</b> Módulos para registrar compras (entradas), salidas para técnicos, transferencias entre bodegas, devoluciones a proveedores y registro de partes recuperadas de laboratorio.<br><b>Valor:</b> Ofrece un control de inventario granular, mejora la precisión del stock y permite una gestión de almacén más eficiente." },
        ]
    },
    {
        icon: BookOpen,
        title: "Academia Digital",
        content: [
            { subTitle: "Propósito Estratégico", text: "Centralizar el conocimiento y estandarizar la capacitación del equipo de TI." },
            { subTitle: "Funcionalidades Clave", text: "• <b>Curso de Inducción:</b> Un programa de e-learning estructurado con seguimiento de progreso para nuevos miembros.<br>• <b>Tutoriales y Guías:</b> Guías paso a paso con imágenes para procesos comunes.<br>• <b>Asistente IA:</b> Un chatbot que responde preguntas basado en la documentación oficial, ofreciendo soporte instantáneo.<br>• <b>Presentaciones:</b> Repositorio central de presentaciones de proyectos y manuales de usuario." },
            { subTitle: "Valor Aportado", text: "Acelera la incorporación de nuevos talentos, reduce la carga de soporte para preguntas recurrentes y fomenta una cultura de auto-servicio y aprendizaje continuo." },
        ]
    },
    {
        icon: Settings,
        title: "Panel Administrativo",
        content: [
             { subTitle: "Propósito Estratégico", text: "Proporcionar a los administradores las herramientas para configurar, gestionar y supervisar todo el portal." },
             { subTitle: "Funcionalidades Clave", text: "• <b>Talento y Roles:</b> Gestión de usuarios del portal, administración de la planta de personal y una matriz de permisos para definir qué puede hacer cada rol.<br>• <b>Control y Cumplimiento:</b> Módulo para administrar las preguntas de las encuestas de satisfacción y ver sus resultados.<br>• <b>Herramientas Corporativas:</b> Utilidades como la agenda de telepresencia, el directorio telefónico y el generador de nomenclaturas." },
             { subTitle: "Valor Aportado", text: "Otorga control total sobre la seguridad, el acceso y la configuración del portal, permitiendo que la plataforma evolucione junto con las necesidades de la organización." },
        ]
    }
];

export default function VisionDelProyectoPage() {
    const [loadingDiagram, setLoadingDiagram] = useState(true);
    const archDiagramRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        mermaid.initialize({ startOnLoad: false, theme: 'base', themeVariables: { primaryColor: '#f0f2f5', primaryTextColor: '#1f2937', lineColor: '#3b82f6', textColor: '#1f2937' } });
        const renderDiagram = async () => {
            if (archDiagramRef.current) {
                try {
                    const { svg } = await mermaid.render('arch-diag-vision', architectureDiagram);
                    if (archDiagramRef.current) archDiagramRef.current.innerHTML = svg;
                } catch (error) {
                    console.error("Error rendering mermaid diagram:", error);
                    if (archDiagramRef.current) archDiagramRef.current.innerHTML = '<p class="text-destructive">Error al cargar diagrama.</p>';
                } finally {
                    setLoadingDiagram(false);
                }
            }
        };
        const timer = setTimeout(renderDiagram, 100);
        return () => clearTimeout(timer);
    }, []);

    return (
        <div className="w-full space-y-6">
            <PageHeader 
                title="Visión Integral y Manual de Funcionalidades"
                description="Un recorrido exhaustivo por cada módulo del portal, explicando su propósito, funcionalidades y el valor que aporta a la organización."
            />

            <Accordion type="multiple" defaultValue={['item-0']} className="w-full space-y-4">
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
                            {section.title === "Visión Estratégica del Proyecto" && (
                                 <Card>
                                    <CardHeader><CardTitle className="text-base">Diagrama de Arquitectura</CardTitle></CardHeader>
                                    <CardContent className="flex justify-center items-center p-4 bg-gray-50 rounded-b-lg">
                                        {loadingDiagram ? <Skeleton className="h-[300px] w-full" /> : <div ref={archDiagramRef} className="w-full mermaid-container" />}
                                    </CardContent>
                                </Card>
                            )}
                        </AccordionContent>
                    </AccordionItem>
                ))}
            </Accordion>
        </div>
    );
}
