
"use client";

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { ArrowLeft, Target, Puzzle, Paintbrush, TrendingUp, Cpu, Milestone, MessagesSquare, type LucideIcon } from 'lucide-react';
import { Badge } from "@/components/ui/badge";

interface FeatureCardProps {
    icon: LucideIcon;
    title: string;
    description: string;
}

const FeatureCard: React.FC<FeatureCardProps> = ({ icon: Icon, title, description }) => (
    <div className="flex items-start gap-4 p-4 border rounded-lg bg-background">
        <div className="bg-primary/10 text-primary p-3 rounded-full">
            <Icon className="h-6 w-6" />
        </div>
        <div>
            <h4 className="font-semibold">{title}</h4>
            <p className="text-sm text-muted-foreground">{description}</p>
        </div>
    </div>
);

const characteristics = [
    { icon: Puzzle, title: "Módulo de Solicitudes", description: "Formulario intuitivo para que los usuarios soliciten equipos de forma rápida y sencilla." },
    { icon: TrendingUp, title: "Seguimiento en Tiempo Real", description: "Visualización del estado de la solicitud (aprobado, en preparación, listo para retiro, devuelto)." },
    { icon: Cpu, title: "Gestión de Inventario", description: "Panel para que TI vea la disponibilidad de equipos y asigne los recursos adecuados." },
    { icon: Milestone, title: "Flujo de Aprobación", description: "Sistema para que los líderes de proceso aprueben las solicitudes de sus equipos." },
    { icon: MessagesSquare, title: "Notificaciones Automáticas", description: "Alertas por correo electrónico sobre cambios de estado en la solicitud." },
    { icon: TrendingUp, title: "Trazabilidad Completa", description: "Historial detallado de cada préstamo, desde la solicitud hasta la devolución, para auditorías." },
];

const designFeatures = [ "Interfaz institucional con colores corporativos", "Mensajes motivacionales y empáticos", "Flujos guiados por pasos", "Panel de métricas para Coordinadores TIC"];
const benefits = ["Reducción de tiempos de gestión", "Mayor control sobre inventario y logística", "Mejora en la experiencia del usuario", "Trazabilidad completa para auditoría", "Cultura de servicio fortalecida"];
const techStack = ["Frontend: Flutter o React Native", "Backend: Node.js + Firebase o MongoDB", "Autenticación: Credenciales institucionales", "Integración: Correo, QR, panel web para TI"];
const nextSteps = ["Validación de la propuesta por parte del equipo directivo", "Diseño funcional y técnico con desarrolladores", "Prueba piloto en una sede o área específica", "Ajustes y despliegue progresivo"];

export default function PrestamoEquipoPage() {
    return (
        <div className="w-full space-y-6">
            <div className="flex justify-between items-center">
                <h1 className="text-3xl font-bold">Propuesta: App para Préstamo de Equipos Tecnológicos</h1>
                <Button asChild variant="outline">
                    <Link href="/presentacion">
                        <ArrowLeft className="mr-2 h-4 w-4" /> Volver
                    </Link>
                </Button>
            </div>

            <Card>
                <CardHeader className="flex flex-row items-center gap-4">
                    <Target className="h-8 w-8 text-primary" />
                    <div>
                        <CardTitle>Objetivo General</CardTitle>
                        <CardDescription>Modernizar el proceso de préstamo de equipos tecnológicos mediante una aplicación institucional que permita gestionar solicitudes, seguimientos, entregas y devoluciones de forma ágil, segura y trazable.</CardDescription>
                    </div>
                </CardHeader>
            </Card>
            
            <Card>
                <CardHeader>
                    <CardTitle>🧩 Justificación</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2 text-muted-foreground">
                    <p>- El procedimiento actual se basa en formatos físicos y validaciones manuales.</p>
                    <p>- La trazabilidad depende de correos y registros dispersos.</p>
                    <p>- La experiencia del usuario puede mejorar con automatización, notificaciones y seguimiento en tiempo real.</p>
                    <p>- La app se alinea con el procedimiento <strong>PRO-TIC-01</strong> y el formato oficial de préstamo.</p>
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle>🖥️ Características de la App</CardTitle>
                </CardHeader>
                <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {characteristics.map(char => <FeatureCard key={char.title} {...char} />)}
                </CardContent>
            </Card>
            
             <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <Card>
                    <CardHeader>
                        <CardTitle>🎨 Diseño y Experiencia</CardTitle>
                    </CardHeader>
                    <CardContent className="flex flex-wrap gap-2">
                        {designFeatures.map(feat => <Badge key={feat} variant="secondary" className="text-sm">{feat}</Badge>)}
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader>
                        <CardTitle>📈 Beneficios Esperados</CardTitle>
                    </CardHeader>
                    <CardContent className="flex flex-wrap gap-2">
                        {benefits.map(ben => <Badge key={ben} variant="secondary" className="text-sm">{ben}</Badge>)}
                    </CardContent>
                </Card>
            </div>
            
             <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <Card>
                    <CardHeader>
                        <CardTitle>🛠️ Tecnología Sugerida</CardTitle>
                    </CardHeader>
                    <CardContent className="flex flex-wrap gap-2">
                        {techStack.map(tech => <Badge key={tech} variant="outline">{tech}</Badge>)}
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader>
                        <CardTitle>📌 Próximos Pasos Sugeridos</CardTitle>
                    </CardHeader>
                    <CardContent className="flex flex-wrap gap-2">
                        {nextSteps.map(step => <Badge key={step} variant="outline">{step}</Badge>)}
                    </CardContent>
                </Card>
            </div>

            <Card className="bg-primary/10 border-primary/20">
                <CardHeader>
                    <CardTitle>💬 Cierre Motivacional</CardTitle>
                    <CardDescription>
                        “Transformar la gestión de equipos es más que digitalizar: es fortalecer la confianza, la trazabilidad y el servicio. Esta app es una herramienta para que todos hagamos parte de la solución.”
                    </CardDescription>
                </CardHeader>
            </Card>
        </div>
    );
}
