
"use client";

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { ArrowLeft, MousePointerClick, Palette, Sun } from 'lucide-react';
import Image from "next/image";

const steps = [
    {
        icon: MousePointerClick,
        title: "Paso 1: Acceder a Personalización",
        description: "Haz clic derecho en cualquier espacio vacío del escritorio y, en el menú que aparece, selecciona la opción 'Personalizar'.",
        imageSrc: "https://placehold.co/800x500.png",
        imageAlt: "Menú contextual del escritorio de Windows.",
        aiHint: "windows desktop menu"
    },
    {
        icon: Palette,
        title: "Paso 2: Ir a la sección de Colores",
        description: "En la ventana de Configuración que se abre, busca y haz clic en la sección 'Colores' en el menú de la izquierda.",
        imageSrc: "https://placehold.co/800x500.png",
        imageAlt: "Ventana de configuración de personalización.",
        aiHint: "windows personalization settings"
    },
    {
        icon: Sun,
        title: "Paso 3: Elegir el modo Claro",
        description: "Dentro de 'Colores', busca la opción 'Elige tu color' o 'Elegir el modo de la aplicación'. Despliega el menú y selecciona 'Claro'. Los cambios se aplicarán automáticamente.",
        imageSrc: "https://placehold.co/800x500.png",
        imageAlt: "Opción para elegir el modo claro en Windows.",
        aiHint: "windows light mode"
    }
];

export default function EliminarFondoOscuroPage() {
    return (
        <div className="w-full space-y-8">
            <div className="flex justify-between items-center">
                <h1 className="text-3xl font-bold">Tutorial: Eliminar Fondo Oscuro del Escritorio</h1>
                <Button asChild variant="outline">
                    <Link href="/tutoriales">
                        <ArrowLeft className="mr-2 h-4 w-4" /> Volver a Tutoriales
                    </Link>
                </Button>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>Guía para Cambiar al Modo Claro en Windows</CardTitle>
                    <CardDescription>
                        Este tutorial te mostrará cómo cambiar la apariencia de tu escritorio de modo oscuro a modo claro para mejorar la visibilidad y estandarizar la apariencia de los equipos.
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
