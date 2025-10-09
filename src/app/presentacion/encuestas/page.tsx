"use client";

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { ArrowLeft, Workflow, CheckCircle, BarChart, Settings, AlertTriangle, Cloud, FileQuestion } from 'lucide-react';
import { Progress } from '@/components/ui/progress';

export default function EncuestasPresentationPage() {
    return (
        <div className="w-full space-y-6">
            <div className="flex justify-between items-center">
                <h1 className="text-3xl font-bold">Informe: Módulo de Encuestas de Satisfacción</h1>
                <Button asChild variant="outline">
                    <Link href="/presentacion">
                        <ArrowLeft className="mr-2 h-4 w-4" /> Volver
                    </Link>
                </Button>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2"><FileQuestion className="text-primary"/><span>Justificación y Alcance</span></CardTitle>
                    <CardDescription>Este módulo permite medir la satisfacción de los usuarios con respecto a los servicios de TI, obteniendo feedback valioso para la mejora continua.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4 text-muted-foreground">
                    <p>La retroalimentación directa del usuario es fundamental para entender la calidad del servicio percibida. Este módulo reemplaza las encuestas manuales y esporádicas por un sistema integrado y automatizado que se activa al finalizar un proceso clave (como un mantenimiento), garantizando la recolección de datos frescos y contextuales.</p>
                </CardContent>
            </Card>

            <Card>
                 <CardHeader>
                    <CardTitle className="flex items-center gap-2"><Settings className="text-primary"/><span>Componentes y Funcionalidades</span></CardTitle>
                </CardHeader>
                <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="flex items-start gap-3 p-3 rounded-lg bg-muted/50">
                        <FileQuestion className="h-5 w-5 text-primary mt-1"/>
                        <div>
                            <h4 className="font-semibold">Formulario de Encuesta</h4>
                            <p className="text-sm text-muted-foreground">Un formulario sencillo y directo vinculado a un acta de mantenimiento, que evalúa la resolución, tiempo de respuesta y calidad del servicio.</p>
                        </div>
                    </div>
                     <div className="flex items-start gap-3 p-3 rounded-lg bg-muted/50">
                        <BarChart className="h-5 w-5 text-primary mt-1"/>
                        <div>
                            <h4 className="font-semibold">Dashboard de Resultados</h4>
                            <p className="text-sm text-muted-foreground">Una vista administrativa que resume las métricas clave: calificación promedio, tasa de resolución y tiempo de respuesta, con una tabla detallada de todas las respuestas.</p>
                        </div>
                    </div>
                </CardContent>
            </Card>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <Card>
                    <CardHeader>
                        <CardTitle>Estado y Avance</CardTitle>
                        <CardDescription>Progreso: 100% Funcional</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <Progress value={100} className="w-full" indicatorClassName="bg-green-500" />
                        <ul className="mt-4 space-y-2 text-sm">
                            <li className="flex items-center gap-2"><CheckCircle className="h-4 w-4 text-green-500"/>Creación y gestión de preguntas para la encuesta.</li>
                            <li className="flex items-center gap-2"><CheckCircle className="h-4 w-4 text-green-500"/>Formulario de encuesta vinculado a actas.</li>
                            <li className="flex items-center gap-2"><CheckCircle className="h-4 w-4 text-green-500"/>Visualización de resultados y estadísticas.</li>
                            <li className="flex items-center gap-2"><CheckCircle className="h-4 w-4 text-green-500"/>Gestión de usuarios que pueden responder.</li>
                        </ul>
                    </CardContent>
                </Card>
                 <Card>
                    <CardHeader>
                        <CardTitle>Proyección Futura y Faltantes</CardTitle>
                        <CardDescription>Mejoras planificadas para el módulo.</CardDescription>
                    </CardHeader>
                     <CardContent className="space-y-4">
                         <div className="flex items-start gap-3">
                            <AlertTriangle className="h-5 w-5 text-yellow-500 mt-1 flex-shrink-0"/>
                            <div>
                                <h4 className="font-semibold">Faltantes Actuales</h4>
                                <ul className="list-disc pl-5 text-sm text-muted-foreground">
                                    <li>Actualmente no hay faltantes críticos. El módulo es funcional.</li>
                                </ul>
                            </div>
                        </div>
                         <div className="flex items-start gap-3">
                            <Cloud className="h-5 w-5 text-blue-500 mt-1 flex-shrink-0"/>
                            <div>
                                <h4 className="font-semibold">Proyección Futura</h4>
                                 <ul className="list-disc pl-5 text-sm text-muted-foreground">
                                    <li>Crear diferentes tipos de encuestas para otros servicios (ej: instalación de software).</li>
                                    <li>Exportar resultados de encuestas a formato CSV o Excel.</li>
                                    <li>Generar informes históricos para comparar la satisfacción a lo largo del tiempo.</li>
                                </ul>
                            </div>
                        </div>
                     </CardContent>
                </Card>
            </div>
        </div>
    );
}
