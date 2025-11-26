
"use client";

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { ArrowLeft, CheckCircle } from 'lucide-react';
import { PageHeader } from "@/components/page-header";

const sections = [
    {
        title: "Introducción al Portal de Soporte",
        content: [
            "¡Bienvenido al equipo de TI! Este portal es tu herramienta central para gestionar todas las actividades de soporte.",
            "Desde aquí, podrás registrar mantenimientos, solicitar préstamos de equipos, gestionar viáticos y mucho más.",
            "Esta guía te orientará en el flujo de trabajo principal: la creación de <strong>Actas de Mantenimiento Preventivo</strong> y su impacto en el inventario."
        ]
    },
    {
        title: "Flujo de Trabajo General del Auxiliar de TI",
        content: [
            "<strong>Programación:</strong> Consulta el cronograma en <strong>Inventario General TI</strong> para ver las tareas asignadas.",
            "<strong>Ejecución y Registro:</strong> Al realizar un mantenimiento, crea una nueva <strong>Acta de Mantenimiento Preventivo</strong>.",
            "<strong>Búsqueda de Datos:</strong> Es <strong>CRUCIAL</strong> buscar primero el equipo por la <strong>cédula del usuario</strong> o el <strong>serial del equipo</strong>. Esto precarga la información y evita duplicar registros en el inventario.",
            "<strong>Creación del Acta:</strong> Completa todos los checklists, observaciones y recolecta las firmas digitales directamente en el formulario.",
            "<strong>Finalización:</strong> Al guardar el acta como \"Finalizada\", el sistema actualiza automáticamente el inventario, registrando la fecha del último mantenimiento.",
            "<strong>Gestión Adicional:</strong> Utiliza los módulos de <strong>Préstamos</strong>, <strong>Remisiones</strong> y <strong>Tienda e-lab</strong> según sea necesario para tu trabajo diario."
        ]
    },
    {
        title: "Paso 1: Consultar el Cronograma",
        content: [
            "Antes de iniciar tu jornada, dirígete a <strong>Activos y Adquisiciones > Inventario General TI</strong>.",
            "Dentro de esta página, encontrarás la pestaña <strong>\"Cronograma de Mantenimiento\"</strong>.",
            "Filtra por mes y regional para visualizar las tareas de mantenimiento preventivo que han sido programadas. Esto te permitirá planificar tu ruta y actividades del día."
        ]
    },
    {
        title: "Paso 2: Crear el Acta de Mantenimiento",
        content: [
            "Una vez en el sitio, ve a <strong>Gestión y Soporte > Actas > Nueva Acta en Blanco</strong>. Aquí es donde registrarás toda la actividad.",
            "<h3>La Clave: Buscar Antes de Crear</h3>",
            "Para mantener la integridad de nuestro inventario, el primer paso dentro del formulario es siempre buscar la información existente:",
            "<ul><li><strong>Buscar por Cédula:</strong> Es la opción preferida. Ingresa la cédula del usuario y el sistema buscará en el inventario el equipo principal asignado a esa persona. Si lo encuentra, todos los datos se cargarán automáticamente.</li><li><strong>Buscar por Serial:</strong> Si no encuentras al usuario por cédula, puedes buscar directamente por el número de serie del equipo principal. Esto también cargará la información del acta más reciente asociada a ese serial.</li></ul>",
            "<b>¿Por qué es tan importante?</b> Al cargar los datos existentes, nos aseguramos de que el mantenimiento se asocie al activo correcto en el inventario, evitando la creación de registros duplicados."
        ]
    },
    {
        title: "Paso 3: Completar y Finalizar el Acta",
        content: [
            "Con la información precargada, procede a completar los checklists, añadir observaciones detalladas sobre el estado del equipo y cualquier novedad encontrada.",
            "Finalmente, recolecta las firmas digitales tanto tuya como del usuario.",
            "Al presionar <strong>\"Guardar y Finalizar\"</strong>, no solo almacenas el acta, sino que también actualizas el registro del equipo en el <strong>Inventario General TI</strong>, actualizando campos como \"último escaneo\", lo que nos da una trazabilidad completa del ciclo de vida del activo."
        ]
    },
    {
        title: "Herramientas Adicionales a tu Disposición",
        content: [
            "<h3>Tienda e-lab</h3><p>Si durante un mantenimiento detectas que necesitas un repuesto (como un disco duro, memoria RAM, etc.), puedes solicitarlo a través de la <strong>Tienda e-lab</strong>. Crea un pedido y regístralo con un número de caso de Zonatic para seguimiento.</p>",
            "<h3>Remisiones y Préstamos</h3><p>Utiliza los módulos de <strong>Remisiones</strong> para documentar el traslado de equipos entre sedes y el de <strong>Préstamos</strong> para formalizar la entrega temporal de equipos a los usuarios.</p>"
        ]
    },
    {
        title: "Conclusión",
        content: [
            "Dominar este flujo de trabajo es esencial para garantizar la <strong>eficiencia</strong>, la <strong>precisión del inventario</strong> y la <strong>calidad del servicio</strong> que ofrecemos como equipo de Tecnología de la Información."
        ]
    }
];

export default function AuxiliaresPresentationPage() {
    return (
        <div className="w-full space-y-6">
            <PageHeader 
                title="Guía de Capacitación para Auxiliares de TI" 
                description="Un recorrido por el flujo de trabajo esencial en el Portal de Soporte."
            >
                 <Button asChild variant="outline">
                    <Link href="/presentacion">
                        <ArrowLeft className="mr-2 h-4 w-4" /> Volver a Presentaciones
                    </Link>
                </Button>
            </PageHeader>

            {sections.map((section, index) => (
                <Card key={index}>
                    <CardHeader>
                        <CardTitle>{section.title}</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                        {section.content.map((point, pointIndex) => (
                             <div key={pointIndex} className="flex items-start gap-3">
                                <CheckCircle className="h-5 w-5 text-green-500 mt-1 flex-shrink-0" />
                                <div className="text-muted-foreground" dangerouslySetInnerHTML={{ __html: point }} />
                            </div>
                        ))}
                    </CardContent>
                </Card>
            ))}
        </div>
    );
}
