
"use client";

import React, { useState, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { DocumentoSchema, type DocumentoData } from '@/lib/schema';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Save, X } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { saveDocumento } from '@/lib/actions/documentacion';
import { PageHeader } from '@/components/page-header';
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { AppShell } from '@/components/app-shell';

function CreateDocumentoPageComponent() {
    const { toast } = useToast();
    const router = useRouter();
    const [isLoading, setIsLoading] = useState(false);
    
    const form = useForm<DocumentoData>({
        resolver: zodResolver(DocumentoSchema),
        defaultValues: {
            title: '',
            slug: '',
            description: '',
            content: '<p>Empieza a escribir aquí el contenido del documento...</p>',
            tags: [],
        },
    });

    const { control, handleSubmit, setValue } = form;

    const handleTitleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const title = e.target.value;
        setValue('title', title);
        const slug = title.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
        setValue('slug', slug);
    };

    const onSubmit = async (data: DocumentoData) => {
        setIsLoading(true);
        const result = await saveDocumento(data);
        setIsLoading(false);

        if (result.success && result.slug) {
            toast({
                title: "Documento Guardado",
                description: "El nuevo documento técnico ha sido creado.",
            });
            router.push(`/documentacion/${result.slug}`);
        } else {
            toast({
                title: "Error al Guardar",
                description: result.error || "No se pudo guardar el documento.",
                variant: "destructive",
            });
        }
    };
    
    return (
        <div className="w-full space-y-6">
            <Form {...form}>
                <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
                    <div className="flex justify-between items-center">
                        <PageHeader
                            title="Crear Documento Técnico"
                            description="Añade un nuevo manual, guía o política al repositorio."
                        />
                        <div className="flex gap-2">
                           <Button type="button" variant="outline" onClick={() => router.back()}>
                                <X className="mr-2 h-4 w-4" /> Cancelar
                            </Button>
                             <Button type="submit" disabled={isLoading}>
                                {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                                Publicar Documento
                            </Button>
                        </div>
                    </div>
                    
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                        <div className="lg:col-span-2 space-y-4">
                             <Card>
                                <CardHeader><CardTitle>Contenido Principal</CardTitle></CardHeader>
                                <CardContent>
                                    <FormField
                                        control={control}
                                        name="content"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel>Contenido (HTML)</FormLabel>
                                                <FormControl>
                                                    <Textarea
                                                        value={field.value}
                                                        onChange={field.onChange}
                                                        className="bg-background min-h-[400px] font-mono"
                                                        placeholder="<p>Empieza a escribir aquí...</p>"
                                                    />
                                                </FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                </CardContent>
                             </Card>
                        </div>
                         <div className="lg:col-span-1 space-y-6">
                            <Card>
                                <CardHeader><CardTitle>Detalles</CardTitle></CardHeader>
                                <CardContent className="space-y-4">
                                     <FormField control={control} name="title" render={({ field }) => (
                                        <FormItem><FormLabel>Título</FormLabel><FormControl><Input {...field} onChange={handleTitleChange} /></FormControl><FormMessage /></FormItem>
                                     )} />
                                     <FormField control={control} name="slug" render={({ field }) => (
                                        <FormItem><FormLabel>URL (Slug)</FormLabel><FormControl><Input {...field} readOnly className="bg-muted/50" /></FormControl><FormMessage /></FormItem>
                                     )} />
                                      <FormField control={control} name="description" render={({ field }) => (
                                        <FormItem><FormLabel>Descripción Corta</FormLabel><FormControl><Textarea {...field} /></FormControl><FormMessage /></FormItem>
                                     )} />
                                </CardContent>
                            </Card>
                        </div>
                    </div>
                </form>
            </Form>
        </div>
    );
}

export default function CreateDocumentoPage() {
    return (
        <AppShell>
            <CreateDocumentoPageComponent />
        </AppShell>
    );
}
