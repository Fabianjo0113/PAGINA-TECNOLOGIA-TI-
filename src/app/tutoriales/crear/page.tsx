
"use client";

import 'react-quill/dist/quill.snow.css';
import React, { useState, useMemo } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Save, PlusCircle, Trash2, ArrowLeft, X } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { saveTutorial } from '@/lib/actions';
import { PageHeader } from '@/components/page-header';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { QuillEditor } from '@/components/quill-editor';

const TutorialStepSchema = z.object({
  title: z.string().min(1, "El título del paso es requerido."),
  content: z.string().min(1, "El contenido del paso es requerido."),
  imageSrc: z.string().url("Debe ser una URL válida.").or(z.literal('')).optional(),
});

const TutorialSchema = z.object({
  title: z.string().min(1, "El título es requerido."),
  slug: z.string().min(1, "La URL (slug) es requerida.").regex(/^[a-z0-9-]+$/, "La URL solo puede contener letras minúsculas, números y guiones."),
  description: z.string().min(1, "La descripción es requerida."),
  steps: z.array(TutorialStepSchema).min(1, "Debe haber al menos una sección."),
  notes: z.string().optional().default(''),
});

type TutorialData = z.infer<typeof TutorialSchema>;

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
            notes: '',
            steps: [{ 
                title: "Paso 1: Título de Ejemplo", 
                content: "<p>Escribe aquí la descripción detallada. Puedes añadir <strong>texto en negrita</strong>, <em>cursiva</em>, listas y más.</p>",
                imageSrc: ""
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
            router.push(`/tutoriales/${result.slug}`);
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
            [{ 'header': [1, 2, 3, 4, false] }],
            ['bold', 'italic', 'underline', 'strike', 'blockquote', 'code-block'],
            [{'list': 'ordered'}, {'list': 'bullet'}, {'indent': '-1'}, {'indent': '+1'}],
            ['link', 'image', 'video'],
            [{ 'color': [] }, { 'background': [] }],
            [{ 'align': [] }],
            ['clean']
        ],
    }), []);

    return (
        <div className="w-full">
            <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
                    
                    {/* Main Content Area */}
                    <div className="lg:col-span-2 space-y-6">
                        <PageHeader
                            title="Editor del Tutorial"
                            description="Construye tu guía paso a paso con contenido enriquecido."
                            className="bg-transparent text-foreground p-0 border-none"
                        />
                        <div className="space-y-4">
                            {fields.map((field, index) => (
                                <Card key={field.id}>
                                     <CardHeader>
                                        <div className="flex justify-between items-center">
                                            <FormField control={form.control} name={`steps.${index}.title`} render={({ field }) => (
                                                <FormItem className="flex-grow">
                                                    <FormControl><Input placeholder={`Paso ${index + 1}: Título`} {...field} className="text-lg font-semibold border-0 border-b-2 rounded-none px-0 focus-visible:ring-0 focus:border-primary" /></FormControl>
                                                    <FormMessage />
                                                </FormItem>
                                            )}/>
                                            <Button type="button" variant="ghost" size="icon" className="text-destructive h-8 w-8 ml-4" onClick={() => remove(index)}><Trash2 className="h-4 w-4"/></Button>
                                        </div>
                                     </CardHeader>
                                     <CardContent className="space-y-4">
                                        <FormField
                                            control={form.control}
                                            name={`steps.${index}.imageSrc`}
                                            render={({ field }) => (
                                                <FormItem>
                                                    <FormLabel>URL de la Imagen (Opcional)</FormLabel>
                                                    <FormControl><Input {...field} placeholder="https://ejemplo.com/imagen.png" /></FormControl>
                                                    <FormMessage />
                                                </FormItem>
                                            )}
                                        />
                                        <FormField
                                            control={form.control}
                                            name={`steps.${index}.content`}
                                            render={({ field }) => (
                                                <FormItem>
                                                    <FormLabel>Contenido del Paso</FormLabel>
                                                    <FormControl>
                                                        <QuillEditor
                                                            theme="snow"
                                                            value={field.value}
                                                            onChange={field.onChange}
                                                            modules={quillModules}
                                                            className="bg-background min-h-[250px]"
                                                            placeholder="Escribe aquí... puedes añadir títulos, texto, listas e imágenes."
                                                        />
                                                    </FormControl>
                                                    <FormMessage />
                                                </FormItem>
                                            )}
                                        />
                                     </CardContent>
                                </Card>
                            ))}
                            <Button type="button" variant="outline" onClick={() => append({ title: `Paso ${fields.length + 1}`, content: '<p>Contenido...</p>', imageSrc: '' })}>
                                <PlusCircle className="mr-2 h-4 w-4" /> Añadir Paso
                            </Button>
                        </div>
                    </div>

                    {/* Sidebar */}
                    <div className="lg:col-span-1 space-y-6 lg:sticky top-20">
                         <Card>
                            <CardHeader>
                                <CardTitle>Publicar</CardTitle>
                            </CardHeader>
                            <CardContent className="flex flex-col gap-2">
                                <Button type="submit" disabled={isLoading} className="w-full">
                                    {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                                    Publicar Tutorial
                                </Button>
                                <Button type="button" variant="outline" onClick={() => router.back()} className="w-full">
                                    <X className="mr-2 h-4 w-4" />
                                    Cerrar sin guardar
                                </Button>
                            </CardContent>
                        </Card>
                        <Card>
                            <CardHeader>
                                <CardTitle>Información Principal</CardTitle>
                                <CardDescription>Define el título, la URL y una breve descripción.</CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <FormField
                                    control={form.control}
                                    name="title"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Título Principal</FormLabel>
                                            <FormControl>
                                                <Input 
                                                    placeholder="Ej: Guía de VPN" 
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
                                <FormField control={form.control} name="description" render={({ field }) => (
                                <FormItem><FormLabel>Descripción Corta</FormLabel><FormControl><Textarea placeholder="Una breve introducción al contenido." {...field} /></FormControl><FormMessage /></FormItem>
                                )} />
                            </CardContent>
                        </Card>
                         <Card>
                            <CardHeader>
                                <CardTitle>Notas Internas</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <FormField
                                    control={form.control}
                                    name="notes"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Comentarios</FormLabel>
                                            <FormControl>
                                                <Textarea
                                                    placeholder="Añade notas o recordatorios aquí. No serán visibles en la página pública del tutorial."
                                                    className="resize-none"
                                                    {...field}
                                                />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                            </CardContent>
                        </Card>
                    </div>
                </form>
            </Form>
        </div>
    );
}
