"use client";

import 'react-quill/dist/quill.snow.css';
import React, { useState, useEffect, useMemo } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { TutorialSchema, type TutorialData } from '@/lib/schema';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Save, ArrowLeft, Edit, PlusCircle, Trash2 } from 'lucide-react';
import { useRouter, useParams, notFound } from 'next/navigation';
import { getTutorialBySlug, saveTutorial, getUserProfile } from '@/lib/actions';
import { PageHeader } from '@/components/page-header';
import Link from 'next/link';
import { Switch } from '@/components/ui/switch';
import { useAuth } from '@/hooks/use-auth';
import { QuillEditor } from '@/components/quill-editor';
import { Label } from '@/components/ui/label';
import Image from 'next/image';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { AppShell } from '@/components/app-shell';


function TutorialPageComponent() {
    const { toast } = useToast();
    const router = useRouter();
    const params = useParams<{ slug: string }>();
    const [tutorial, setTutorial] = useState<(TutorialData & { id: string }) | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [isDataLoading, setIsDataLoading] = useState(true);
    const [isEditMode, setIsEditMode] = useState(false);
    const { user } = useAuth();
    const [isAdmin, setIsAdmin] = useState(false);

    const form = useForm<TutorialData>({
        resolver: zodResolver(TutorialSchema),
    });

    const { control, reset, setValue } = form;
    const { fields, append, remove } = useFieldArray({
        control,
        name: "steps"
    });
    
     useEffect(() => {
        const checkAdmin = async () => {
            if (user) {
                const profile = await getUserProfile(user.uid);
                setIsAdmin(profile?.role?.includes('admin'));
            }
        };
        checkAdmin();
    }, [user]);

    useEffect(() => {
        async function fetchTutorial() {
            if (!params.slug) return;
            setIsDataLoading(true);
            const data = await getTutorialBySlug(params.slug as string);
            if (!data) {
                notFound();
                return;
            }
            setTutorial(data);
            reset(data);
            setIsDataLoading(false);
        }
        fetchTutorial();
    }, [params.slug, reset]);
    
    const handleTitleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const title = e.target.value;
        setValue('title', title);
        const slug = title.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
        setValue('slug', slug);
    };

    const onSubmit = async (data: TutorialData) => {
        if (!tutorial?.id) return;
        setIsLoading(true);
        const result = await saveTutorial(data, tutorial.id);
        setIsLoading(false);
        if (result.success) {
            toast({ title: "Tutorial Actualizado", description: "Los cambios han sido guardados." });
            setIsEditMode(false);
            if (data.slug !== params.slug) {
                router.replace(`/tutoriales/${data.slug}`);
            }
        } else {
            toast({ title: "Error al Guardar", description: result.error || "No se pudo guardar.", variant: "destructive" });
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

    if (!tutorial) {
        return null;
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
                <Button asChild variant="outline"><Link href="/tutoriales"><ArrowLeft className="mr-2 h-4 w-4" /> Volver</Link></Button>
            </div>

            <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
                     {isEditMode && (
                        <Card>
                            <CardHeader><CardTitle>Editar Metadatos</CardTitle></CardHeader>
                            <CardContent className="space-y-4">
                                <FormField control={control} name="title" render={({ field }) => (
                                    <FormItem><FormLabel>Título</FormLabel><FormControl><Input {...field} onChange={handleTitleChange} /></FormControl><FormMessage /></FormItem>
                                )} />
                                <FormField control={control} name="slug" render={({ field }) => (
                                    <FormItem><FormLabel>URL (Slug)</FormLabel><FormControl><Input {...field} readOnly className="bg-muted/50" /></FormControl><FormMessage /></FormItem>
                                )} />
                                <FormField control={control} name="description" render={({ field }) => (
                                    <FormItem><FormLabel>Descripción</FormLabel><FormControl><Textarea {...field} /></FormControl><FormMessage /></FormItem>
                                )} />
                            </CardContent>
                        </Card>
                     )}
                    
                    <div className="space-y-8">
                        {fields.map((step, index) => (
                             <Card key={step.id} className="overflow-hidden">
                              <CardContent className="p-0">
                                <div className={cn("flex flex-col items-stretch", isEditMode ? "md:flex-col" : "md:flex-row")}>
                                    <div className={cn("w-full relative aspect-video md:aspect-auto", isEditMode ? "md:h-48" : "md:w-2/5")}>
                                        <Image
                                            src={isEditMode ? form.watch(`steps.${index}.imageSrc`) || 'https://placehold.co/800x500/e2e8f0/e2e8f0' : step.imageSrc || 'https://placehold.co/800x500.png'}
                                            alt={step.title}
                                            fill
                                            className="object-cover"
                                            onError={(e) => { e.currentTarget.src = 'https://placehold.co/800x500/e2e8f0/e2e8f0'; }}
                                        />
                                    </div>
                                    <div className="flex-1 p-6 space-y-3">
                                        <div className="flex items-center gap-4">
                                            <div className="flex-shrink-0 bg-primary text-primary-foreground rounded-full h-8 w-8 flex items-center justify-center font-bold">
                                                {index + 1}
                                            </div>
                                            {isEditMode ? (
                                                <FormField control={control} name={`steps.${index}.title`} render={({ field }) => (
                                                    <FormItem className="flex-grow"><FormControl><Input className="text-xl font-semibold border-0 border-b rounded-none px-1" {...field} /></FormControl><FormMessage /></FormItem>
                                                )}/>
                                            ) : (
                                                <h3 className="text-xl font-semibold">{step.title}</h3>
                                            )}
                                        </div>
                                        
                                        {isEditMode ? (
                                            <div className="space-y-4">
                                                <FormField control={control} name={`steps.${index}.imageSrc`} render={({ field }) => (
                                                    <FormItem><FormLabel className="text-xs">URL de Imagen</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                                                )}/>
                                                <FormField control={control} name={`steps.${index}.content`} render={({ field }) => (
                                                    <FormItem><FormLabel className="text-xs">Contenido</FormLabel><FormControl><QuillEditor theme="snow" value={field.value} onChange={field.onChange} modules={quillModules} className="bg-background" /></FormControl><FormMessage /></FormItem>
                                                )}/>
                                                 <Button type="button" variant="destructive" size="sm" onClick={() => remove(index)}><Trash2 className="mr-2 h-4 w-4"/>Eliminar Paso</Button>
                                            </div>
                                        ) : (
                                            <div className="prose prose-sm dark:prose-invert max-w-none text-muted-foreground" dangerouslySetInnerHTML={{ __html: step.content }} />
                                        )}
                                    </div>
                                </div>
                              </CardContent>
                            </Card>
                        ))}
                         {isEditMode && (
                            <Button type="button" variant="outline" onClick={() => append({ title: `Nuevo Paso ${fields.length + 1}`, content: '<p>Contenido...</p>', imageSrc: '' })}>
                                <PlusCircle className="mr-2 h-4 w-4" /> Añadir Paso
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

export default function TutorialPageWrapper() {
  return (
    <AppShell>
      <TutorialPageComponent />
    </AppShell>
  );
}
