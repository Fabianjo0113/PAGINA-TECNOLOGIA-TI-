
"use client";

import 'react-quill/dist/quill.snow.css';
import React, { useState, useMemo } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { TutorialSchema, type TutorialData, type TutorialStepData } from '@/lib/schema';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Save, PlusCircle, Trash2, ArrowLeft, X, Share2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { saveTutorial } from '@/lib/actions';
import { PageHeader } from '@/components/page-header';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { QuillEditor } from '@/components/quill-editor';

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
                description: "<p>Descripción detallada del primer paso.</p>",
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

    const quillModules = useMemo(() => ({
        toolbar: [
            [{ 'header': [1, 2, 3, false] }],
            ['bold', 'italic', 'underline', 'strike'],
            [{'list': 'ordered'}, {'list': 'bullet'}],
            ['link', 'image'],
            ['clean']
        ],
    }), []);

    return (
        <div className="w-full space-y-6">
            <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                        <PageHeader
                            title="Nuevo Tutorial"
                            description="Crea una nueva guía paso a paso con imágenes y texto enriquecido."
                            className="p-0 m-0 border-none bg-transparent text-foreground"
                        />
                        <div className="flex items-center gap-2 w-full sm:w-auto">
                            <Button type="submit" disabled={isLoading} className="w-full">
                                {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                                Publicar
                            </Button>
                            <Button type="button" variant="outline" onClick={() => router.back()} className="w-full">
                                <X className="mr-2 h-4 w-4" />
                                Cerrar
                            </Button>
                            <Button type="button" variant="outline">
                                <Share2 className="mr-2 h-4 w-4" />
                                Compartir
                            </Button>
                        </div>
                    </div>
                    
                    <Card>
                        <CardHeader>
                            <CardTitle>Información General</CardTitle>
                            <CardDescription>Establece el título y la descripción para tu manual o tutorial.</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                             <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <FormField
                                    control={form.control}
                                    name="title"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Título Principal</FormLabel>
                                            <FormControl>
                                                <Input 
                                                    placeholder="Ej: Guía de Configuración de VPN" 
                                                    {...field}
                                                    onChange={(e) => {
                                                        field.onChange(e);
                                                        handleTitleChange(e);
                                                    }}
                                                />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                                 <FormField control={form.control} name="slug" render={({ field }) => (
                                    <FormItem><FormLabel>URL (Slug)</FormLabel><FormControl><Input {...field} readOnly className="bg-muted/50" /></FormControl><FormMessage /></FormItem>
                                 )} />
                            </div>
                             <FormField control={form.control} name="description" render={({ field }) => (
                                <FormItem><FormLabel>Descripción Corta</FormLabel><FormControl><Textarea placeholder="Una breve introducción al contenido del manual." {...field} /></FormControl><FormMessage /></FormItem>
                             )} />
                        </CardContent>
                    </Card>

                    <div className="space-y-4">
                        {fields.map((field, index) => (
                             <Card key={field.id}>
                                 <CardHeader>
                                     <div className="flex justify-between items-center">
                                        <CardTitle>Sección {index + 1}</CardTitle>
                                        <Button type="button" variant="ghost" size="icon" className="text-destructive h-8 w-8" onClick={() => remove(index)}><Trash2 className="h-4 w-4"/></Button>
                                     </div>
                                 </CardHeader>
                                 <CardContent className="space-y-4">
                                    <FormField control={form.control} name={`steps.${index}.title`} render={({ field }) => (
                                        <FormItem><FormLabel>Título de la Sección</FormLabel><FormControl><Input placeholder={`Ej: Paso ${index + 1} - Descargar el Cliente`} {...field} /></FormControl><FormMessage /></FormItem>
                                    )}/>
                                    <FormField
                                        control={form.control}
                                        name={`steps.${index}.description`}
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel>Contenido</FormLabel>
                                                <FormControl>
                                                    <QuillEditor
                                                        theme="snow"
                                                        value={field.value}
                                                        onChange={field.onChange}
                                                        modules={quillModules}
                                                        className="bg-background"
                                                    />
                                                </FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                    <FormField control={form.control} name={`steps.${index}.imageSrc`} render={({ field }) => (
                                        <FormItem><FormLabel>URL de la Imagen de Apoyo</FormLabel><FormControl><Input placeholder="https://ejemplo.com/imagen.png" {...field} /></FormControl><FormMessage /></FormItem>
                                    )}/>
                                 </CardContent>
                            </Card>
                        ))}
                         <Button type="button" variant="outline" onClick={() => append({ title: `Sección ${fields.length + 1}`, description: '', imageSrc: `https://picsum.photos/seed/step${fields.length + 1}/800/500` })}>
                            <PlusCircle className="mr-2 h-4 w-4" /> Añadir Sección
                        </Button>
                    </div>
                </form>
            </Form>
        </div>
    );
}
