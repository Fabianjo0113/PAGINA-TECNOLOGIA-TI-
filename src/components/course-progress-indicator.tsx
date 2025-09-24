
"use client";

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Award } from 'lucide-react';
import { Button } from "@/components/ui/button";
import { useEffect, useState } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "@/lib/firebase";
import { getUserCourseProgress } from "@/lib/actions";

const lessons = [
    { id: 'sistemas' },
    { id: 'dominio' },
    { id: 'contrasena' },
    { id: 'jira' },
    { id: 'teamviewer' },
    { id: 'marca' },
    { id: 'onedrive-conceptos' },
    { id: 'onedrive-configuracion' },
    { id: 'onedrive-movil' },
    { id: 'outlook-agregar-cuenta' },
    { id: 'outlook-correos' },
    { id: 'outlook-adjuntos' },
    { id: 'outlook-recuperar' },
    { id: 'outlook-firma' },
    { id: 'foro' },
    { id: 'valoracion' },
    { id: 'evaluacion' },
];

export function CourseProgressIndicator() {
    const [completedLessons, setCompletedLessons] = useState<string[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, async (user) => {
            if (user) {
                const progress = await getUserCourseProgress(user.uid);
                setCompletedLessons(progress);
            }
            setLoading(false);
        });
        return () => unsubscribe();
    }, []);

    const totalCount = lessons.length;
    const completedCount = completedLessons.length;
    const progress = totalCount > 0 ? (completedCount / totalCount) * 100 : 0;
    const isEvaluationCompleted = completedLessons.includes('evaluacion');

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
                    <Button size="lg" disabled={!isEvaluationCompleted}>
                        <Award className="mr-2 h-5 w-5"/>
                        Generar Certificado
                    </Button>
                    <p className="text-sm text-muted-foreground mt-2">
                        {!isEvaluationCompleted
                            ? `Completa todas las lecciones y la evaluación final (${Math.round(progress)}% completado) para desbloquear tu certificado.`
                            : "¡Felicidades! Has completado el curso."
                        }
                    </p>
                </div>
            </CardContent>
        </Card>
    );
}
