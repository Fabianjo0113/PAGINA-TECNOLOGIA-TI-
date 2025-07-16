
"use client";

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { CheckCircle, Lock, BookOpen } from 'lucide-react';
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";

const lessons = [
    { 
        topic: "Introducción y Conceptos Clave",
        modules: [
            { title: "Ingreso al dominio corporativo", completed: false, href: "/curso-induccion/dominio" },
            { title: "Cambio de contraseña", completed: false, href: "/curso-induccion/contrasena" },
            { title: "Uso del centro de servicios: Jira", completed: false, href: "/curso-induccion/jira" },
            { title: "Acceso y uso de TeamViewer", completed: false, href: "/curso-induccion/teamviewer" },
            { title: "Importancia de la personalización de marca", completed: false, href: "/curso-induccion/marca" },
        ]
    },
    {
        topic: "Herramientas Ofimáticas: OneDrive",
        modules: [
            { title: "Conceptos básicos de OneDrive", completed: false, href: "/curso-induccion/onedrive/conceptos" },
            { title: "Configuración de cuenta en distintas plataformas", completed: false, href: "/curso-induccion/onedrive/configuracion" },
            { title: "Uso de la aplicación móvil", completed: false, href: "/curso-induccion/onedrive/movil" },
        ]
    },
    {
        topic: "Herramientas Ofimáticas: Microsoft 365 / Outlook",
        modules: [
            { title: "Agregar una cuenta de correo electrónico a Outlook", completed: false, href: "/curso-induccion/outlook/agregar-cuenta" },
            { title: "Crear, enviar y responder correos", completed: false, href: "/curso-induccion/outlook/correos" },
            { title: "Enviar y recibir archivos adjuntos", completed: false, href: "/curso-induccion/outlook/adjuntos" },
            { title: "Recuperar un correo electrónico", completed: false, href: "/curso-induccion/outlook/recuperar" },
            { title: "Crear una firma de correo electrónico", completed: false, href: "/curso-induccion/outlook/firma" },
        ]
    }
];

export default function InductionCoursePage() {
    // En el futuro, el estado de 'completed' vendrá de la base de datos por usuario.
    const progress = 0; // Calculado como (lecciones_completadas / total_lecciones) * 100

    return (
        <div className="w-full space-y-8">
            <header className="space-y-2">
                <h1 className="text-4xl font-bold tracking-tight text-primary">Curso de Inducción para Nuevos Usuarios</h1>
                <p className="text-lg text-muted-foreground">Bienvenido/a. Este curso te guiará a través de las herramientas y procesos esenciales de nuestra organización.</p>
            </header>

            <Card>
                <CardHeader>
                    <CardTitle>Progreso del Curso</CardTitle>
                    {/* Aquí podríamos agregar una barra de progreso en el futuro */}
                </CardHeader>
                <CardContent>
                    <Accordion type="single" collapsible className="w-full" defaultValue="item-0">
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
                                            <li key={module.title} className="pl-4">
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
                                                        <Button variant="ghost" size="sm">Iniciar</Button>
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
                <Button size="lg" disabled>
                    Generar Certificado (Bloqueado)
                </Button>
                <p className="text-sm text-muted-foreground mt-2">Completa todas las lecciones y aprueba los quizzes para desbloquear tu certificado.</p>
            </div>
        </div>
    );
}
