"use client";

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, BookOpen, Star, Zap, type LucideIcon, Target } from 'lucide-react';
import { CourseProgressIndicator } from "@/components/course-progress-indicator";
import { LessonCompletionButton } from "@/components/lesson-completion-button";

// 1. Define aquí los pasos de tu tutorial.
// Puedes cambiar el ícono, título, descripción y la imagen.
const steps = [
    {
        icon: BookOpen, // Cambia el ícono si lo deseas (importado de lucide-react)
        title: "Paso 1: Título del Paso",
        description: "Aquí va la descripción detallada de lo que el usuario debe hacer en este primer paso.",
        imageSrc: "https://picsum.photos/seed/step1/800/500", // Usa picsum.photos para prototipar
        imageAlt: "Descripción de la imagen para accesibilidad.",
        aiHint: "keyword for image" // Ayuda para la IA si se reemplaza la imagen
    },
    {
        icon: Star,
        title: "Paso 2: Siguiente Acción",
        description: "Continúa con la explicación del siguiente paso del proceso.",
        imageSrc: "https://picsum.photos/seed/step2/800/500",
        imageAlt: "Descripción de la segunda imagen.",
        aiHint: "another keyword"
    },
    {
        icon: Zap,
        title: "Paso 3: Finalización",
        description: "Explica cómo concluir el proceso y qué resultados esperar.",
        imageSrc: "https://picsum.photos/seed/step3/800/500",
        imageAlt: "Descripción de la imagen final.",
        aiHint: "final keyword"
    },
    {
        icon: Target,
        title: "Paso 4: Nuevo Paso Agregado",
        description: "Esta es la descripción para el nuevo paso que acabamos de agregar como ejemplo. ¡Puedes crear tantos como necesites!",
        imageSrc: "https://picsum.photos/seed/step4/800/500",
        imageAlt: "Descripción de la nueva imagen.",
        aiHint: "new step"
    }
];

export default function PlantillaTutorialPage() {
    return (
        <div className="w-full space-y-8">
            <div className="flex justify-between items-center">
                {/* 2. Cambia el título principal del tutorial */}
                <h1 className="text-3xl font-bold">Plantilla: Título del Tutorial</h1>
                <Button asChild variant="outline">
                    <Link href="/tutoriales">
                        <ArrowLeft className="mr-2 h-4 w-4" /> Volver a Tutoriales
                    </Link>
                </Button>
            </div>

            <Card>
                <CardHeader>
                    {/* 3. Edita el título y la descripción en la cabecera de la tarjeta */}
                    <CardTitle>Guía de Plantilla</CardTitle>
                    <CardDescription>
                        Este es un ejemplo de cómo estructurar un tutorial. Sigue estos pasos para crear tu propia guía.
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-8">
                    {steps.map((step, index) => (
                        <div key={index} className="flex flex-col md:flex-row items-start gap-6 p-4 border rounded-lg bg-muted/20">
                            <div className="flex-shrink-0 bg-primary/10 text-primary rounded-full p-3 mt-1">
                                <step.icon className="h-6 w-6" />
                            </div>
                            <div className="flex-1 space-y-2">
                                <h3 className="text-xl font-semibold">{step.title}</h3>
                                <p className="text-muted-foreground">{step.description}</p>
                            </div>
                            <div className="flex-shrink-0 w-full md:w-1/3 mt-4 md:mt-0">
                                <Image
                                    src={step.imageSrc}
                                    alt={step.imageAlt}
                                    width={800}
                                    height={500}
                                    className="rounded-lg shadow-md border object-cover w-full"
                                    data-ai-hint={step.aiHint}
                                />
                            </div>
                        </div>
                    ))}
                </CardContent>
            </Card>
        </div>
    );
}
