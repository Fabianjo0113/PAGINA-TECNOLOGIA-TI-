
"use client";

import 'react-quill/dist/quill.snow.css';
import React, { useState, useMemo, Suspense } from 'react';
import dynamic from 'next/dynamic';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Save, PlusCircle, Trash2, ArrowLeft } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { savePresentation } from '@/lib/actions';
import { PageHeader } from '@/components/page-header';
import Link from 'next/link';
import type { ReactQuillProps } from 'react-quill';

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

const QuillEditor = dynamic(() => import('react-quill'), { 
    ssr: false,
    loading: () => <div className="h-[200px] w-full bg-muted rounded-md animate-pulse" />
});

const QuillEditorWrapper: React.FC<ReactQuillProps> = (props) => {
    return <QuillEditor {...props} />;
};

export default function CreatePresentationPage() {
    const { toast } = useToast();
    const router = useRouter();
    const [isLoading, setIsLoading] = useState(false);
    
    const form = useForm<PresentationData>({
        resolver: zodResolver(PresentationSchema),
        defaultValues: {
            title: '',
            slug: '',
            description: '',
            sections: [{ title: "Nueva Sección", content: "" }]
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
            [{ 'header': [1, 2, 3, false] }],
            ['bold', 'italic', 'underline', 'strike', 'blockquote'],
            [{'list': 'ordered'}, {'list': 'bullet'}, {'indent': '-1'}, {'indent': '+1'}],
            ['link', 'image'],
            [{ 'color': [] }, { 'background': [] }],
            ['clean']
        ],
    }), []);

    return (
        <div className="w-full space-y-6">
            <div className="flex justify-between items-center">
              <PageHeader title="Crear Nueva Presentación" description="Completa los campos para construir tu presentación." />
              <Button asChild variant="outline">
                  <Link href="/presentacion">
                      <ArrowLeft className="mr-2 h-4 w-4" /> Volver
                  </Link>
              </Button>
            </div>
            
            <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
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
                            <FormItem><FormLabel>URL (Slug)</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                         )} />
                    </div>
                     <FormField control={form.control} name="description" render={({ field }) => (
                        <FormItem><FormLabel>Descripción Corta</FormLabel><FormControl><Textarea {...field} /></FormControl><FormMessage /></FormItem>
                     )} />
                    
                    <div className="space-y-4">
                        <h3 className="text-lg font-semibold">Secciones</h3>
                        {fields.map((field, index) => (
                             <div key={field.id} className="border p-4 rounded-lg space-y-3 relative">
                                <Button type="button" variant="destructive" size="icon" className="absolute top-2 right-2 h-7 w-7" onClick={() => remove(index)}><Trash2 className="h-4 w-4"/></Button>
                                <FormField control={form.control} name={`sections.${index}.title`} render={({ field }) => (
                                    <FormItem><FormLabel>Título de la Sección {index + 1}</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                                )}/>
                                <FormField control={form.control} name={`sections.${index}.content`} render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Contenido</FormLabel>
                                        <FormControl>
                                          <Suspense fallback={<div className="h-[200px] w-full bg-muted rounded-md animate-pulse" />}>
                                            <QuillEditorWrapper 
                                                theme="snow" 
                                                value={field.value} 
                                                onChange={field.onChange} 
                                                modules={quillModules}
                                                className="bg-background"
                                            />
                                          </Suspense>
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}/>
                            </div>
                        ))}
                         <Button type="button" variant="outline" onClick={() => append({ title: `Nueva Sección ${fields.length + 1}`, content: '' })}>
                            <PlusCircle className="mr-2 h-4 w-4" /> Añadir Sección
                        </Button>
                    </div>

                    <div className="flex justify-end">
                         <Button type="submit" disabled={isLoading} size="lg">
                             {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                             Guardar Presentación
                        </Button>
                    </div>
                </form>
            </Form>
        </div>
    );
}
