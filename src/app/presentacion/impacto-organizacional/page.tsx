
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
        title: "Eficiencia Operativa y Productividad",
        content: [
            "<strong>Reducción de Tiempos:</strong> La digitalización de actas, remisiones y viáticos reduce drásticamente el tiempo dedicado a la creación, firma, escaneo y archivo de documentos físicos.",
            "<strong>Automatización de Procesos:</strong> Al finalizar un acta de mantenimiento, el inventario se actualiza automáticamente. Al despachar un pedido, se genera una remisión. Estas automatizaciones eliminan pasos manuales y reducen el error humano.",
            "<strong>Flujos de Aprobación Ágiles:</strong> Las solicitudes de viáticos y préstamos pasan por un flujo de aprobación digital, notificando a los responsables y acelerando la toma de decisiones.",
        ]
    },
    {
        icon: Search,
        title: "Visibilidad, Trazabilidad y Control",
        content: [
            "<strong>Fuente Única de Verdad:</strong> El módulo de Inventario se convierte en el registro central y fiable de todos los activos de TI, eliminando la dependencia de múltiples hojas de Excel desactualizadas.",
            "<strong>Trazabilidad Completa del Activo:</strong> Es posible rastrear el ciclo de vida completo de un equipo: su compra (e-lab), mantenimientos (actas), traslados (remisiones) y estado actual, todo desde una única interfaz.",
            "<strong>Control Centralizado:</strong> La gestión de roles y permisos garantiza que cada usuario solo pueda acceder y modificar la información que le corresponde, mejorando la seguridad y la gobernanza de los datos.",
        ]
    },
    {
        icon: DollarSign,
        title: "Optimización de Recursos y Reducción de Costos",
        content: [
            "<strong>Gestión Inteligente de Stock:</strong> La tienda 'e-lab' y los módulos de bodega permiten un control preciso del inventario de repuestos, evitando compras innecesarias y optimizando el uso de componentes recuperados.",
            "<strong>Reducción de Pérdidas:</strong> Con guías de remisión digitales y un control estricto de préstamos, se minimiza el riesgo de pérdida o extravío de equipos durante traslados o asignaciones temporales.",
            "<strong>Mantenimiento Proactivo:</strong> El cronograma de mantenimiento y las alertas de equipos en falla permiten una gestión proactiva, extendiendo la vida útil de los activos y reduciendo costos de reparación y reemplazo a largo plazo.",
        ]
    },
    {
        icon: BrainCircuit,
        title: "Toma de Decisiones Basada en Datos",
        content: [
            "<strong>Dashboards Estratégicos:</strong> Los paneles de control ofrecen una visión en tiempo real de KPIs clave (activos por sede, estado de mantenimientos, gastos de viáticos), permitiendo a los líderes identificar tendencias y cuellos de botella.",
            "<strong>Reportes Consolidados:</strong> La capacidad de generar reportes detallados sobre inventario, movimientos y operaciones facilita la auditoría, la planificación presupuestaria y la evaluación del rendimiento del departamento de TI.",
            "<strong>Inteligencia de Negocio:</strong> Centralizar los datos abre la puerta a análisis más profundos (ej. qué marcas de equipos fallan más, qué sedes consumen más recursos), transformando al área de TI de un centro de costos a un socio estratégico.",
        ]
    },
    {
        icon: Users,
        title: "Cultura Organizacional y Escalabilidad",
        content: [
            "<strong>Fomento de la Autonomía:</strong> Herramientas como el 'Directorio Telefónico' o el 'Asistente IA' empoderan a los empleados para resolver problemas por sí mismos, reduciendo la carga sobre el equipo de soporte.",
            "<strong>Estandarización y Calidad:</strong> Al digitalizar los formatos y flujos, se asegura que todos los procesos se sigan de manera consistente y con un alto estándar de calidad en toda la organización.",
            "<strong>Plataforma Escalable:</strong> La arquitectura modular del portal permite añadir nuevas funcionalidades (como gestión de licencias, control de garantías, etc.) de forma progresiva y controlada, asegurando que la herramienta crezca junto con las necesidades de Mutualser.",
        ]
    },
];

export default function ImpactoOrganizacionalPage() {
    return (
        <div className="w-full space-y-6">
            <PageHeader 
                title="Impacto Organizacional del Proyecto"
                description="Análisis del valor estratégico que el portal de soporte y operaciones aporta a Mutualser."
            />

            <Accordion type="multiple" defaultValue={["item-0", "item-1"]} className="w-full space-y-4">
                {impactSections.map((section, index) => (
                    <AccordionItem value={`item-${index}`} key={index} className="border rounded-lg overflow-hidden bg-card">
                        <AccordionTrigger className="hover:bg-muted/50 px-4 py-3 text-lg font-semibold">
                            <div className="flex items-center gap-3">
                                <section.icon className="h-6 w-6 text-primary" />
                                {section.title}
                            </div>
                        </AccordionTrigger>
                        <AccordionContent className="p-4 pt-0">
                            <ul className="list-disc space-y-3 pl-6 text-muted-foreground">
                                {section.content.map((point, pointIndex) => (
                                    <li key={pointIndex} dangerouslySetInnerHTML={{ __html: point }} />
                                ))}
                            </ul>
                        </AccordionContent>
                    </AccordionItem>
                ))}
            </Accordion>
        </div>
    );
}
