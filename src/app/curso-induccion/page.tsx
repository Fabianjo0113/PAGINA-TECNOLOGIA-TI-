"use client";

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import Link from 'next/link';
import { BookOpen, CheckCircle, ArrowRight, Lock } from 'lucide-react';
import { CourseProgressIndicator } from '@/components/course-progress-indicator';
import { getUserCourseProgress } from '@/lib/actions/course-progress';
import { useAuth } from '@/hooks/use-auth';
import { cn } from '@/lib/utils';
import { PageHeader } from '@/components/page-header';
import { AppShell } from '@/components/app-shell';

const lessons = [
    { id: 'sistemas', title: 'Sistemas de Información', description: 'Conoce los sistemas clave que utilizamos.' },
    { id: 'dominio', title: 'Unirse al Dominio', description: 'Aprende a conectar tu equipo a la red corporativa.' },
    { id: 'contrasena', title: 'Cambio de Contraseña', description: 'Protocolos para la gestión de tus credenciales.' },
    { id: 'jira', title: 'Uso de Jira Service Management', description: 'Cómo gestionar tickets y solicitudes de soporte.' },
    { id: 'teamviewer', title: 'Uso de TeamViewer', description: 'Guía para el soporte remoto seguro.' },
    { id: 'marca', title: 'Manual de Marca', description: 'Lineamientos de identidad corporativa.' },
    { id: 'onedrive-conceptos', title: 'OneDrive: Conceptos Básicos', description: 'Introducción al almacenamiento en la nube.' },
    { id: 'onedrive-configuracion', title: 'OneDrive: Configuración Inicial', description: 'Pasos para activar y configurar tu cuenta.' },
    { id: 'onedrive-movil', title: 'OneDrive: Acceso Móvil', description: 'Usa tus archivos desde cualquier lugar.' },
    { id: 'outlook-agregar-cuenta', title: 'Outlook: Agregar Cuenta', description: 'Configura tu correo electrónico corporativo.' },
    { id: 'outlook-correos', title: 'Outlook: Envío de Correos', description: 'Mejores prácticas para la comunicación.' },
    { id: 'outlook-adjuntos', title: 'Outlook: Manejo de Adjuntos', description: 'Cómo gestionar archivos adjuntos de gran tamaño.' },
    { id: 'outlook-recuperar', title: 'Outlook: Recuperar Eliminados', description: 'Pasos para recuperar correos eliminados.' },
    { id: 'outlook-firma', title: 'Outlook: Configurar Firma', description: 'Crea tu firma de correo institucional.' },
    { id: 'foro', title: 'Foro de Discusión', description: 'Participa y resuelve dudas con tu equipo.' },
    { id: 'valoracion', title: 'Valoración del Curso', description: 'Tu opinión es importante para nosotros.' },
    { id: 'evaluacion', title: 'Evaluación Final', description: 'Demuestra lo que has aprendido.' },
];

function CursoInduccionPageComponent() {
    const { user } = useAuth();
    const [completedLessons, setCompletedLessons] = useState<string[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (user) {
            getUserCourseProgress(user.uid).then(progress => {
                setCompletedLessons(progress);
                setLoading(false);
            });
        }
    }, [user]);

    const isLessonUnlocked = (index: number): boolean => {
        if (index === 0) return true; // La primera lección siempre está desbloqueada
        const previousLessonId = lessons[index - 1].id;
        return completedLessons.includes(previousLessonId);
    };

    return (
        <div className="space-y-6">
            <PageHeader 
                title="Curso de Inducción para Auxiliares de TI"
                description="Bienvenido al programa de capacitación. Completa todas las lecciones para obtener tu certificado."
            />
            
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 space-y-4">
                    {lessons.map((lesson, index) => {
                        const isCompleted = completedLessons.includes(lesson.id);
                        const isUnlocked = isLessonUnlocked(index);
                        return (
                            <Card key={lesson.id} className={cn("transition-all", !isUnlocked && "bg-muted/50")}>
                                <CardContent className="p-4 flex items-center justify-between">
                                    <div className="flex items-center gap-4">
                                        <div className={cn(
                                            "h-10 w-10 rounded-full flex items-center justify-center text-white",
                                            isCompleted ? "bg-green-500" : isUnlocked ? "bg-primary" : "bg-gray-400"
                                        )}>
                                            {isCompleted ? <CheckCircle className="h-5 w-5"/> : isUnlocked ? <BookOpen className="h-5 w-5"/> : <Lock className="h-5 w-5"/>}
                                        </div>
                                        <div>
                                            <h3 className="font-semibold">{lesson.title}</h3>
                                            <p className="text-sm text-muted-foreground">{lesson.description}</p>
                                        </div>
                                    </div>
                                    <Button asChild variant="outline" size="sm" disabled={!isUnlocked}>
                                        <Link href={isUnlocked ? `/curso-induccion/${lesson.id}` : '#'}>
                                            {isCompleted ? 'Repasar' : 'Iniciar'}
                                            <ArrowRight className="ml-2 h-4 w-4"/>
                                        </Link>
                                    </Button>
                                </CardContent>
                            </Card>
                        )
                    })}
                </div>
                <div className="lg:col-span-1">
                    <CourseProgressIndicator />
                </div>
            </div>
        </div>
    );
}


export default function CursoInduccionPage() {
    return (
        <AppShell>
            <CursoInduccionPageComponent />
        </AppShell>
    );
}
