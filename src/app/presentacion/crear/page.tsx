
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
import { savePresentation } from '@/lib/actions';
import { PageHeader } from '@/components/page-header';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { QuillEditor } from '@/components/quill-editor';
import { AppShell } from '@/components/app-shell';

const PresentationSectionSchema = z.object({
  title: z.string().min(1, "El título de la sección es requerido."),
  content: z.string().min(1, "El contenido de la sección es requerido."),
});

const PresentationSchema = z.object({
  title: z.string().min(1, "El título es requerido."),
  slug: z.string().min(1, "La URL (slug) es requerida.").regex(/^[a-z0-9-]+$/, "La URL solo puede contener letras minúsculas, números y guiones."),
  description: z.string().min(1, "La descripción es requerida."),
  sections: z.array(PresentationSectionSchema).min(1, "Debe haber al menos una sección."),
});

type PresentationData = z.infer<typeof PresentationSchema>;

function CreatePresentationPageComponent() {
    const { toast } = useToast();
    const router = useRouter();
    const [isLoading, setIsLoading] = useState(false);
    
    const form = useForm<PresentationData>({
        resolver: zodResolver(PresentationSchema),
        defaultValues: {
            title: '',
            slug: '',
            description: '',
            sections: [{ title: "Nueva Sección", content: "<p>Empieza a escribir aquí...</p>" }]
        },
    });

    const { control } = form;
    const { fields, append, remove } = useFieldArray({
        control,
        name: "sections"
    });

    const handleTitleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const title = e.target.value;
        form.setValue('title', title);
        const slug = title.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
        form.setValue('slug', slug);
    };

    const onSubmit = async (data: PresentationData) => {
        setIsLoading(true);
        const result = await savePresentation(data);
        setIsLoading(false);

        if (result.success && result.id) {
            toast({
                title: "Presentación Guardada",
                description: "La nueva presentación ha sido creada exitosamente.",
            });
            router.push(`/presentacion/${data.slug}`);
        } else {
            toast({
                title: "Error al Guardar",
                description: result.error || "No se pudo guardar la presentación.",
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
        <div className="w-full space-y-6">
            <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                     <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                        <PageHeader
                            title="Crear Nueva Presentación"
                            description="Construye tu presentación con secciones de contenido enriquecido."
                        />
                        <div className="flex items-center gap-2 w-full sm:w-auto">
                            <Button type="button" variant="outline" onClick={() => router.back()} className="w-full">
                                <X className="mr-2 h-4 w-4" />
                                Cerrar
                            </Button>
                            <Button type="submit" disabled={isLoading} className="w-full">
                                {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                                Publicar
                            </Button>
                        </div>
                    </div>
                    
                    <Card>
                        <CardHeader>
                            <CardTitle>Información Principal</CardTitle>
                            <CardDescription>Define el título, la URL y una breve descripción para tu presentación.</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                             <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <FormField
                                    control={form.control}
                                    name="title"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Título de la Presentación</FormLabel>
                                            <FormControl>
                                                <Input 
                                                    placeholder="Ej: Informe Trimestral de TI" 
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
                                <FormItem><FormLabel>Descripción Corta</FormLabel><FormControl><Textarea placeholder="Una breve introducción al contenido de la presentación." {...field} /></FormControl><FormMessage /></FormItem>
                             )} />
                        </CardContent>
                    </Card>

                    <div className="space-y-4">
                        {fields.map((field, index) => (
                             <Card key={field.id}>
                                 <CardHeader>
                                     <div className="flex justify-between items-center">
                                        <FormField control={form.control} name={`sections.${index}.title`} render={({ field }) => (
                                            <FormItem className="flex-grow">
                                                <FormControl><Input placeholder={`Título de la Sección ${index + 1}`} {...field} className="text-lg font-semibold border-0 border-b-2 rounded-none px-0 focus-visible:ring-0 focus:border-primary" /></FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )}/>
                                        <Button type="button" variant="ghost" size="icon" className="text-destructive h-8 w-8 ml-4" onClick={() => remove(index)}><Trash2 className="h-4 w-4"/></Button>
                                     </div>
                                 </CardHeader>
                                 <CardContent>
                                    <FormField
                                        control={form.control}
                                        name={`sections.${index}.content`}
                                        render={({ field }) => (
                                            <FormItem>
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
                         <Button type="button" variant="outline" onClick={() => append({ title: `Nueva Sección ${fields.length + 1}`, content: '<p>Contenido...</p>' })}>
                            <PlusCircle className="mr-2 h-4 w-4" /> Añadir Sección
                        </Button>
                    </div>
                </form>
            </Form>
        </div>
    );
}

export default function CreatePresentationPage() {
    return (
        <AppShell>
            <CreatePresentationPageComponent />
        </AppShell>
    )
}
