
"use client";

import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Users, CheckCircle, Settings, Calendar, DollarSign, Target, FileText, ClipboardCheck, Search, type LucideIcon, Briefcase, ShoppingCart, BookOpen, Brain, GitBranch, GanttChart, Telescope, BarChart, Flag, Zap, Repeat, ArrowLeft, ArrowRight, Package, Plane, Database, Truck, FileQuestion } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface ProjectPoint {
    icon: LucideIcon;
    title: string;
    content: React.ReactNode;
}

const projectPoints: ProjectPoint[] = [
  {
    icon: FileText,
    title: "1. Título del Proyecto",
    content: <p className="text-xl font-semibold text-primary">Portal de Gestión Integral de TI - Mutual Ser</p>
  },
  {
    icon: Search,
    title: "2. Justificación",
    content: (
      <Accordion type="single" defaultValue="item-1">
        <AccordionItem value="item-1">
          <AccordionTrigger className="text-lg">Problemática y Solución</AccordionTrigger>
          <AccordionContent className="space-y-2 text-base">
            <p className="text-muted-foreground">Este proyecto aborda la necesidad crítica de centralizar y automatizar los procesos de la Gerencia de TI, que previamente se gestionaban de forma manual y descentralizada a través de múltiples herramientas como Excel, correo electrónico y sistemas de almacenamiento no integrados. Esta fragmentación generaba problemas de trazabilidad, ineficiencia operativa, inconsistencia en los datos y dificultades para la toma de decisiones estratégicas.</p>
            <p className="mt-2 text-muted-foreground">La solución propuesta es un portal web integral que unifica la gestión de activos, el seguimiento de mantenimientos, los procesos administrativos como viáticos, y la capacitación de personal, proporcionando una única fuente de verdad y optimizando los flujos de trabajo de todo el departamento.</p>
          </AccordionContent>
        </AccordionItem>
      </Accordion>
    )
  },
  {
    icon: Target,
    title: "3. Objetivos",
    content: (
      <Accordion type="multiple" defaultValue={['general', 'specific']} className="w-full">
        <AccordionItem value="general">
          <AccordionTrigger className="text-lg">Objetivo General</AccordionTrigger>
          <AccordionContent className="text-base">
            <p className="text-muted-foreground">Desarrollar un portal web integral que automatice y centralice la gestión de actas, inventario, viáticos, remisiones y una tienda interna para la Gerencia de TI, con el fin de optimizar la eficiencia, la trazabilidad y la seguridad de los activos tecnológicos, mejorando así la capacidad de respuesta y la toma de decisiones del departamento.</p>
          </AccordionContent>
        </AccordionItem>
        <AccordionItem value="specific">
          <AccordionTrigger className="text-lg">Objetivos Específicos</AccordionTrigger>
          <AccordionContent>
            <ul className="list-disc list-inside space-y-2 text-muted-foreground text-base">
              <li>Estandarizar y digitalizar la creación, consulta y gestión de actas de mantenimiento y de entrega/retiro de equipos.</li>
              <li>Implementar un inventario de activos tecnológicos centralizado y en tiempo real, con capacidades de filtrado y reporte.</li>
              <li>Automatizar el flujo de solicitudes, aprobaciones y seguimiento de viáticos para el personal de TI.</li>
              <li>Crear una tienda virtual interna (e-lab) para la solicitud de componentes, integrada con la generación automática de remisiones.</li>
              <li>Desarrollar un campus de inducción virtual para estandarizar la capacitación de nuevos colaboradores en competencias tecnológicas.</li>
              <li>Proveer una base de conocimiento con IA para agilizar la resolución de consultas técnicas comunes.</li>
              <li>Diseñar un dashboard con informes visuales para el monitoreo de indicadores clave de rendimiento (KPIs) del área de TI.</li>
            </ul>
          </AccordionContent>
        </AccordionItem>
      </Accordion>
    )
  },
  {
    icon: GitBranch,
    title: "4. Alcance del Portal",
    content: (
      <Accordion type="multiple" className="w-full">
        <AccordionItem value="mantenimiento">
          <AccordionTrigger className="text-lg">Módulo de Mantenimiento y Actas</AccordionTrigger>
          <AccordionContent className="text-base">
            <p><strong>Estado Actual:</strong> Completamente funcional. Permite la creación de actas de mantenimiento preventivo y de entrega/retiro de equipos. Los formularios son dinámicos e incluyen checklists, campos de texto y captura de firmas digitales. El sistema genera un consecutivo único para cada acta y almacena toda la información de forma segura en la base de datos.</p>
            <p className="mt-2"><strong>Estado Deseado:</strong> Integrar notificaciones automáticas por correo para los mantenimientos próximos a vencer. Desarrollar un módulo de reportes que permita visualizar el historial de mantenimiento por equipo o por usuario.</p>
            <p className="mt-2"><strong>Evidencia:</strong> Módulo en producción, accesible desde el menú principal. <Link href="/actas" className="text-primary hover:underline">Ver Listado de Actas</Link>.</p>
          </AccordionContent>
        </AccordionItem>
         <AccordionItem value="inventario">
          <AccordionTrigger className="text-lg">Módulo de Inventario</AccordionTrigger>
          <AccordionContent className="text-base">
            <p><strong>Estado Actual:</strong> Funcional. Permite registrar, editar y consultar todos los activos tecnológicos. La vista principal está organizada por regionales y subregiones (Bolívar Norte, Centro, Sur; Córdoba Alto y Bajo Sinú), facilitando la gestión localizada. Cada equipo tiene asignado un auxiliar de TI responsable. Se incluyen funciones de importación y exportación masiva de datos mediante CSV.</p>
            <p className="mt-2"><strong>Estado Deseado:</strong> Añadir un historial de cambios para cada activo (quién lo modificó y cuándo). Integrar alertas para equipos cuya garantía está próxima a vencer.</p>
            <p className="mt-2"><strong>Evidencia:</strong> Módulo en producción. <Link href="/inventario" className="text-primary hover:underline">Acceder al Inventario</Link>.</p>
          </AccordionContent>
        </AccordionItem>
        <AccordionItem value="financiera">
          <AccordionTrigger className="text-lg">Módulo Financiero (Viáticos)</AccordionTrigger>
          <AccordionContent className="text-base">
             <p><strong>Estado Actual:</strong> Operativo. El sistema permite a los usuarios crear solicitudes de viáticos detallando rutas, fechas y conceptos. Los valores se calculan automáticamente basándose en una tabla de tarifas predefinida. Las solicitudes pasan a un historial donde los administradores pueden aprobar o rechazar, dejando constancia de la firma de autorización.</p>
            <p className="mt-2"><strong>Estado Deseado:</strong> Integración con un sistema contable para la notificación automática de pagos. Generación de reportes de gastos por persona, regional y período.</p>
            <p className="mt-2"><strong>Evidencia:</strong> Módulo funcional. <Link href="/financiera/viaticos/historial" className="text-primary hover:underline">Ver Historial de Viáticos</Link>.</p>
          </AccordionContent>
        </AccordionItem>
         <AccordionItem value="elab">
          <AccordionTrigger className="text-lg">Módulo e-lab (Tienda Interna)</AccordionTrigger>
          <AccordionContent className="text-base">
             <p><strong>Estado Actual:</strong> Implementado y funcional. Los administradores pueden gestionar un catálogo de productos (componentes, periféricos). Los auxiliares de TI pueden solicitar productos a través de un carrito de compras, utilizando un número de caso de Zonatic como método de "pago". Al despachar un pedido, se genera automáticamente una guía de remisión.</p>
            <p className="mt-2"><strong>Estado Deseado:</strong> Mejorar el control de stock con alertas de inventario bajo. Implementar un sistema de valoración de productos por parte de los usuarios.</p>
            <p className="mt-2"><strong>Evidencia:</strong> Módulo en producción. <Link href="/elab" className="text-primary hover:underline">Ir a la Tienda</Link> | <Link href="/admin/elab/orders" className="text-primary hover:underline">Ver Pedidos</Link>.</p>
          </AccordionContent>
        </AccordionItem>
        <AccordionItem value="induccion">
          <AccordionTrigger className="text-lg">Módulo de Curso de Inducción</AccordionTrigger>
          <AccordionContent className="text-base">
             <p><strong>Estado Actual:</strong> Desarrollado. Es un campus virtual con lecciones estructuradas sobre políticas de TI, uso de herramientas (Jira, OneDrive, Outlook) y buenas prácticas. El sistema rastrea el progreso de cada usuario y solo permite avanzar a la siguiente lección una vez completada la anterior. Al finalizar, se habilita la opción de generar un certificado.</p>
            <p className="mt-2"><strong>Estado Deseado:</strong> Añadir evaluaciones o quizzes al final de cada módulo para validar el conocimiento adquirido. Crear un panel de administrador para seguir el progreso de todos los nuevos colaboradores.</p>
            <p className="mt-2"><strong>Evidencia:</strong> Módulo disponible en el menú principal. <Link href="/curso-induccion" className="text-primary hover:underline">Acceder al Curso</Link>.</p>
          </AccordionContent>
        </AccordionItem>
      </Accordion>
    )
  },
  {
    icon: Brain,
    title: "5. Marco Teórico",
    content: (
        <p className="text-muted-foreground text-base">El proyecto se fundamenta en principios de la gestión de servicios de TI (ITSM), específicamente en las áreas de gestión de activos, gestión de incidentes y solicitudes, y gestión del conocimiento. Se apoya en tecnologías web modernas como Next.js y React para una interfaz de usuario reactiva y eficiente, y utiliza Firebase (Firestore, Auth, Storage) como backend para garantizar escalabilidad, seguridad y disponibilidad de los datos en tiempo real.</p>
    )
  },
  {
    icon: Settings,
    title: "6. Metodología",
    content: (
      <p className="text-muted-foreground text-base">Se empleó una metodología de desarrollo ágil, utilizando Firebase Studio como entorno de desarrollo colaborativo asistido por IA. El proceso se dividió en sprints, abordando módulos específicos (Actas, Inventario, Viáticos, e-lab) y permitiendo una retroalimentación continua para refinar las funcionalidades y asegurar que el producto final se alinee con las necesidades operativas de la Gerencia de TI.</p>
    )
  },
  {
    icon: GanttChart,
    title: "7. Cronograma",
    content: (
      <div className="text-muted-foreground text-base">
        <p>El proyecto se ejecutó en fases incrementales a lo largo de varias semanas:</p>
        <ul className="list-decimal list-inside ml-4 mt-2 space-y-1">
          <li><strong>Fase 1 (Sprints 1-3):</strong> Desarrollo del núcleo de la aplicación, incluyendo autenticación de usuarios y estructura de navegación. Implementación de los módulos de Actas de Mantenimiento e Inventario.</li>
          <li><strong>Fase 2 (Sprints 4-5):</strong> Creación del módulo Financiero para la gestión de Viáticos y el módulo de Remisiones.</li>
          <li><strong>Fase 3 (Sprints 6-7):</strong> Desarrollo de la tienda interna (e-lab) con gestión de productos y pedidos.</li>
          <li><strong>Fase 4 (Sprint 8):</strong> Implementación del Curso de Inducción y el Dashboard de Reportes.</li>
          <li><strong>Fase 5 (Continuo):</strong> Mejoras, corrección de errores y refinamiento de la interfaz de usuario basado en el feedback.</li>
        </ul>
      </div>
    )
  },
  {
    icon: DollarSign,
    title: "8. Recursos y Costos",
    content: (
       <Accordion type="multiple" defaultValue={['recursos']} className="w-full">
        <AccordionItem value="recursos">
          <AccordionTrigger className="text-lg">Recursos Tecnológicos y Humanos</AccordionTrigger>
          <AccordionContent className="text-base">
             <ul className="list-disc list-inside space-y-2 text-muted-foreground">
               <li><strong>Humanos:</strong> Equipo de desarrollo de TI (Fabian Carbal Gonzalez y Jose Dominguez Madera), líderes de proceso para la definición de requerimientos y auxiliares de soporte como usuarios clave para pruebas y retroalimentación.</li>
               <li><strong>Tecnológicos:</strong> Firebase Studio (Entorno de Desarrollo), Google Firebase (Firestore, Authentication, Storage), Next.js, React, TypeScript y Tailwind CSS.</li>
             </ul>
          </AccordionContent>
        </AccordionItem>
        <AccordionItem value="costos">
          <AccordionTrigger className="text-lg">Análisis de Costos (Firebase)</AccordionTrigger>
          <AccordionContent className="text-base">
            <p className="text-muted-foreground">El proyecto utiliza el ecosistema de **Google Firebase**, lo que ofrece una estructura de costos altamente eficiente y escalable.</p>
            <p className="mt-2 text-muted-foreground"><strong>Estado Actual (Plan Spark - Gratuito):</strong> Actualmente, el portal opera completamente dentro de los límites del plan gratuito de Firebase. Esto significa que **no hay costos operativos recurrentes**. Este plan incluye generosas cuotas para:</p>
            <ul className="list-disc list-inside space-y-1 text-muted-foreground mt-2 ml-4">
              <li>**Firestore:** Lecturas, escrituras y eliminaciones de documentos.</li>
              <li>**Firebase Authentication:** Miles de verificaciones de usuarios al mes.</li>
              <li>**Cloud Storage:** Almacenamiento de archivos (GB) y transferencias.</li>
              <li>**Cloud Functions:** Invocaciones de funciones de backend.</li>
            </ul>
             <p className="mt-2 text-muted-foreground"><strong>Estado Deseado (Plan Blaze - Paga por lo que usas):</strong> Si el uso del portal supera los límites del plan gratuito, se puede actualizar al plan Blaze. Este modelo es de pago por consumo, lo que significa que solo se paga por los recursos que exceden la cuota gratuita. Esto garantiza que la plataforma puede escalar para soportar un mayor número de usuarios y datos sin necesidad de una inversión inicial elevada, manteniendo los costos alineados con el uso real.</p>
          </AccordionContent>
        </AccordionItem>
      </Accordion>
    )
  },
   {
    icon: Zap,
    title: "9. Integraciones y Automatización Futura",
    content: (
        <Accordion type="multiple" className="w-full">
            <AccordionItem value="auth">
                <AccordionTrigger className="text-lg">Microsoft 365 y Directorio Activo</AccordionTrigger>
                <AccordionContent className="text-base">
                    <p className="text-muted-foreground"><strong>Estado Actual:</strong> La autenticación con Microsoft 365 ya está implementada. Los usuarios pueden iniciar sesión con sus credenciales corporativas, lo que simplifica el acceso y mejora la seguridad al centralizar la gestión de usuarios a través del Directorio Activo de Azure.</p>
                    <p className="mt-2 text-muted-foreground"><strong>Estado Deseado:</strong> Sincronizar automáticamente los datos del perfil del Directorio Activo (como cargo y dependencia) con el perfil del usuario en el portal para mantener la información siempre actualizada.</p>
                </AccordionContent>
            </AccordionItem>
            <AccordionItem value="jira">
                <AccordionTrigger className="text-lg">Integración con Jira Service Management</AccordionTrigger>
                <AccordionContent className="text-base">
                    <p className="text-muted-foreground"><strong>Estado Actual:</strong> La gestión de tickets se realiza manualmente en Jira.</p>
                    <p className="mt-2 text-muted-foreground"><strong>Estado Deseado:</strong> Automatizar la creación de tickets en Jira. Por ejemplo, cuando un usuario reporte un problema a través de un formulario en el portal o cuando el sistema detecte un error crítico (a través de Firebase Crashlytics), se podría generar un ticket automáticamente con toda la información relevante, asignándolo al equipo de soporte correspondiente. Esto eliminaría la necesidad de la doble digitación y agilizaría el tiempo de respuesta.</p>
                </AccordionContent>
            </AccordionItem>
            <AccordionItem value="otras">
                <AccordionTrigger className="text-lg">Otras Integraciones Potenciales</AccordionTrigger>
                <AccordionContent className="text-base">
                    <ul className="list-disc list-inside space-y-2 text-muted-foreground">
                        <li><strong>Slack/Microsoft Teams:</strong> Enviar notificaciones automáticas a canales específicos sobre eventos importantes, como la creación de una nueva remisión, la aprobación de un viático o la caída de un servicio.</li>
                        <li><strong>Google Analytics:</strong> Aunque Firebase tiene su propia analítica, una integración más profunda con Google Analytics 4 permitiría crear embudos de conversión y analizar el comportamiento del usuario de manera más avanzada.</li>
                        <li><strong>BigQuery:</strong> Para análisis de datos a gran escala, la información almacenada en Firestore puede ser exportada a BigQuery para ejecutar consultas complejas y generar inteligencia de negocio sobre el uso de activos y la eficiencia operativa.</li>
                    </ul>
                </AccordionContent>
            </AccordionItem>
        </Accordion>
    )
  },
  {
    icon: Telescope,
    title: "10. Resultados Esperados",
    content: (
      <p className="text-muted-foreground text-base">Se espera una reducción de al menos un 50% en el tiempo dedicado a la creación y gestión de actas y solicitudes de viáticos. Se proyecta una mejora del 95% en la precisión y actualización del inventario de activos. La centralización de la información y los reportes visuales permitirán una toma de decisiones más rápida y basada en datos. Finalmente, se espera reducir el tiempo de incorporación de nuevos auxiliares de TI gracias al curso de inducción estandarizado.</p>
    )
  },
  {
    icon: BarChart,
    title: "11. Evaluación",
    content: (
        <p className="text-muted-foreground text-base">El éxito del proyecto se medirá a través de indicadores clave de rendimiento (KPIs) como: el número de actas generadas digitalmente por mes, el tiempo promedio para la aprobación de un viático, el tiempo medio para localizar un activo en el inventario y su historial, y la tasa de finalización del curso de inducción. Se realizarán encuestas de satisfacción a los usuarios (auxiliares y administrativos) para evaluar la usabilidad y el impacto en su trabajo diario.</p>
    )
  },
  {
    icon: Flag,
    title: "12. Conclusión",
    content: (
       <p className="text-muted-foreground text-base">El Portal de Gestión Integral de TI representa una transformación digital fundamental para las operaciones de la Gerencia de Tecnología. Al reemplazar procesos manuales y fragmentados con una plataforma unificada y automatizada, el proyecto no solo optimiza la eficiencia y la trazabilidad, sino que también establece una base tecnológica robusta para futuras innovaciones. El portal mejora la gestión de activos, agiliza los procesos administrativos y estandariza la capacitación, impactando positivamente en la productividad y la capacidad de respuesta de todo el equipo de TI.</p>
    )
  }
];

