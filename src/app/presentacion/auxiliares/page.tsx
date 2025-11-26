
"use client";

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { ArrowLeft, Workflow, BookOpen, CheckCircle, Brain, AlertTriangle, Cloud, Settings, Award, Search, FileSignature, ShoppingCart, Truck, Package } from 'lucide-react';
import { PageHeader } from '@/components/page-header';

// Define sections data locally
const sections = [
    {
      id: 'intro',
      icon: BookOpen,
      title: 'Introducción al Portal de Soporte',
      content: '<h2>¡Bienvenido al equipo de TI!</h2><p>Este portal es tu herramienta central para gestionar todas las actividades de soporte. Desde aquí, podrás registrar mantenimientos, solicitar préstamos de equipos, gestionar viáticos y mucho más. Esta guía te orientará en el flujo de trabajo principal: la creación de <b>Actas de Mantenimiento Preventivo</b> y su impacto en el inventario.</p>'
    },
    {
      id: 'workflow',
      icon: Workflow,
      title: 'Flujo de Trabajo General del Auxiliar de TI',
      content: '<h3>El ciclo de vida del soporte técnico se puede resumir en los siguientes pasos:</h3><ol><li><b>Programación:</b> Consulta el cronograma de mantenimientos en la sección de <b>Inventario General TI</b> para ver las tareas asignadas por municipio y fecha.</li><li><b>Ejecución y Registro:</b> Al realizar un mantenimiento, crea una nueva <b>Acta de Mantenimiento Preventivo</b>.</li><li><b>Búsqueda de Datos:</b> Es <b>CRUCIAL</b> buscar primero el equipo por la <b>cédula del usuario</b> o el <b>serial del equipo</b>. Esto precarga la información y evita duplicar registros en el inventario.</li><li><b>Creación del Acta:</b> Completa todos los checklists, observaciones y recolecta las firmas digitales directamente en el formulario.</li><li><b>Finalización:</b> Al guardar el acta como "Finalizada", el sistema actualiza automáticamente el inventario, registrando la fecha del último mantenimiento.</li><li><b>Gestión Adicional:</b> Utiliza los módulos de <b>Préstamos</b>, <b>Remisiones</b> y <b>e-lab</b> según sea necesario para tu trabajo diario.</li></ol>'
    },
    {
      id: 'step1',
      icon: Search,
      title: 'Paso 1: Consultar el Cronograma',
      content: '<p>Antes de iniciar tu jornada, dirígete a <b>Activos y Adquisiciones > Inventario TI > Inventario General</b>. Dentro de esta página, encontrarás la pestaña <b>"Cronograma de Mantenimiento"</b>. Filtra por mes y regional para visualizar las tareas de mantenimiento preventivo que han sido programadas. Esto te permitirá planificar tu ruta y actividades del día.</p>'
    },
    {
      id: 'step2',
      icon: FileSignature,
      title: 'Paso 2: Crear el Acta de Mantenimiento',
      content: '<p>Una vez en el sitio, ve a <b>Gestión y Soporte > Actas > Nueva Acta en Blanco</b>. Aquí es donde registrarás toda la actividad.</p><h3>La Clave: Buscar Antes de Crear</h3><p>Para mantener la integridad de nuestro inventario, el primer paso dentro del formulario es siempre buscar la información existente:</p><ul><li><b>Buscar por Cédula:</b> Es la opción preferida. Ingresa la cédula del usuario y el sistema buscará en el inventario el equipo principal asignado a esa persona. Si lo encuentra, todos los datos del usuario y del equipo se cargarán automáticamente en el acta.</li><li><b>Buscar por Serial:</b> Si no encuentras al usuario por cédula, puedes buscar directamente por el número de serie del equipo principal (portátil o de escritorio). Esto también cargará la información del acta más reciente asociada a ese serial.</li></ul><p><b>¿Por qué es tan importante?</b> Al cargar los datos existentes, nos aseguramos de que el mantenimiento se asocie al activo correcto en el inventario, evitando la creación de registros duplicados.</p>'
    },
    {
      id: 'step3',
      icon: CheckCircle,
      title: 'Paso 3: Completar y Finalizar el Acta',
      content: '<p>Con la información precargada, procede a completar los checklists, añadir observaciones detalladas sobre el estado del equipo y cualquier novedad encontrada. Finalmente, recolecta las firmas digitales tanto tuya como del usuario.</p><p>Al presionar <b>"Guardar y Finalizar"</b>, no solo almacenas el acta, sino que también actualizas el registro del equipo en el <b>Inventario General TI</b>, actualizando campos como "último escaneo" o "último login", lo que nos da una trazabilidad completa del ciclo de vida del activo.</p>'
    },
    {
      id: 'tools',
      icon: Settings,
      title: 'Otras Herramientas a tu Disposición',
      content: '<h3>Tienda e-lab</h3><p>Si durante un mantenimiento detectas que necesitas un repuesto (como un disco duro, memoria RAM, etc.), puedes solicitarlo a través de la <b>Tienda e-lab</b>. Crea un pedido y regístralo con un número de caso de Zonatic para seguimiento.</p><h3>Remisiones y Préstamos</h3><p>Utiliza los módulos de <b>Remisiones</b> para documentar el traslado de equipos entre sedes y el de <b>Préstamos</b> para formalizar la entrega temporal de equipos a los usuarios.</p><p>Dominar este flujo de trabajo es esencial para garantizar la eficiencia, la precisión del inventario y la calidad del servicio que ofrecemos.</p>'
    }
  ];
  

export default function AuxiliaresPresentationPage() {
    return (
        <div className="w-full space-y-6">
            <PageHeader 
                title="Informe Integral: Módulo de Gestión y Soporte"
                description="Guía completa sobre los flujos de trabajo de Actas, Remisiones, Préstamos y Viáticos."
            >
                <Button asChild variant="outline">
                    <Link href="/presentacion">
                        <ArrowLeft className="mr-2 h-4 w-4" /> Volver
                    </Link>
                </Button>
            </PageHeader>
            
            <div className="space-y-4">
                {sections.map(section => (
                    <Card key={section.id}>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-3 text-xl">
                                <section.icon className="h-6 w-6 text-primary" />
                                {section.title}
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="prose prose-sm dark:prose-invert max-w-none" dangerouslySetInnerHTML={{ __html: section.content }} />
                        </CardContent>
                    </Card>
                ))}
            </div>
        </div>
    );
}
