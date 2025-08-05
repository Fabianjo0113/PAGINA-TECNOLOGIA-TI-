
"use client";

import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Users, CheckCircle, Settings, Calendar, DollarSign, Target, FileText, ClipboardCheck, Search, type LucideIcon, Briefcase, ShoppingCart, BookOpen } from 'lucide-react';

interface ProjectPoint {
    icon: LucideIcon;
    title: string;
    content: string | Array<{type: 'general' | 'specific' | 'resource'; title?: string; text: string}>;
}

const projectPoints: ProjectPoint[] = [
  {
    icon: FileText,
    title: "1. Título del Proyecto",
    content: "Portal de Gestión Integral de TI - Mutual Ser."
  },
  {
    icon: Search,
    title: "2. Justificación",
    content: "Este proyecto aborda la necesidad crítica de centralizar y automatizar los procesos de la Gerencia de TI, que previamente se gestionaban de forma manual y descentralizada. Resuelve problemas como la falta de trazabilidad en los mantenimientos, la gestión ineficiente del inventario, los complejos procesos de viáticos y la estandarización en la capacitación de nuevos usuarios. La implementación de un campus de inducción para competencias tecnológicas y ofimáticas estandariza la capacitación. Además, un dashboard de informes proporciona una visión detallada y en tiempo real de las operaciones, mejorando así la eficiencia operativa, la seguridad y la agilidad de la organización."
  },
  {
    icon: Target,
    title: "3. Objetivos",
    content: [
      { type: 'general', text: "Desarrollar un portal web integral que automatice y centralice la gestión de actas, inventario, viáticos, remisiones y una tienda interna para la Gerencia de TI, con el fin de optimizar la eficiencia, la trazabilidad y la seguridad de los activos tecnológicos." },
      { type: 'specific', text: "Estandarizar y digitalizar la creación de actas de mantenimiento y entrega/retiro de equipos." },
      { type: 'specific', text: "Implementar un inventario centralizado y en tiempo real de todos los activos tecnológicos." },
      { type: 'specific', text: "Automatizar el flujo de solicitudes y aprobaciones de viáticos, desde la creación hasta la notificación de pago." },
      { type: 'specific', text: "Crear una tienda virtual (e-lab) para que los auxiliares de TI soliciten componentes, utilizando los casos de la mesa de servicio (ZTIC2) como método de pago." },
      { type: 'specific', text: "Facilitar la generación y seguimiento de remisiones, automatizando su creación a partir de los pedidos de la tienda e-lab." },
      { type: 'specific', text: "Proveer una base de conocimiento con IA para agilizar la resolución de dudas técnicas." },
    ]
  },
  {
    icon: ShoppingCart,
    title: "4. Funcionalidades Clave",
    content: [
        { type: 'resource', title: 'Gestión de Actas y Mantenimiento:', text: 'Digitalización de actas de mantenimiento, entrega y retiro de equipos, con programación y seguimiento de mantenimientos preventivos.' },
        { type: 'resource', title: 'Inventario Centralizado:', text: 'Registro y consulta de todos los activos tecnológicos, con vistas por regional y subregión.' },
        { type: 'resource', title: 'Módulo Financiero:', text: 'Automatización del proceso de solicitud, aprobación y seguimiento de viáticos.' },
        { type: 'resource', title: 'Tienda Interna e-lab:', text: 'Plataforma para que los técnicos soliciten componentes, integrada con la gestión de remisiones.' },
        { type: 'resource', title: 'Curso de Inducción:', text: 'Campus virtual para la capacitación estandarizada de nuevos empleados en herramientas y políticas de TI.' },
        { type: 'resource', title: 'Utilidades y Administración:', text: 'Herramientas como generador de nomenclatura, agenda de telepresencia, gestión de usuarios y un dashboard con informes visuales.' },
    ]
  },
  {
    icon: Settings,
    title: "5. Metodología",
    content: "Se empleó una metodología de desarrollo ágil, utilizando Firebase Studio como entorno de desarrollo colaborativo asistido por IA. El proceso se dividió en sprints, abordando módulos específicos (Actas, Inventario, Viáticos, e-lab) y permitiendo una retroalimentación continua para refinar las funcionalidades."
  },
  {
    icon: Calendar,
    title: "6. Cronograma",
    content: "El proyecto se desarrolló en fases incrementales. La fase inicial se centró en los módulos de actas e inventario, seguida por la implementación de remisiones, el módulo financiero y la tienda e-lab. Las funcionalidades se entregaron de manera continua para su validación y uso."
  },
  {
    icon: DollarSign,
    title: "7. Recursos",
    content: [
      { type: 'resource', title: 'Humanos:', text: 'Equipo de desarrollo de TI, líderes de proceso y auxiliares de soporte como usuarios clave.' }
    ]
  },
  {
    icon: ClipboardCheck,
    title: "8. Resultados Esperados",
    content: "Se espera una reducción significativa en el tiempo de gestión de actas y viáticos, una mejora del 95% en la precisión del inventario, y una disminución en el tiempo de respuesta a consultas comunes gracias al asistente de IA. El dashboard de informes ofrecerá una visión clara y detallada para la toma de decisiones, mientras que el campus de inducción mejorará la curva de aprendizaje de los nuevos empleados."
  },
  {
    icon: CheckCircle,
    title: "9. Evaluación",
    content: "El éxito del proyecto se medirá a través de indicadores clave de rendimiento (KPIs) como el número de actas generadas digitalmente, el tiempo promedio para la aprobación de un viático, el tiempo para localizar un activo en el inventario, y la tasa de resolución de consultas por parte del asistente de IA. Se realizarán encuestas de satisfacción a los usuarios para evaluar la usabilidad."
  },
  {
    icon: Users,
    title: "10. Conclusión",
    content: "El Portal de Gestión Integral de TI es un proyecto viable y de alto impacto que transforma digitalmente las operaciones de la Gerencia de TI. Su implementación no solo optimiza los procesos actuales, sino que también establece una base tecnológica sólida para futuras expansiones y mejoras en la gestión de servicios tecnológicos de Mutual Ser."
  }
];

