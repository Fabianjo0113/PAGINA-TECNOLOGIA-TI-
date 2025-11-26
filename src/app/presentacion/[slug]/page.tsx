
"use client";

import 'react-quill/dist/quill.snow.css';
import React, { useState, useEffect, useMemo } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Save, PlusCircle, Trash2, ArrowLeft, Edit } from 'lucide-react';
import { useRouter, useParams } from 'next/navigation';
import { getPresentationBySlug, savePresentation, getUserProfile } from '@/lib/actions';
import { PageHeader } from '@/components/page-header';
import Link from 'next/link';
import { Switch } from '@/components/ui/switch';
import { useAuth } from '@/hooks/use-auth';
import { QuillEditor } from '@/components/quill-editor';
import { Label } from '@/components/ui/label';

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
  createdAt: z.union([z.date(), z.string()]).optional(),
});

type PresentationData = z.infer<typeof PresentationSchema>;

export default function PresentationPage() {
    const { toast } = useToast();
    const router = useRouter();
    const params = useParams<{ slug: string }>();
    const [presentationId, setPresentationId] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [isDataLoading, setIsDataLoading] = useState(true);
    const [isEditMode, setIsEditMode] = useState(false);
    const { user } = useAuth();
    const [isAdmin, setIsAdmin] = useState(false);

    const form = useForm<PresentationData>({
        resolver: zodResolver(PresentationSchema),
    });

    const { control, reset, setValue } = form;
    const { fields, append, remove } = useFieldArray({
        control,
        name: "sections"
    });
    
     useEffect(() => {
        const checkAdmin = async () => {
            if (user) {
                const profile = await getUserProfile(user.uid);
                setIsAdmin(profile?.role === 'admin');
            }
        };
        checkAdmin();
    }, [user]);

    useEffect(() => {
        async function fetchPresentation() {
            setIsDataLoading(true);
            const data = await getPresentationBySlug(params.slug as string);
            if (!data) {
                toast({
                    title: "Presentación no encontrada",
                    description: "No se pudo encontrar la presentación que buscas.",
                    variant: "destructive",
                });
                router.push('/presentacion');
                return;
            }
            reset(data);
            setPresentationId(data.id);
            setIsDataLoading(false);
        }
        fetchPresentation();
    }, [params.slug, reset, router, toast]);

    const handleTitleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const title = e.target.value;
        setValue('title', title);
        const slug = title.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
        setValue('slug', slug);
    };

    const onSubmit = async (data: PresentationData) => {
        if (!presentationId) return;
        setIsLoading(true);
        const result = await savePresentation(data, presentationId);
        setIsLoading(false);

        if (result.success) {
            toast({ title: "Presentación Actualizada", description: "Los cambios han sido guardados." });
            setIsEditMode(false);
            if (data.slug !== params.slug) {
                router.replace(`/presentacion/${data.slug}`);
            }
        } else {
            toast({ title: "Error al Guardar", description: result.error || "No se pudo guardar la presentación.", variant: "destructive" });
        }
    };

    const quillModules = useMemo(() => ({
        toolbar: [
            [{ 'header': [1, 2, 3, 4, 5, 6, false] }],
            ['bold', 'italic', 'underline', 'strike'],
            [{ 'color': [] }, { 'background': [] }],
            [{ 'list': 'ordered'}, { 'list': 'bullet' }],
            [{ 'indent': '-1'}, { 'indent': '+1' }],
            ['link', 'image', 'video'],
            ['clean']
        ],
    }), []);

    if (isDataLoading) {
        return <div className="flex justify-center items-center h-64"><Loader2 className="h-8 w-8 animate-spin" /></div>;
    }

    return (
        <div className="w-full space-y-6">
            <PageHeader title={form.getValues('title')} description={form.getValues('description')} />
            <div className="flex justify-between items-center">
                <div className="flex items-center gap-4">
                    {isAdmin && (
                        <div className="flex items-center space-x-2">
                            <Switch id="edit-mode" checked={isEditMode} onCheckedChange={setIsEditMode} />
                            <Label htmlFor="edit-mode">Modo Edición</Label>
                        </div>
                    )}
                </div>
                <Button asChild variant="outline"><Link href="/presentacion"><ArrowLeft className="mr-2 h-4 w-4" /> Volver</Link></Button>
            </div>
            
            <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                    {isEditMode && (
                      <div className="p-4 border rounded-lg bg-muted/50 space-y-4">
                        <h3 className="text-lg font-semibold">Editar Información Principal</h3>
                         <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                             <FormField control={control} name="title" render={({ field }) => (
                                <FormItem><FormLabel>Título</FormLabel><FormControl><Input {...field} onChange={handleTitleChange} /></FormControl><FormMessage /></FormItem>
                            )} />
                            <FormField control={control} name="slug" render={({ field }) => (
                                <FormItem><FormLabel>URL (Slug)</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                            )} />
                         </div>
                        <FormField control={control} name="description" render={({ field }) => (
                            <FormItem><FormLabel>Descripción</FormLabel><FormControl><Textarea {...field} /></FormControl><FormMessage /></FormItem>
                        )} />
                      </div>
                    )}

                    <div className="space-y-4">
                        {fields.map((field, index) => (
                             <div key={field.id} className="border p-4 rounded-lg space-y-3 relative bg-card">
                                {isEditMode && <Button type="button" variant="destructive" size="icon" className="absolute top-2 right-2 h-7 w-7" onClick={() => remove(index)}><Trash2 className="h-4 w-4"/></Button>}
                                {isEditMode ? (
                                     <FormField control={control} name={`sections.${index}.title`} render={({ field }) => (
                                        <FormItem><FormLabel>Título de la Sección</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                                    )}/>
                                ) : (
                                    <h2 className="text-2xl font-bold border-b pb-2">{form.getValues(`sections.${index}.title`)}</h2>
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
                                    <div className="prose dark:prose-invert max-w-none" dangerouslySetInnerHTML={{ __html: form.getValues(`sections.${index}.content`) }} />
                                )}
                            </div>
                        ))}
                         {isEditMode && (
                            <Button type="button" variant="outline" onClick={() => append({ title: `Nueva Sección ${fields.length + 1}`, content: '' })}>
                                <PlusCircle className="mr-2 h-4 w-4" /> Añadir Sección
                            </Button>
                         )}
                    </div>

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
