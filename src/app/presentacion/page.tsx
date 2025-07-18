
"use client";

import { useEffect, useState } from 'react';
import mermaid from 'mermaid';
import Image from 'next/image';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { CheckCircle, Users, ClipboardList, Workflow, FileText, Bot, Youtube, HardDrive, Cpu, Archive } from 'lucide-react';
import Link from 'next/link';

mermaid.initialize({
  startOnLoad: false,
  theme: 'base',
  themeVariables: {
    background: '#ffffff',
    primaryColor: '#F8F9FA', 
    primaryTextColor: '#1C2B3A', 
    primaryBorderColor: '#DEE2E6', 
    lineColor: '#3B82F6', 
    textColor: '#030712', 
    fontSize: '14px',
    clusterBkg: '#FFFFFF', 
    clusterBorder: '#DEE2E6', 
  }
});


export default function GeneralPresentationPage() {

    return (
        <div className="w-full space-y-6">
            <header className="space-y-1">
                <h1 className="text-3xl font-bold tracking-tight">Presentación General del Portal TI</h1>
                <p className="text-muted-foreground">Una visión completa de las funcionalidades y capacidades del sistema de gestión de TI.</p>
            </header>

            <Tabs defaultValue="general">
                <TabsList className="grid w-full grid-cols-2 sm:grid-cols-3 md:grid-cols-4">
                    <TabsTrigger value="general">Visión General</TabsTrigger>
                    <TabsTrigger value="inventario">Inventario Central</TabsTrigger>
                    <TabsTrigger value="conocimiento">Base de Conocimiento</TabsTrigger>
                    <TabsTrigger value="tecnologia">Tecnología y Arquitectura</TabsTrigger>
                </TabsList>
                
                <TabsContent value="general">
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2"><Users className="text-primary"/><span>Descripción del Portal</span></CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4 text-base">
                            <p>El Portal de TI de Mutual Ser es una solución integral diseñada para modernizar y centralizar las operaciones del departamento de Tecnología de la Información. La plataforma unifica la gestión de activos, la documentación de procesos de soporte, la gestión de conocimiento y más, en un único ecosistema digital.</p>
                            
                            <h3 className="font-semibold text-lg pt-2">Módulos Principales:</h3>
                            <ul className="list-disc space-y-2 pl-5">
                                <li><span className="font-semibold">Gestión de Actas:</span> Estandariza la creación y archivo de actas de mantenimiento, entrega y retiro de equipos.</li>
                                <li><span className="font-semibold">Inventario de Activos:</span> Ofrece un control total sobre el parque tecnológico, desde computadores hasta periféricos.</li>
                                <li><span className="font-semibold">Remisiones:</span> Facilita la documentación y seguimiento del traslado de equipos entre sedes.</li>
                                <li><span className="font-semibold">Base de Conocimiento con IA:</span> Provee un asistente virtual que responde preguntas basadas en la documentación técnica oficial.</li>
                                <li><span className="font-semibold">Presentación para Auxiliares:</span> Un módulo específico que detalla el flujo de trabajo para el personal de soporte. <Link href="/presentacion/auxiliares" className="text-primary underline">Ver presentación</Link>.</li>
                            </ul>
                        </CardContent>
                    </Card>
                </TabsContent>

                <TabsContent value="inventario">
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2"><Archive className="text-primary"/><span>Módulo de Inventario</span></CardTitle>
                            <CardDescription>Control total sobre los activos de TI de la organización.</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                             <p>El módulo de inventario es la espina dorsal del control de activos. Permite un registro detallado de todos los equipos y dispositivos. Los auxiliares pueden buscar, actualizar, y lo más importante, iniciar un proceso de mantenimiento directamente desde un registro de inventario, precargando automáticamente toda la información del equipo en el acta.</p>
                             
                             <div className="border-2 border-dashed rounded-lg p-4 bg-gray-50">
                                <h3 className="text-center font-semibold mb-4">Ejemplo de Tabla de Inventario</h3>
                                 <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>Nombre Equipo</TableHead>
                                            <TableHead>No. Serie</TableHead>
                                            <TableHead>Responsable</TableHead>
                                            <TableHead>Ubicación</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        <TableRow><TableCell>DELL OPTIPLEX 7090</TableCell><TableCell>S1A2B3C</TableCell><TableCell>Ana García</TableCell><TableCell>Piso 3, Contabilidad</TableCell></TableRow>
                                        <TableRow><TableCell>HP PROBOOK 440 G8</TableCell><TableCell>X4Y5Z6A</TableCell><TableCell>Carlos Ruiz</TableCell><TableCell>Oficina Gerencia</TableCell></TableRow>
                                    </TableBody>
                                </Table>
                            </div>
                        </CardContent>
                    </Card>
                </TabsContent>
                
                <TabsContent value="conocimiento">
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2"><Bot className="text-primary"/><span>Base de Conocimiento con IA</span></CardTitle>
                            <CardDescription>Un asistente inteligente para resolver dudas técnicas.</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <p>Para agilizar la resolución de problemas comunes, el portal incluye un asistente de chat impulsado por Inteligencia Artificial. Este bot está entrenado con la documentación técnica oficial y puede responder preguntas sobre procedimientos como la configuración de VPNs, uso de software, y más.</p>
                             <div className="border-2 border-dashed rounded-lg p-4 bg-gray-50 flex justify-center">
                                 <div className="w-full max-w-sm bg-white rounded-lg shadow-lg border p-2">
                                     <div className="flex items-center gap-2 mb-2">
                                        <Bot className="text-primary"/>
                                        <p className="text-sm font-semibold">Asistente Virtual</p>
                                     </div>
                                     <div className="text-xs bg-muted p-2 rounded-md">¡Hola! Soy tu asistente de base de conocimiento. ¿Cómo puedo ayudarte?</div>
                                 </div>
                            </div>
                        </CardContent>
                    </Card>
                </TabsContent>

                <TabsContent value="tecnologia">
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2"><HardDrive className="text-primary"/><span>Tecnología y Arquitectura</span></CardTitle>
                            <CardDescription>Información técnica sobre el stack tecnológico del proyecto.</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-6">
                            <div>
                                <h3 className="font-semibold text-lg mb-2">Stack Tecnológico</h3>
                                <p>El portal está construido utilizando un stack de tecnologías moderno y robusto, aprovechando el ecosistema de Google Cloud y Firebase.</p>
                                <ul className="list-disc space-y-2 pl-5 mt-2">
                                    <li><strong>Entorno de Desarrollo:</strong> Firebase Studio con asistencia de IA de Google (Gemini).</li>
                                    <li><strong>Framework Frontend:</strong> Next.js (React).</li>
                                    <li><strong>Base de Datos:</strong> Cloud Firestore (NoSQL, en tiempo real).</li>
                                    <li><strong>Almacenamiento de Archivos:</strong> Firebase Storage para PDFs e imágenes.</li>
                                    <li><strong>Autenticación:</strong> Firebase Authentication.</li>
                                    <li><strong>Funcionalidades de IA:</strong> Google AI Platform con Genkit.</li>
                                </ul>
                            </div>
                        </CardContent>
                    </Card>
                </TabsContent>

            </Tabs>
        </div>
    );
}
