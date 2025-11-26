"use client";

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { ArrowLeft, CheckCircle, Workflow, FileText, Truck, Plane, Package } from 'lucide-react';
import { PageHeader } from "@/components/page-header";

const sections = [
    {
        id: "introduccion",
        title: "Introducción y Visión General",
        icon: Workflow,
        content: [
            "El módulo de <strong>Gestión y Soporte</strong> es el corazón operativo del portal, diseñado para estandarizar, digitalizar y automatizar los procesos clave del departamento de TI.",
            "Su objetivo es proporcionar una plataforma unificada para garantizar la <strong>trazabilidad</strong> de los activos, la <strong>eficiencia</strong> en los servicios y la <strong>integridad</strong> de la información.",
            "Este sistema integra cuatro pilares fundamentales: <strong>Actas</strong>, <strong>Remisiones</strong>, <strong>Viáticos</strong> y <strong>Préstamo de Equipos</strong>, cada uno diseñado para resolver desafíos específicos y trabajar en conjunto."
        ]
    },
    {
        id: "actas",
        title: "Sub-módulo de Actas: El Registro de la Verdad",
        icon: FileText,
        content: [
            "<strong>Propósito:</strong> Documentar formalmente toda intervención técnica sobre los activos tecnológicos, sirviendo como registro histórico y legal del estado y mantenimiento de los equipos.",
            "<strong>Componentes Clave:</strong><ul><li><b>Acta de Mantenimiento Preventivo:</b> El flujo principal. Documenta limpiezas, verificaciones y optimizaciones programadas. Es crucial para el ciclo de vida del inventario.</li><li><b>Acta de Entrega/Retiro:</b> Formaliza la asignación o devolución de equipos a un colaborador, actualizando la responsabilidad sobre el activo.</li><li><b>Informe Técnico:</b> Utilizado para diagnósticos de fallos o daños, detallando la causa y la acción recomendada.</li></ul>",
            "<strong>Flujo de Trabajo (Mantenimiento):</strong><ol><li><b>Consulta:</b> El técnico busca el equipo en el inventario por cédula o serial para precargar datos.</li><li><b>Registro:</b> Se completan los checklists de hardware, software y conectividad.</li><li><b>Novedades:</b> Se documenta cualquier anomalía o cambio de componente.</li><li><b>Firmas:</b> El técnico y el usuario firman digitalmente, dando conformidad al servicio.</li><li><b>Finalización:</b> Al guardar como 'Finalizada', el acta actualiza automáticamente la fecha de último mantenimiento en el inventario central.</li></ol>",
            "<strong>Impacto en Inventario:</strong> Este es el punto de integración más importante. Un acta finalizada garantiza que el inventario refleje con precisión cuándo y cómo se atendió un equipo, facilitando la programación futura y la auditoría."
        ]
    },
    {
        id: "remisiones",
        title: "Sub-módulo de Remisiones: Trazabilidad en Movimiento",
        icon: Truck,
        content: [
            "<strong>Propósito:</strong> Eliminar la informalidad en el traslado de equipos entre sedes, bodegas o para envío a proveedores. Cada movimiento queda registrado, asignando responsabilidad durante el tránsito.",
            "<strong>Flujo de Proceso:</strong><ol><li><b>Creación:</b> El despachador (ej. administrador de inventario) crea una guía detallando origen, destino y cada elemento (serial, descripción).</li><li><b>Firma de Envío:</b> El despachador firma digitalmente, confirmando qué está enviando.</li><li><b>Tránsito:</b> La remisión queda en estado 'Pendiente'.</li><li><b>Confirmación de Recepción:</b> La persona en el destino verifica los elementos y firma digitalmente para confirmar la recepción.</li><li><b>Cierre:</b> El estado cambia a 'Recibido', cerrando el ciclo de transferencia y actualizando la ubicación o estado del activo si es necesario.</li></ol>",
            "<strong>Integración:</strong> El módulo de devoluciones a proveedor en la sección de inventario genera automáticamente una remisión precargada para formalizar la salida de la mercancía de la bodega."
        ]
    },
    {
        id: "viaticos",
        title: "Sub-módulo de Viáticos: Gestión Eficiente de Desplazamientos",
        icon: Plane,
        content: [
            "<strong>Propósito:</strong> Digitalizar y agilizar el proceso de solicitud, aprobación y legalización de viáticos para el personal que requiere desplazarse por motivos laborales.",
            "<strong>Flujo de Proceso:</strong><ol><li><b>Solicitud:</b> El colaborador completa un formulario detallando el itinerario (origen, destino, fechas) y el motivo del viaje. El sistema, basado en la 'Tabla de Viáticos', calcula automáticamente los costos de transporte, alimentación y hospedaje.</li><li><b>Aprobación de Líder:</b> La solicitud pasa al superior inmediato, quien la revisa y puede aprobarla o rechazarla con observaciones.</li><li><b>Gestión Financiera:</b> Una vez aprobada por el líder, la solicitud llega al área financiera para la gestión del pago.</li><li><b>Legalización:</b> (Futura implementación) El colaborador adjuntará los soportes correspondientes para legalizar los gastos.</li></ol>",
            "<strong>Inteligencia del Módulo:</strong> La 'Tabla de Viáticos' es el cerebro de este sistema. Es una matriz de tarifas preconfigurada que asegura cálculos estandarizados y justos, eliminando la discrecionalidad y acelerando el proceso."
        ]
    },
    {
        id: "prestamos",
        title: "Sub-módulo de Préstamo de Equipos: Control sobre Activos Temporales",
        icon: Package,
        content: [
            "<strong>Propósito:</strong> Formalizar y rastrear el préstamo temporal de equipos (portátiles, proyectores, etc.) para eventos, viajes o como solución provisional mientras se repara un equipo principal.",
            "<strong>Flujo de Proceso:</strong><ol><li><b>Solicitud:</b> Un colaborador solicita uno o más tipos de equipos para un período definido, justificando el motivo.</li><li><b>Aprobación:</b> Un administrador de TI revisa la solicitud y la disponibilidad de equipos.</li><li><b>Entrega:</b> Al entregar los equipos, se registran los seriales específicos y ambas partes (quien entrega y quien recibe) firman digitalmente. El estado cambia a 'Entregado'.</li><li><b>Seguimiento:</b> El sistema permite visualizar en un calendario los préstamos activos y las fechas de devolución pendientes.</li><li><b>Devolución:</b> Al retornar el equipo, un técnico verifica su estado, anota observaciones si es necesario y ambas partes firman nuevamente. El estado cambia a 'Devuelto', liberando el equipo en el inventario.</li></ol>",
            "<strong>Beneficio Clave:</strong> Reduce el riesgo de pérdida de activos y asegura que siempre se sepa quién es responsable de un equipo en un momento dado."
        ]
    },
    {
        id: "conclusion",
        title: "Conclusión: Un Ecosistema Integrado",
        content: [
            "El módulo de Gestión y Soporte no es una colección de herramientas aisladas, sino un <strong>ecosistema interconectado</strong>.",
            "Un acta de mantenimiento puede generar una solicitud de repuestos en <strong>e-lab</strong>. Una devolución a proveedor en <strong>inventario</strong> crea una <strong>Remisión</strong>. Una necesidad de desplazamiento para soporte en sitio genera una solicitud de <strong>Viáticos</strong>.",
            "Dominar este flujo de trabajo es fundamental para cualquier miembro del equipo de TI. Garantiza la <strong>calidad del servicio</strong>, la <strong>precisión de los datos</strong> para la toma de decisiones y, en última instancia, la <strong>eficiencia y profesionalismo</strong> del departamento de Tecnología."
        ]
    }
];

