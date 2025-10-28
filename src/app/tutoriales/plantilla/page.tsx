
"use client";

import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, BookOpen, Star, Zap, type LucideIcon, Target, Edit, Trash2, PlusCircle, Save } from 'lucide-react';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';

interface Step {
    icon: LucideIcon;
    title: string;
    description: string;
    imageSrc: string;
    imageAlt: string;
    aiHint: string;
}

const initialSteps: Step[] = [
    {
        icon: BookOpen,
        title: "Paso 1: Título del Paso",
        description: "Aquí va la descripción detallada de lo que el usuario debe hacer en este primer paso.",
        imageSrc: "https://picsum.photos/seed/step1/800/500",
        imageAlt: "Descripción de la imagen para accesibilidad.",
        aiHint: "keyword for image"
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
        description: "Este es un nuevo paso que se ha añadido como ejemplo.",
        imageSrc: "https://picsum.photos/seed/step4/800/500",
        imageAlt: "Nueva imagen de ejemplo.",
        aiHint: "new example"
    }
];

export default function PlantillaTutorialPage() {
    const { toast } = useToast();
    const [isEditing, setIsEditing] = useState(false);
    const [steps, setSteps] = useState<Step[]>(initialSteps);
    const [title, setTitle] = useState("Plantilla: Título del Tutorial");
    const [description, setDescription] = useState("Este es un ejemplo de cómo estructurar un tutorial. Sigue estos pasos para crear tu propia guía.");

    const handleStepChange = (index: number, field: keyof Step, value: string) => {
        const newSteps = [...steps];
        // Since icon is not a string, we need to handle it differently.
        // For this UI, we are not allowing icon changes.
        if (field !== 'icon') {
            (newSteps[index] as any)[field] = value;
        }
        setSteps(newSteps);
    };

    const addStep = () => {
        setSteps([...steps, {
            icon: Target,
            title: `Paso ${steps.length + 1}: Nuevo Paso`,
            description: "Descripción del nuevo paso.",
            imageSrc: `https://picsum.photos/seed/step${steps.length + 1}/800/500`,
            imageAlt: "Nueva imagen.",
            aiHint: "new step"
        }]);
    };

    const removeStep = (indexToRemove: number) => {
        setSteps(steps.filter((_, index) => index !== indexToRemove));
    };

    const handleSaveChanges = () => {
        // In a real application, you would save `title`, `description`, and `steps` to a database.
        toast({
            title: "Cambios Guardados (Simulación)",
            description: "El contenido del tutorial ha sido actualizado en la página. En una implementación real, esto se guardaría en la base de datos.",
        });
        setIsEditing(false);
    };

    return (
        <div className="w-full space-y-8">
            <div className="flex justify-between items-center">
                <div className="flex-1">
                    {isEditing ? (
                        <div className="space-y-2">
                             <Input 
                                value={title} 
                                onChange={(e) => setTitle(e.target.value)} 
                                className="text-3xl font-bold h-auto p-0 border-0 shadow-none focus-visible:ring-0"
                            />
                            <Textarea 
                                value={description} 
                                onChange={(e) => setDescription(e.target.value)}
                                className="text-base text-muted-foreground p-0 border-0 shadow-none focus-visible:ring-0"
                            />
                        </div>
                    ) : (
                        <h1 className="text-3xl font-bold">{title}</h1>
                    )}
                </div>
                <Button asChild variant="outline">
                    <Link href="/tutoriales">
                        <ArrowLeft className="mr-2 h-4 w-4" /> Volver
                    </Link>
                </Button>
            </div>

             <div className="flex items-center justify-end space-x-4">
                <div className="flex items-center space-x-2">
                    <Switch id="edit-mode" checked={isEditing} onCheckedChange={setIsEditing} />
                    <Label htmlFor="edit-mode" className="flex items-center gap-2"><Edit className="h-4 w-4"/> Modo Edición</Label>
                </div>
                {isEditing && (
                    <Button onClick={handleSaveChanges} size="sm">
                        <Save className="mr-2 h-4 w-4" /> Guardar Cambios
                    </Button>
                )}
            </div>

            <Card>
                <CardHeader>
                    {isEditing ? (
                         <CardTitle>Guía del Tutorial</CardTitle>
                    ) : (
                        <CardTitle>Guía del Tutorial</CardTitle>
                    )}
                     <CardDescription>{description}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-8">
                    {steps.map((step, index) => (
                        <div key={index} className="flex flex-col md:flex-row items-start gap-6 p-4 border rounded-lg bg-muted/20 relative group">
                            {isEditing && (
                                <Button variant="destructive" size="icon" className="absolute -top-3 -right-3 h-7 w-7 rounded-full opacity-0 group-hover:opacity-100 transition-opacity" onClick={() => removeStep(index)}>
                                    <Trash2 className="h-4 w-4" />
                                </Button>
                            )}
                            <div className="flex-shrink-0 bg-primary/10 text-primary rounded-full p-3 mt-1">
                                <step.icon className="h-6 w-6" />
                            </div>
                            <div className="flex-1 space-y-2">
                                {isEditing ? (
                                    <Input value={step.title} onChange={(e) => handleStepChange(index, 'title', e.target.value)} className="text-xl font-semibold p-0 border-0 shadow-none focus-visible:ring-0"/>
                                ) : (
                                    <h3 className="text-xl font-semibold">{step.title}</h3>
                                )}
                                {isEditing ? (
                                    <Textarea value={step.description} onChange={(e) => handleStepChange(index, 'description', e.target.value)} className="text-muted-foreground border-dashed"/>
                                ) : (
                                    <p className="text-muted-foreground">{step.description}</p>
                                )}
                            </div>
                            <div className="flex-shrink-0 w-full md:w-1/3 mt-4 md:mt-0 space-y-2">
                                 {isEditing ? (
                                    <Input value={step.imageSrc} onChange={(e) => handleStepChange(index, 'imageSrc', e.target.value)} placeholder="URL de la imagen"/>
                                ) : (
                                    <Image
                                        src={step.imageSrc}
                                        alt={step.imageAlt}
                                        width={800}
                                        height={500}
                                        className="rounded-lg shadow-md border object-cover w-full"
                                        data-ai-hint={step.aiHint}
                                        onError={(e) => { e.currentTarget.src = 'https://placehold.co/800x500/eaeaea/333333?text=Imagen+inv%C3%A1lida'; }}
                                    />
                                )}
                            </div>
                        </div>
                    ))}
                    {isEditing && (
                        <div className="flex justify-center">
                            <Button variant="outline" onClick={addStep}><PlusCircle className="mr-2 h-4 w-4"/>Añadir Paso</Button>
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}
