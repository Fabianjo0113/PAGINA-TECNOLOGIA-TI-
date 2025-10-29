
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
import { Loader2, Save, ArrowLeft, Edit, Workflow, Truck, FileCog, Signature, Database, Search } from 'lucide-react';
import { useRouter, notFound } from 'next/navigation';
import { getPresentationBySlug, savePresentation } from '@/lib/actions';
import { PageHeader } from '@/components/page-header';
import Link from 'next/link';
import { Switch } from '@/components/ui/switch';
import { useAuth } from '@/hooks/use-auth';
import { Label } from '@/components/ui/label';
import { QuillEditor } from '@/components/quill-editor';
import mermaid from 'mermaid';
import { Skeleton } from '@/components/ui/skeleton';
import { Progress } from '@/components/ui/progress';
import { CheckCircle, AlertTriangle, Cloud } from 'lucide-react';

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

const slug = 'remisiones';

const flowchartDefinition = `
graph TD
    subgraph creacion [Creación]
        A[Admin crea Remisión] --> B{Completa Origen y Destino};
        B --> C[Añade elementos a enviar];
        C --> D[Firma digitalmente la entrega];
    end
    subgraph transito [Tránsito]
        D --> E(Remisión guardada como 'Pendiente');
        E --> F[Transporte físico de los elementos];
    end
    subgraph recepcion [Recepción]
        F --> G[Usuario busca en 'Gestión de Remisiones'];
        G --> H{Selecciona Remisión Pendiente};
        H --> I[Verifica los elementos recibidos];
        I --> J[Completa datos y firma la recepción];
        J --> K(Remisión actualizada a 'Recibido');
        K --> L((Fin del Proceso));
    end
`;

mermaid.initialize({
  startOnLoad: false,
  theme: 'base',
  themeVariables: {
    background: '#ffffff',
    primaryColor: '#F8F9FA', 
    primaryTextColor: '#1C2B3A', 
    primaryBorderColor: '#DEE2E6', 
    lineColor: '#3B82F6', 
    textColor: '#030712', 
    fontSize: '14px',
    clusterBkg: '#FFFFFF', 
    clusterBorder: '#DEE2E6', 
  }
});


export default function RemisionesPresentationPage() {
    const { toast } = useToast();
    const router = useRouter();
    const [presentationId, setPresentationId] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [isDataLoading, setIsDataLoading] = useState(true);
    const [isEditMode, setIsEditMode] = useState(false);
    const { user } = useAuth();
    const isAdmin = user?.email === 'soporteti.mutualser@gmail.com';
    const diagramRef = React.useRef<HTMLDivElement>(null);
    const [loadingDiagram, setLoadingDiagram] = React.useState(true);

    const form = useForm<PresentationData>({
        resolver: zodResolver(PresentationSchema),
    });

    const { control, reset, setValue } = form;

    const fetchOrCreatePresentation = React.useCallback(async () => {
        setIsDataLoading(true);
        let data = await getPresentationBySlug(slug);

        if (!data) {
            const defaultContent = {
                title: 'Informe: Módulo de Remisiones',
                slug: slug,
                description: 'Formaliza y documenta el traslado de equipos entre sedes o bodegas, garantizando la trazabilidad.',
                sections: [
                    {
                        title: 'Justificación y Alcance',
                        content: `<p>La necesidad de mover activos tecnológicos entre oficinas es constante. Anteriormente, este proceso carecía de un registro formal, lo que dificultaba el seguimiento y aumentaba el riesgo de pérdidas. El módulo de Remisiones establece un protocolo digital que documenta cada envío con firmas de entrega y recepción, creando un historial auditable.</p>`
                    },
                    {
                        title: 'Flujo del Proceso',
                        content: `<div class="mermaid-placeholder" data-definition="${flowchartDefinition}"></div>`
                    },
                    {
                        title: 'Componentes y Funcionalidades',
                        content: `
                            <ul>
                                <li><strong>Formulario de Creación:</strong> Permite detallar origen, destino, y los elementos a enviar.</li>
                                <li><strong>Firmas Digitales:</strong> Captura las firmas de quien entrega y quien recibe.</li>
                                <li><strong>Historial y Estados:</strong> Registro de remisiones por estado ('Pendiente', 'Recibido').</li>
                                <li><strong>Gestión de Recepción:</strong> Interfaz para confirmar la recepción de los elementos.</li>
                            </ul>`
                    },
                    {
                        title: 'Estado y Proyección',
                        content: `
                            <p><strong>Progreso: 100% Funcional</strong></p>
                            <ul>
                                <li>Formulario de creación de remisiones.</li>
                                <li>Historial de remisiones con estados.</li>
                                <li>Módulo de gestión para confirmar recepción.</li>
                                <li>Captura y visualización de firmas digitales.</li>
                            </ul>
                            <h4 style="margin-top: 1rem; font-weight: bold;">Proyección Futura:</h4>
                             <ul>
                                <li>Notificaciones automáticas al crear o recibir una remisión.</li>
                                <li>Integración con inventario para actualizar ubicación de activos.</li>
                                <li>Reportes de traslados.</li>
                            </ul>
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
    }, [reset]);

    useEffect(() => {
        fetchOrCreatePresentation();
    }, [fetchOrCreatePresentation]);

    useEffect(() => {
        if (!isDataLoading && !isEditMode) {
            const placeholders = document.querySelectorAll('.mermaid-placeholder');
            placeholders.forEach((placeholder, index) => {
                const definition = placeholder.getAttribute('data-definition');
                if (definition) {
                    const diagramId = `mermaid-diagram-${index}`;
                    mermaid.render(diagramId, definition)
                        .then(({ svg }) => {
                            placeholder.innerHTML = svg;
                        })
                        .catch(e => {
                            console.error(e);
                            placeholder.innerHTML = 'Error al renderizar el diagrama.';
                        });
                }
            });
        }
    }, [isDataLoading, isEditMode, form.watch('sections')]);

    const onSubmit = async (data: PresentationData) => {
        if (!presentationId) return;
        setIsLoading(true);
        const result = await savePresentation(data, presentationId);
        setIsLoading(false);

        if (result.success) {
            toast({ title: "Presentación Actualizada" });
            setIsEditMode(false);
            if (data.slug !== slug) {
                router.replace(`/presentacion/${data.slug}`);
            }
        } else {
            toast({ title: "Error al Guardar", variant: "destructive" });
        }
    };

    const quillModules = useMemo(() => ({
        toolbar: [
            [{ 'header': [1, 2, 3, false] }],
            ['bold', 'italic', 'underline', 'strike', 'blockquote'],
            [{'list': 'ordered'}, {'list': 'bullet'}],
            ['link', 'image'],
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
                    {isEditMode && (
                        <div className="p-4 border rounded-lg bg-muted/50 space-y-4">
                            <FormField control={control} name="title" render={({ field }) => (
                                <FormItem><FormLabel>Título</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                            )} />
                            <FormField control={control} name="description" render={({ field }) => (
                                <FormItem><FormLabel>Descripción</FormLabel><FormControl><Textarea {...field} /></FormControl><FormMessage /></FormItem>
                            )} />
                        </div>
                    )}

                    <div className="space-y-4">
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
