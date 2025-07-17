
"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { CheckCircle, Lock, BookOpen, Award } from 'lucide-react';
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Progress } from "@/components/ui/progress";

const lessons = [
    { 
        topic: "Introducción y Conceptos Clave",
        modules: [
            { id: 'dominio', title: "Ingreso al dominio corporativo", completed: true, href: "/curso-induccion/dominio" },
            { id: 'contrasena', title: "Cambio de contraseña", completed: true, href: "/curso-induccion/contrasena" },
            { id: 'jira', title: "Uso del centro de servicios: Jira", completed: false, href: "/curso-induccion/jira" },
            { id: 'teamviewer', title: "Acceso y uso de TeamViewer", completed: false, href: "/curso-induccion/teamviewer" },
            { id: 'marca', title: "Importancia de la personalización de marca", completed: false, href: "/curso-induccion/marca" },
        ]
    },
    {
        topic: "Herramientas Ofimáticas: OneDrive",
        modules: [
            { id: 'onedrive-conceptos', title: "Conceptos básicos de OneDrive", completed: false, href: "/curso-induccion/onedrive/conceptos" },
            { id: 'onedrive-config', title: "Configuración de cuenta en distintas plataformas", completed: false, href: "/curso-induccion/onedrive/configuracion" },
            { id: 'onedrive-movil', title: "Uso de la aplicación móvil", completed: false, href: "/curso-induccion/onedrive/movil" },
        ]
    },
    {
        topic: "Herramientas Ofimáticas: Microsoft 365 / Outlook",
        modules: [
            { id: 'outlook-agregar', title: "Agregar una cuenta de correo electrónico a Outlook", completed: false, href: "/curso-induccion/outlook/agregar-cuenta" },
            { id: 'outlook-correos', title: "Crear, enviar y responder correos", completed: false, href: "/curso-induccion/outlook/correos" },
            { id: 'outlook-adjuntos', title: "Enviar y recibir archivos adjuntos", completed: false, href: "/curso-induccion/outlook/adjuntos" },
            { id: 'outlook-recuperar', title: "Recuperar un correo electrónico", completed: false, href: "/curso-induccion/outlook/recuperar" },
            { id: 'outlook-firma', title: "Crear una firma de correo electrónico", completed: false, href: "/curso-induccion/outlook/firma" },
        ]
    }
];

export default function InductionCoursePage() {
    // En el futuro, el estado de 'completed' vendrá de la base de datos por usuario.
    const allModules = lessons.flatMap(l => l.modules);
    const completedCount = allModules.filter(m => m.completed).length;
    const totalCount = allModules.length;
    const progress = totalCount > 0 ? (completedCount / totalCount) * 100 : 0;

    return (
        <div className="w-full space-y-8">
            <header className="space-y-2">
                <h1 className="text-4xl font-bold tracking-tight text-primary">Curso de Inducción para Nuevos Usuarios</h1>
                <p className="text-lg text-muted-foreground">Bienvenido/a. Este curso te guiará a través de las herramientas y procesos esenciales de nuestra organización.</p>
            </header>

            <Card>
                <CardHeader>
                    <CardTitle>Progreso del Curso</CardTitle>
                    <CardDescription>
                        Has completado {completedCount} de {totalCount} lecciones.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <Progress value={progress} className="w-full" />
                    <Accordion type="single" collapsible className="w-full mt-4" defaultValue="item-0">
                        {lessons.map((lesson, index) => (
                            <AccordionItem value={`item-${index}`} key={lesson.topic}>
                                <AccordionTrigger className="text-lg font-semibold hover:no-underline">
                                    <div className="flex items-center gap-3">
                                        <BookOpen className="h-6 w-6 text-primary" />
                                        <span>{lesson.topic}</span>
                                    </div>
                                </AccordionTrigger>
                                <AccordionContent>
                                    <ul className="space-y-3 pl-6 border-l-2 border-primary/20 ml-3">
                                        {lesson.modules.map(module => (
                                            <li key={module.id} className="pl-4">
                                                <Link href={module.href}>
                                                    <div className="group flex justify-between items-center p-3 rounded-lg hover:bg-muted transition-colors cursor-pointer">
                                                        <div className="flex items-center gap-3">
                                                            {module.completed ? (
                                                                <CheckCircle className="h-5 w-5 text-green-500" />
                                                            ) : (
                                                                <Lock className="h-5 w-5 text-muted-foreground" />
                                                            )}
                                                            <span className="font-medium text-foreground group-hover:text-primary">{module.title}</span>
                                                        </div>
                                                        <Button variant="ghost" size="sm">
                                                            {module.completed ? 'Repasar' : 'Iniciar'}
                                                        </Button>
                                                    </div>
                                                </Link>
                                            </li>
                                        ))}
                                    </ul>
                                </AccordionContent>
                            </AccordionItem>
                        ))}
                    </Accordion>
                </CardContent>
            </Card>

             <div className="text-center">
                <Button size="lg" disabled={progress < 100}>
                    <Award className="mr-2 h-5 w-5"/>
                    Generar Certificado
                </Button>
                <p className="text-sm text-muted-foreground mt-2">
                    {progress < 100 
                        ? `Completa todas las lecciones (${Math.round(progress)}% completado) para desbloquear tu certificado.`
                        : "¡Felicidades! Has completado el curso."
                    }
                </p>
            </div>
        </div>
    );
}
