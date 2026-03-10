
"use client";

import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { DocumentoSchema, type DocumentoData } from '@/lib/schema';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Save, ArrowLeft, Edit } from 'lucide-react';
import { useRouter, useParams, notFound } from 'next/navigation';
import { getDocumentoBySlug, saveDocumento, getUserProfile } from '@/lib/actions';
import { PageHeader } from '@/components/page-header';
import Link from 'next/link';
import { Switch } from '@/components/ui/switch';
import { useAuth } from '@/hooks/use-auth';
import { Label } from '@/components/ui/label';
import { AppShell } from '@/components/app-shell';
import { Card, CardContent } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';

function DocumentoPageComponent() {
    const { toast } = useToast();
    const router = useRouter();
    const params = useParams<{ slug: string }>();
    const [documentoId, setDocumentoId] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [isDataLoading, setIsDataLoading] = useState(true);
    const [isEditMode, setIsEditMode] = useState(false);
    const { user } = useAuth();
    const [isAdmin, setIsAdmin] = useState(false);

    const form = useForm<DocumentoData>({
        resolver: zodResolver(DocumentoSchema),
    });

    const { control, reset, setValue } = form;
    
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
        async function fetchDocumento() {
            setIsDataLoading(true);
            const data = await getDocumentoBySlug(params.slug as string);
            if (!data) {
                notFound();
                return;
            }
            reset(data);
            setDocumentoId(data.id);
            setIsDataLoading(false);
        }
        fetchDocumento();
    }, [params.slug, reset, router, toast]);

    const onSubmit = async (data: DocumentoData) => {
        if (!documentoId || !isAdmin) return;
        setIsLoading(true);
        const result = await saveDocumento(data, documentoId);
        setIsLoading(false);
        if (result.success) {
            toast({ title: "Documento Actualizado", description: "Los cambios han sido guardados." });
            setIsEditMode(false);
            if (data.slug !== params.slug) {
                router.replace(`/documentacion/${data.slug}`);
            }
        } else {
            toast({ title: "Error al Guardar", description: result.error || "No se pudo guardar el documento.", variant: "destructive" });
        }
    };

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
                <Button asChild variant="outline"><Link href="/documentacion"><ArrowLeft className="mr-2 h-4 w-4" /> Volver</Link></Button>
            </div>
            
            <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                    <Card>
                        <CardContent className="pt-6">
                             {isEditMode ? (
                                <div className="space-y-4">
                                    <FormField control={control} name="content" render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Contenido del Documento (HTML)</FormLabel>
                                            <FormControl>
                                                <Textarea
                                                    value={field.value}
                                                    onChange={field.onChange}
                                                    className="bg-background min-h-[400px] font-mono"
                                                    placeholder="Escribe el contenido HTML aquí..."
                                                />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )} />
                                     <div className="flex justify-end">
                                         <Button type="submit" disabled={isLoading} size="lg">
                                             {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                                             Guardar Cambios
                                        </Button>
                                    </div>
                                </div>
                            ) : (
                                <div className="prose dark:prose-invert max-w-none" dangerouslySetInnerHTML={{ __html: form.getValues('content') }} />
                            )}
                        </CardContent>
                    </Card>
                </form>
            </Form>
        </div>
    );
}


export default function DocumentoPage() {
    return (
        <AppShell>
            <DocumentoPageComponent />
        </AppShell>
    )
}