const presentationCards = [
    { 
      title: "Gestión de Actas TI", 
      href: "/actas/flujo", 
      description: "Centraliza la creación y consulta de actas de mantenimiento, entrega/retiro e informes técnicos." 
    },
     { 
      title: "Préstamo de Equipos", 
      href: "/presentacion/prestamo-equipo", 
      description: "App para la solicitud, aprobación y seguimiento de equipos tecnológicos." 
    },
    { 
      title: "Módulo de Viáticos", 
      href: "/presentacion/informe-viaticos", 
      description: "Gestión de solicitudes, aprobaciones y legalización de viáticos." 
    },
     { 
      title: "Módulo de Remisiones", 
      href: "/presentacion/remisiones", 
      description: "Formaliza el envío y recepción de equipos entre sedes." 
    },
    { 
      title: "Tienda Interna e-lab", 
      href: "/presentacion/e-lab", 
      description: "Plataforma para la solicitud de componentes y periféricos de TI." 
    },
    { 
      title: "Encuestas de Satisfacción", 
      href: "/presentacion/encuestas", 
      description: "Módulo para la creación y gestión de encuestas de satisfacción." 
    },
    {
      title: "Curso de Inducción",
      href: "/presentacion/curso-induccion",
      description: "Plataforma de e-learning para la capacitación inicial de personal de TI."
    },
    { title: "Flujograma General del Portal", href: "/presentacion/flujo", description: "Visión completa de la arquitectura y módulos del sistema." },
    { title: "Guía para Auxiliares de TI", href: "/presentacion/auxiliares", description: "Presentación del flujo de trabajo específico para el equipo de soporte." },
    { title: "Migración de Proyectos Firebase", href: "/presentacion/migracion-firebase", description: "Resumen del problema de migración de proyectos en Firebase Studio." },
];

