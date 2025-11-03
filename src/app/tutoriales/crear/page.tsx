
"use client";

import React, { useState } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { TutorialSchema, type TutorialData, type TutorialStepData } from '@/lib/schema';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Save, PlusCircle, Trash2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { saveTutorial } from '@/lib/actions';
import { PageHeader } from '@/components/page-header';

export default function CreateTutorialPage() {
    const { toast } = useToast();
    const router = useRouter();
    const [isLoading, setIsLoading] = useState(false);
    
    const form = useForm<TutorialData>({
        resolver: zodResolver(TutorialSchema),
        defaultValues: {
            title: '',
            slug: '',
            description: '',
            steps: [{
                title: "Paso 1: Título de Ejemplo",
                description: "Descripción del primer paso.",
                imageSrc: "https://picsum.photos/seed/step1/800/500"
            }]
        },
    });

    const { control } = form;
    const { fields, append, remove } = useFieldArray({
        control,
        name: "steps"
    });

    const handleTitleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const title = e.target.value;
        form.setValue('title', title);
        const slug = title.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
        form.setValue('slug', slug);
    };

    const onSubmit = async (data: TutorialData) => {
        setIsLoading(true);
        const result = await saveTutorial(data);
        setIsLoading(false);

        if (result.success && result.id) {
            toast({
                title: "Tutorial Guardado",
                description: "El nuevo tutorial ha sido creado exitosamente.",
            });
            router.push(`/tutoriales/${data.slug}`);
        } else {
            toast({
                title: "Error al Guardar",
                description: result.error || "No se pudo guardar el tutorial.",
                variant: "destructive",
            });
        }
    };

    return (
        <div className="w-full space-y-6">
            <PageHeader title="Crear Nuevo Tutorial" description="Rellena la información para crear una nueva guía paso a paso." />
            
            <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <FormField
                            control={form.control}
                            name="title"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Título del Tutorial</FormLabel>
                                    <FormControl>
                                        <Input 
                                            placeholder="Ej: Cómo configurar una VPN" 
                                            {...field}
                                            onChange={(e) => {
                                                field.onChange(e); // Propagate change to RHF
                                                handleTitleChange(e); // Custom logic
                                            }}
                                        />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                         <FormField
                            control={form.control}
                            name="slug"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>URL (Slug)</FormLabel>
                                    <FormControl>
                                        <Input 
                                            placeholder="Ej: como-configurar-vpn" 
                                            {...field} 
                                        />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                    </div>
                     <FormField
                        control={form.control}
                        name="description"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>Descripción Corta</FormLabel>
                                <FormControl>
                                    <Textarea placeholder="Una breve descripción de lo que trata el tutorial." {...field} />
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                    
                    <div className="space-y-4">
                        <h3 className="text-lg font-semibold">Pasos del Tutorial</h3>
                        {fields.map((field, index) => (
                             <div key={field.id} className="border p-4 rounded-lg space-y-3 relative">
                                <FormField
                                    control={form.control}
                                    name={`steps.${index}.title`}
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Título del Paso {index + 1}</FormLabel>
                                            <FormControl><Input {...field} /></FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                                <FormField
                                    control={form.control}
                                    name={`steps.${index}.description`}
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Descripción del Paso</FormLabel>
                                            <FormControl><Textarea {...field} /></FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                                <FormField
                                    control={form.control}
                                    name={`steps.${index}.imageSrc`}
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>URL de la Imagen</FormLabel>
                                            <FormControl><Input {...field} /></FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                                <Button type="button" variant="destructive" size="icon" className="absolute top-2 right-2 h-7 w-7" onClick={() => remove(index)}>
                                    <Trash2 className="h-4 w-4"/>
                                </Button>
                            </div>
                        ))}
                         <Button type="button" variant="outline" onClick={() => append({ title: '', description: '', imageSrc: 'https://picsum.photos/seed/new/800/500' })}>
                            <PlusCircle className="mr-2 h-4 w-4" /> Añadir Paso
                        </Button>
                    </div>

                    <div className="flex justify-end">
                         <Button type="submit" disabled={isLoading}>
                             {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                             Guardar Tutorial
                        </Button>
                    </div>
                </form>
            </Form>
        </div>
    );
}

    
