"use client";

import { useEffect, useState, useRef } from 'react';
import mermaid from 'mermaid';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { ArrowLeft, Target, Puzzle, Paintbrush, TrendingUp, Cpu, Milestone, MessagesSquare, type LucideIcon, BarChart, CheckCircle } from 'lucide-react';
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from '@/components/ui/skeleton';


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

const nextSteps = ["Validación de la propuesta por parte del equipo directivo", "Diseño funcional y técnico con desarrolladores", "Prueba piloto en una sede o área específica", "Ajustes y despliegue progresivo"];

export default function PrestamoEquipoPage() {
    return (
        <div className="w-full space-y-6">
            <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
              <div className="space-y-1">
                  <h1 className="text-2xl font-bold tracking-tight">Presentación: Módulo de Préstamo de Equipos</h1>
                  <p className="text-muted-foreground">Propuesta para la gestión de solicitudes, aprobaciones y seguimiento de equipos.</p>
              </div>
              <Button asChild variant="outline">
                  <Link href="/presentacion">
                    <ArrowLeft className="mr-2 h-4 w-4" /> Volver a Presentaciones
                  </Link>
                </Button>
            </header>


            <Card>
                <CardHeader className="flex flex-row items-center gap-4">
                    <Target className="h-8 w-8 text-primary flex-shrink-0" />
                    <div>
                        <CardTitle>Justificación y Alcance</CardTitle>
                        <CardDescription>Modernizar el proceso de préstamo de equipos tecnológicos mediante una aplicación institucional que permita gestionar solicitudes, seguimientos, entregas y devoluciones de forma ágil, segura y trazable.</CardDescription>
                    </div>
                </CardHeader>
                 <CardContent className="text-muted-foreground">
                    <p>El procedimiento actual, basado en formatos físicos y registros dispersos en correos, dificulta la trazabilidad y consume tiempo valioso. Esta aplicación centraliza todo el ciclo de vida del préstamo, alineándose con el procedimiento <strong>PRO-TIC-01</strong>, y mejorando la experiencia del usuario con notificaciones y seguimiento en tiempo real.</p>
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2"><Paintbrush /><span>Características y Funcionalidades</span></CardTitle>
                </CardHeader>
                <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {characteristics.map(char => <FeatureCard key={char.title} {...char} />)}
                </CardContent>
            </Card>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                 <Card>
                    <CardHeader>
                        <CardTitle>Estado y Avance</CardTitle>
                         <CardDescription>Progreso: 85% Funcional</CardDescription>
                    </CardHeader>
                    <CardContent>
                         <Progress value={85} className="w-full" indicatorClassName="bg-blue-500" />
                        <ul className="mt-4 space-y-2 text-sm text-muted-foreground">
                            <li className="flex items-center gap-2"><CheckCircle className="h-4 w-4 text-green-500"/>Formulario de solicitud de préstamo.</li>
                            <li className="flex items-center gap-2"><CheckCircle className="h-4 w-4 text-green-500"/>Flujo de aprobación para administradores.</li>
                            <li className="flex items-center gap-2"><CheckCircle className="h-4 w-4 text-green-500"/>Seguimiento de estados (Pendiente, Aprobado, Entregado, Devuelto).</li>
                             <li className="flex items-center gap-2"><CheckCircle className="h-4 w-4 text-green-500"/>Generación de PDF para la solicitud.</li>
                        </ul>
                    </CardContent>
                </Card>
                 <Card>
                    <CardHeader>
                        <CardTitle>Proyección Futura y Faltantes</CardTitle>
                        <CardDescription>Funcionalidades pendientes y mejoras a futuro.</CardDescription>
                    </CardHeader>
                     <CardContent className="space-y-4">
                         <div className="flex items-start gap-3">
                            <div className="bg-yellow-100 p-2 rounded-full mt-1"><BarChart className="h-4 w-4 text-yellow-600"/></div>
                            <div>
                                <h4 className="font-semibold">Faltantes Actuales</h4>
                                <ul className="list-disc pl-5 text-sm text-muted-foreground">
                                    <li>Notificaciones automáticas por correo electrónico.</li>
                                    <li>Integración de calendario para visualizar fechas de devolución.</li>
                                    <li>Panel de gestión para líderes de proceso (aprobación delegada).</li>
                                </ul>
                            </div>
                        </div>
                         <div className="flex items-start gap-3">
                             <div className="bg-blue-100 p-2 rounded-full mt-1"><TrendingUp className="h-4 w-4 text-blue-600"/></div>
                            <div>
                                <h4 className="font-semibold">Proyección Futura</h4>
                                 <ul className="list-disc pl-5 text-sm text-muted-foreground">
                                    <li>Sistema de código QR para agilizar entregas y devoluciones.</li>
                                    <li>Reportes sobre uso de equipos y tiempos de préstamo.</li>
                                    <li>Integración con el módulo de inventario para una gestión de stock en tiempo real.</li>
                                </ul>
                            </div>
                        </div>
                     </CardContent>
                </Card>
            </div>
        </div>
    );
}