const getIconForSection = (sectionId: string) => {
    switch (sectionId) {
        case 'introduccion': return <Workflow className="h-6 w-6" />;
        case 'actas': return <FileText className="h-6 w-6" />;
        case 'remisiones': return <Truck className="h-6 w-6" />;
        case 'viaticos': return <Plane className="h-6 w-6" />;
        case 'prestamos': return <Package className="h-6 w-6" />;
        default: return <CheckCircle className="h-6 w-6" />;
    }
}

export default function AuxiliaresPresentationPage() {
    return (
        <div className="w-full space-y-6">
            <PageHeader 
                title="Informe Integral: Módulo de Gestión y Soporte" 
                description="Un análisis profundo de los flujos de trabajo, integraciones y propósito de las herramientas operativas clave del portal."
            >
                 <Button asChild variant="outline">
                    <Link href="/presentacion">
                        <ArrowLeft className="mr-2 h-4 w-4" /> Volver a Presentaciones
                    </Link>
                </Button>
            </PageHeader>

            {sections.map((section, index) => {
                return (
                    <Card key={index}>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-3 text-xl">
                                <div className="bg-primary/10 text-primary p-2 rounded-lg">
                                    {getIconForSection(section.id)}
                                </div>
                                {section.title}
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-3 pl-12">
                            {section.content.map((point, pointIndex) => (
                                 <div key={pointIndex} className="flex items-start gap-3">
                                    <CheckCircle className="h-5 w-5 text-green-500 mt-1 flex-shrink-0" />
                                    <div className="text-muted-foreground" dangerouslySetInnerHTML={{ __html: point }} />
                                </div>
                            ))}
                        </CardContent>
                    </Card>
                )
            })}
        </div>
    );
}

    