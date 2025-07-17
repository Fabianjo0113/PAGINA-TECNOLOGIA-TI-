"use client";

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Award } from 'lucide-react';
import { Button } from "@/components/ui/button";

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

export function CourseProgressIndicator() {
    // In a real app, 'completed' status would come from a database per user.
    const allModules = lessons.flatMap(l => l.modules);
    const completedCount = allModules.filter(m => m.completed).length;
    const totalCount = allModules.length;
    const progress = totalCount > 0 ? (completedCount / totalCount) * 100 : 0;

    return (
        <Card className="mt-8">
            <CardHeader>
                <CardTitle>Progreso del Curso</CardTitle>
                <CardDescription>
                    Has completado {completedCount} de {totalCount} lecciones.
                </CardDescription>
            </CardHeader>
            <CardContent>
                <Progress value={progress} className="w-full" />
                <div className="text-center mt-4">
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
            </CardContent>
        </Card>
    );
}
