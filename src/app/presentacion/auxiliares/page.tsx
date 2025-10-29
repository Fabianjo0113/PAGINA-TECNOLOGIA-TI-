
"use client";

import 'react-quill/dist/quill.snow.css';
import React, { useState, useEffect, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Save, ArrowLeft, Edit } from 'lucide-react';
import { useRouter, notFound } from 'next/navigation';
import { getPresentationBySlug, savePresentation } from '@/lib/actions';
import { PageHeader } from '@/components/page-header';
import Link from 'next/link';
import { Switch } from '@/components/ui/switch';
import { useAuth } from '@/hooks/use-auth';
import { Label } from '@/components/ui/label';
import { QuillEditor } from '@/components/quill-editor';

const PresentationSectionSchema = z.object({
  title: z.string().min(1, "El título de la sección es requerido."),
  content: z.string().min(1, "El contenido de la sección es requerido."),
});

const PresentationSchema = z.object({
  id: z.string().optional(),
  title: z.string().min(1, "El título es requerido."),
  slug: z.string().min(1, "La URL (slug) es requerida."),
  description: z.string().min(1, "La descripción es requerida."),
  sections: z.array(PresentationSectionSchema).min(1, "Debe haber al menos una sección."),
});

type PresentationData = z.infer<typeof PresentationSchema>;

const slug = 'auxiliares';

export default function AuxiliaresPresentationPage() {
    const { toast } = useToast();
    const router = useRouter();
    const [presentationId, setPresentationId] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [isDataLoading, setIsDataLoading] = useState(true);
    const [isEditMode, setIsEditMode] = useState(false);
    const { user } = useAuth();
    const isAdmin = user?.email === 'soporteti.mutualser@gmail.com';

    const form = useForm<PresentationData>({
        resolver: zodResolver(PresentationSchema),
    });

    const { control, reset } = form;

    useEffect(() => {
        async function fetchOrCreatePresentation() {
            setIsDataLoading(true);
            let data = await getPresentationBySlug(slug);

            if (!data) {
                const defaultContent = {
                    title: 'Presentación para Auxiliares de TI',
                    slug: slug,
                    description: 'Una guía sobre el flujo de trabajo de mantenimiento y gestión de actas.',
                    sections: [
                        {
                            title: 'Formato de Acta de Mantenimiento',
                            content: `
                                <p>El formulario del acta de mantenimiento es el corazón del sistema. Permite al técnico registrar de manera sistemática toda la información relevante del proceso, desde los datos del equipo y del usuario hasta el checklist de tareas realizadas y las firmas de conformidad.</p>
                                <div style="border: 2px dashed #ccc; border-radius: 8px; padding: 16px; background-color: #f9f9f9; text-align: center;">
                                    <h3 style="font-weight: 600; margin-bottom: 16px;">Representación Visual del Formato</h3>
                                    <img src="https://i.ibb.co/VWKHwtkh/logo-mutualser.png" alt="Logo" style="width: 120px; height: auto; margin-bottom: 16px;" />
                                    <h2 style="font-weight: bold; font-size: 1.25rem;">Checklist de Mantenimiento - ACTA-00123</h2>
                                    <p>...</p>
                                </div>
                            `
                        },
                        {
                            title: 'Flujo del Proceso de Mantenimiento',
                            content: `
                                <p>Paso a paso del ciclo de vida de un mantenimiento.</p>
                                <p>El diagrama de flujo ilustra el proceso desde la solicitud hasta el cierre del caso, pasando por la ejecución y la documentación.</p>
                            `
                        }
                    ]
                };
                const result = await savePresentation(defaultContent);
                if (result.id) {
                    data = { ...defaultContent, id: result.id };
                } else {
                    notFound();
                    return;
                }
            }
            
            reset(data);
            setPresentationId(data.id);
            setIsDataLoading(false);
        }
        fetchOrCreatePresentation();
    }, [reset]);

    const onSubmit = async (data: PresentationData) => {
        if (!presentationId) return;
        setIsLoading(true);
        const result = await savePresentation(data, presentationId);
        setIsLoading(false);

        if (result.success) {
            toast({ title: "Presentación Actualizada", description: "Los cambios han sido guardados." });
            setIsEditMode(false);
            if (data.slug !== slug) {
                router.replace(`/presentacion/${data.slug}`);
            }
        } else {
            toast({ title: "Error al Guardar", description: result.error || "No se pudo guardar la presentación.", variant: "destructive" });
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

    if (isDataLoading) {
        return <div className="flex justify-center items-center h-64"><Loader2 className="h-8 w-8 animate-spin" /></div>;
    }

    return (
        <div className="w-full space-y-6">
            <div className="flex justify-between items-center">
                <PageHeader title={form.getValues('title')} description={form.getValues('description')} />
                <div className="flex items-center gap-4">
                    {isAdmin && (
                        <div className="flex items-center space-x-2">
                            <Switch id="edit-mode" checked={isEditMode} onCheckedChange={setIsEditMode} />
                            <Label htmlFor="edit-mode">Activar Modo Edición</Label>
                        </div>
                    )}
                    <Button asChild variant="outline"><Link href="/presentacion"><ArrowLeft className="mr-2 h-4 w-4" /> Volver</Link></Button>
                </div>
            </div>
            
            <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                    {form.getValues('sections').map((section, index) => (
                         <div key={index} className="border p-4 rounded-lg space-y-3 relative bg-card">
                            {isEditMode ? (
                                 <FormField control={control} name={`sections.${index}.title`} render={({ field }) => (
                                    <FormItem><FormLabel>Título de la Sección</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                                )}/>
                            ) : (
                                <h2 className="text-2xl font-bold border-b pb-2">{section.title}</h2>
                            )}
                            
                            {isEditMode ? (
                                 <FormField
                                    control={form.control}
                                    name={`sections.${index}.content`}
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
                            ) : (
                                <div className="prose dark:prose-invert max-w-none" dangerouslySetInnerHTML={{ __html: section.content }} />
                            )}
                        </div>
                    ))}

                    {isEditMode && (
                        <div className="flex justify-end">
                             <Button type="submit" disabled={isLoading} size="lg">
                                 {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                                 Guardar Cambios
                            </Button>
                        </div>
                    )}
                </form>
            </Form>
        </div>
    );
}