export default function GeneralPresentationPage() {
    const [activeIndex, setActiveIndex] = useState(0);

    const goToNext = () => {
        setActiveIndex((prevIndex) => (prevIndex + 1) % projectPoints.length);
    };

    const goToPrevious = () => {
        setActiveIndex((prevIndex) => (prevIndex - 1 + projectPoints.length) % projectPoints.length);
    };

    const activePoint = projectPoints[activeIndex];

    return (
        <div className="w-full space-y-6">
             <header
                className="relative w-full h-52 bg-cover bg-center rounded-lg overflow-hidden flex flex-col justify-center items-center text-white"
                style={{ backgroundImage: "url('https://i.ibb.co/sJRX9CtC/descarga-12.png')" }}
            >
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-black/20 z-0" />
                <div className="relative z-10 text-center">
                    <h1 className="text-3xl md:text-4xl font-bold tracking-tight">
                       Centro de Presentaciones
                    </h1>
                </div>
            </header>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {presentationCards.map((card) => (
                    <Link key={card.href} href={card.href}>
                        <Card className="hover:bg-muted/50 transition-colors h-full">
                            <CardHeader>
                                <CardTitle>{card.title}</CardTitle>
                                <CardDescription>{card.description}</CardDescription>
                            </CardHeader>
                        </Card>
                    </Link>
                ))}
            </div>

            <Card>
                <CardHeader>
                    <CardTitle className="text-2xl font-bold tracking-tight text-primary">Informe Detallado del Proyecto</CardTitle>
                    <CardDescription>Explora cada sección del proyecto para entender su alcance y objetivos.</CardDescription>
                </CardHeader>
            </Card>
            
            <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
                {/* Left side navigator */}
                <aside className="md:col-span-1">
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-base">Secciones</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <nav className="space-y-1">
                                {projectPoints.map((point, index) => (
                                    <button
                                        key={point.title}
                                        onClick={() => setActiveIndex(index)}
                                        className={cn(
                                            "w-full text-left p-2 rounded-md text-sm transition-colors flex items-center gap-3",
                                            activeIndex === index 
                                                ? 'bg-primary/10 text-primary font-semibold' 
                                                : 'hover:bg-muted/50'
                                        )}
                                    >
                                      <div className="flex-shrink-0 bg-primary/10 text-primary rounded-full p-1.5">
                                          <point.icon className="h-4 w-4" />
                                      </div>
                                      <span>{point.title}</span>
                                    </button>
                                ))}
                            </nav>
                        </CardContent>
                    </Card>
                </aside>

                {/* Right side content */}
                <main className="md:col-span-3">
                    <Card className="min-h-[60vh] flex flex-col">
                        <CardHeader>
                            <CardTitle className="flex items-center gap-3 text-2xl">
                               <div className="flex-shrink-0 bg-primary/10 text-primary rounded-full p-2">
                                  <activePoint.icon className="h-5 w-5" />
                               </div>
                               {activePoint.title}
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="flex-grow py-4 pr-6">
                            {activePoint.content}
                        </CardContent>
                        <CardFooter className="justify-between border-t pt-4">
                             <Button variant="outline" onClick={goToPrevious} disabled={activeIndex === 0}>
                                 <ArrowLeft className="mr-2 h-4 w-4" /> Anterior
                             </Button>
                             <div className="text-sm text-muted-foreground">
                                {activeIndex + 1} / {projectPoints.length}
                             </div>
                             <Button variant="outline" onClick={goToNext} disabled={activeIndex === projectPoints.length - 1}>
                                Siguiente <ArrowRight className="ml-2 h-4 w-4" />
                             </Button>
                        </CardFooter>
                    </Card>
                </main>
            </div>
        </div>
    );
}
