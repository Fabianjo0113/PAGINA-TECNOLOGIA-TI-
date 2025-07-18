
"use client";

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Users, CheckCircle, Settings, Calendar, DollarSign, Target, FileText, ClipboardCheck, Search, type LucideIcon } from 'lucide-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';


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
    content: "Este proyecto aborda la necesidad crítica de centralizar y automatizar los procesos de la Gerencia de TI, que previamente se gestionaban de forma manual y descentralizada. Resuelve problemas como la falta de trazabilidad en los mantenimientos, la gestión ineficiente del inventario y los complejos procesos de viáticos. La implementación de un campus de inducción para competencias tecnológicas y ofimáticas estandariza la capacitación de nuevos usuarios. Además, un dashboard de informes proporciona una visión detallada y en tiempo real de las operaciones, mejorando así la eficiencia operativa, la seguridad y la agilidad de la organización."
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
    icon: FileText,
    title: "4. Marco Teórico",
    content: "El proyecto se basa en los principios de ITIL (Information Technology Infrastructure Library) para la gestión de servicios de TI, enfocándose en la gestión de activos y la automatización de procesos. Se utilizan tecnologías modernas como Next.js para el frontend y Firebase para el backend, garantizando una arquitectura escalable, segura y en tiempo real."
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
                                {point.title === "7. Recursos" && (
                                  <div className="mt-4 space-y-6 text-sm text-muted-foreground">
                                    <h4 className="font-semibold text-md text-foreground">Recursos Materiales</h4>
                                    <div className="border rounded-lg overflow-hidden">
                                        <Table>
                                            <TableHeader>
                                                <TableRow>
                                                    <TableHead className="font-bold">Servicio</TableHead>
                                                    <TableHead className="font-bold">Descripción</TableHead>
                                                    <TableHead className="font-bold">Costo estimado mensual</TableHead>
                                                </TableRow>
                                            </TableHeader>
                                            <TableBody>
                                                <TableRow><TableCell>Firebase Firestore</TableCell><TableCell>Base de datos NoSQL para almacenamiento en tiempo real.</TableCell><TableCell>$25 – $100 USD (según uso)</TableCell></TableRow>
                                                <TableRow><TableCell>Firebase Storage</TableCell><TableCell>Almacenamiento de archivos (imágenes, documentos, etc.).</TableCell><TableCell>$10 – $50 USD</TableCell></TableRow>
                                                <TableRow><TableCell>Firebase Authentication</TableCell><TableCell>Gestión de usuarios y autenticación segura.</TableCell><TableCell>Gratis hasta cierto límite, luego ~$0.01/usuario activo</TableCell></TableRow>
                                                <TableRow><TableCell>Google AI Platform (Genkit)</TableCell><TableCell>Plataforma para integrar modelos de IA personalizados.</TableCell><TableCell>$50 – $200 USD (según uso de modelos y entrenamiento)</TableCell></TableRow>
                                            </TableBody>
                                        </Table>
                                    </div>
                                    <p className="text-xs">💡 Los costos pueden variar según el tráfico, almacenamiento y número de usuarios. Se recomienda monitorear con la consola de Google Cloud.</p>
                                    
                                    <h4 className="font-semibold text-md text-foreground pt-4">💰 Recursos Financieros</h4>
                                    <ul className="list-disc pl-5 space-y-1">
                                      <li><strong>Presupuesto mensual estimado:</strong> $100 – $350 USD</li>
                                      <li>Incluye consumo de servicios Firebase y Google Cloud.</li>
                                      <li>Considera escalabilidad según crecimiento de usuarios y datos.</li>
                                      <li><strong>Licencias:</strong> No se requieren licencias adicionales para Firebase; Google Cloud cobra por uso.</li>
                                      <li>Genkit está en fase experimental, por lo que algunos servicios pueden estar gratuitos o con tarifas reducidas.</li>
                                      <li><strong>Dominio web:</strong> Dominio personalizado coorporativo.</li>
                                    </ul>
                                  </div>
                                )}
                            </div>
                        </div>
                    ))}
                </CardContent>
            </Card>
        </div>
    );
}