export default function GeneralPresentationPage() {
    return (
        <div className="w-full space-y-6">
            <header className="space-y-1">
                <h1 className="text-3xl font-bold tracking-tight">Presentación General del Portal TI</h1>
                <p className="text-muted-foreground">Una visión completa de las funcionalidades y capacidades del sistema de gestión de TI.</p>
            </header>

            <Card>
                <CardHeader>
                    <CardTitle>Estructura del Proyecto</CardTitle>
                    <CardDescription>A continuación se detallan los puntos esenciales que definen el alcance y propósito de este portal.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                    {projectPoints.map((point) => (
                        <div key={point.title} className="flex items-start gap-4">
                            <div className="flex-shrink-0 bg-primary/10 text-primary rounded-full p-3">
                                <point.icon className="h-6 w-6" />
                            </div>
                            <div className="flex-1">
                                <h3 className="text-lg font-semibold">{point.title}</h3>
                                {Array.isArray(point.content) ? (
                                    <div className="mt-1 text-muted-foreground space-y-2">
                                        {point.content.map((item, i) => (
                                            <div key={i}>
                                                {item.type === 'general' && <p><strong>Objetivo General:</strong> {item.text}</p>}
                                                {item.type === 'specific' && <p className="pl-4">- {item.text}</p>}
                                                {item.type === 'resource' && <p><strong>{item.title}</strong> {item.text}</p>}
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                                    <p className="mt-1 text-muted-foreground">{point.content}</p>
                                )}
                            </div>
                        </div>
                    ))}
                </CardContent>
                 <CardFooter className="flex-col items-start gap-4 pt-4 border-t">
                    <div className="flex items-center gap-3">
                        <div className="flex-shrink-0 bg-primary/10 text-primary rounded-full p-3">
                            <Briefcase className="h-6 w-6" />
                        </div>
                        <div>
                            <h3 className="text-lg font-semibold">Líderes de Proyecto</h3>
                            <p className="mt-1 text-muted-foreground">Fabian Carbal Gonzalez y Jose Dominguez Madera.</p>
                        </div>
                    </div>
                </CardFooter>
            </Card>
        </div>
    );
}
