"use client";

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { ArrowLeft, Workflow, BookOpen, Database, ShoppingCart, Settings, CheckCircle, Component, FileText, Zap, Bot, ShieldCheck } from 'lucide-react';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { PageHeader } from "@/components/page-header";
import { useEffect, useRef, useState } from "react";
import { Skeleton } from "@/components/ui/skeleton";

export default function VisionYRoadmapPage() {
    return (
        <div className="w-full space-y-6">
            <PageHeader 
                title="Visión y Roadmap del Proyecto"
                description="Evolucionando de un sistema reactivo a un ecosistema proactivo e inteligente para la gestión de operaciones de TI."
            />

            <Accordion type="multiple" defaultValue={['item-0', 'item-1']} className="w-full space-y-4">
                <AccordionItem value="item-0">
                    <AccordionTrigger className="text-xl font-semibold bg-muted px-4 rounded-lg">
                        Visión Futura: El Módulo de Tareas Inteligente
                    </AccordionTrigger>
                    <AccordionContent className="pt-4">
                        <Card>
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2"><Zap className="text-primary"/><span>De Reactivo a Proactivo</span></CardTitle>
                            </CardHeader>
                            <CardContent>
                                <p>El portal actual ha sentado las bases para la digitalización. El siguiente salto cualitativo es transformar la gestión de mantenimiento en un proceso **proactivo y automatizado**. El **Módulo de Tareas Inteligentes** será el motor de esta transformación, anticipando necesidades, optimizando recursos y reduciendo drásticamente la carga de trabajo manual.</p>
                            </CardContent>
                        </Card>
                    </AccordionContent>
                </AccordionItem>

                 <AccordionItem value="item-1">
                    <AccordionTrigger className="text-xl font-semibold bg-muted px-4 rounded-lg">Arquitectura y Componentes Clave</AccordionTrigger>
                    <AccordionContent className="pt-4 space-y-4">
                        <Card>
                            <CardHeader><CardTitle className="flex items-center gap-2"><Workflow className="text-primary"/><span>Diagrama del Flujo Proactivo</span></CardTitle></CardHeader>
                            <CardContent className="flex justify-center items-center p-6 bg-gray-50 rounded-b-lg">
                                <Skeleton className="h-[400px] w-full" />
                            </CardContent>
                        </Card>
                        <Card>
                            <CardHeader><CardTitle className="flex items-center gap-2"><Component className="text-primary"/><span>Componentes Principales</span></CardTitle></CardHeader>
                            <CardContent className="space-y-4">
                                <div>
                                    <h4 className="font-semibold flex items-center gap-2"><Bot className="h-5 w-5" />Generador Automático de Tareas</h4>
                                    <p className="text-sm text-muted-foreground ml-7">Un servicio en segundo plano que monitorea la base de datos de inventario y crea tareas automáticamente basándose en reglas de negocio predefinidas (ej: >180 días sin mantenimiento, estado "En Falla").</p>
                                </div>
                                 <div>
                                    <h4 className="font-semibold flex items-center gap-2"><ShieldCheck className="h-5 w-5" />Priorización con IA</h4>
                                    <p className="text-sm text-muted-foreground ml-7">Un flujo de Genkit que recibe la tarea generada y, mediante un prompt estructurado, analiza la criticidad del equipo y la urgencia para asignar una prioridad (Baja, Media, Alta) y sugerir un técnico.</p>
                                </div>
                                 <div>
                                    <h4 className="font-semibold flex items-center gap-2"><FileText className="h-5 w-5" />Integración de Módulos</h4>
                                    <p className="text-sm text-muted-foreground ml-7">Las tareas generadas tendrán acciones contextuales para "Crear Borrador de Viático" o "Solicitar Repuesto en e-lab", transfiriendo la información relevante de la tarea al módulo correspondiente para minimizar la entrada manual de datos.</p>
                                </div>
                            </CardContent>
                        </Card>
                    </AccordionContent>
                </AccordionItem>
            </Accordion>
        </div>
    );
}
