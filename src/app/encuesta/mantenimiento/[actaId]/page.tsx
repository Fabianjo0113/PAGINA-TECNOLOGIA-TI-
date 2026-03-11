
"use client";

import { useState, useEffect } from 'react';
import { useParams, useRouter, notFound } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { SatisfaccionMantenimientoSchema, type SatisfaccionMantenimientoData } from '@/lib/schema';
import { getActa, saveSatisfaccionMantenimiento } from '@/lib/actions';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Star, Loader2, Send } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import type { ActaData } from '@/lib/schema';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

export default function EncuestaPage() {
    const params = useParams<{ actaId: string }>();
    const router = useRouter();
    const { toast } = useToast();
    
    const [acta, setActa] = useState<(ActaData & { id: string }) | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const form = useForm<SatisfaccionMantenimientoData>({
        resolver: zodResolver(SatisfaccionMantenimientoSchema),
        defaultValues: {
            actaId: params.actaId,
            actaConsecutivo: '',
            resuelto: 'sin_respuesta',
            tiempoRespuesta: 'sin_respuesta',
            calidad: 0,
            comentarios: '',
        },
    });

    useEffect(() => {
        async function fetchActaData() {
            const actaData = await getActa(params.actaId);
            if (!actaData || actaData.encuestaCompletada) {
                notFound();
            }
            setActa(actaData);
            form.setValue('actaConsecutivo', actaData.consecutivo || 'N/A');
            setIsLoading(false);
        }
        fetchActaData();
    }, [params.actaId, form]);

    const onSubmit = async (data: SatisfaccionMantenimientoData) => {
        setIsSubmitting(true);
        const result = await saveSatisfaccionMantenimiento(data);
        setIsSubmitting(false);

        if (result.success && result.id) {
            toast({
                title: "¡Gracias por tu opinión!",
                description: "Tu encuesta ha sido enviada exitosamente.",
            });
            router.push(`/encuesta/mantenimiento/${params.actaId}/gracias`);
        } else {
            toast({
                title: "Error al enviar",
                description: result.error || "No se pudo guardar la encuesta.",
                variant: "destructive",
            });
        }
    };
    
    if (isLoading) {
        return (
            <div className="flex items-center justify-center min-h-screen">
                <Loader2 className="h-10 w-10 animate-spin text-primary" />
            </div>
        );
    }

    return (
        <div className="flex justify-center items-center min-h-screen bg-background p-4">
            <Card className="w-full max-w-2xl">
                <CardHeader>
                    <CardTitle>Encuesta de Satisfacción del Servicio</CardTitle>
                    <CardDescription>
                        Tu opinión es muy importante para nosotros. Por favor, tómate un momento para calificar el mantenimiento realizado.
                    </CardDescription>
                    <div className="pt-2 text-sm text-muted-foreground">
                        <p><strong>Acta de Referencia:</strong> {acta?.consecutivo}</p>
                        <p><strong>Fecha del Mantenimiento:</strong> {acta?.fechaMantenimiento ? format(new Date(acta.fechaMantenimiento), "PPP", { locale: es }) : 'N/A'}</p>
                    </div>
                </CardHeader>
                <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)}>
                        <CardContent className="space-y-8">
                            <FormField
                                control={form.control}
                                name="resuelto"
                                render={({ field }) => (
                                    <FormItem className="space-y-3">
                                        <FormLabel>1. ¿El servicio de mantenimiento resolvió su problema o solicitud?</FormLabel>
                                        <FormControl>
                                            <RadioGroup onValueChange={field.onChange} value={field.value} className="flex gap-4">
                                                <FormItem className="flex items-center space-x-2"><FormControl><RadioGroupItem value="si" /></FormControl><FormLabel className="font-normal">Sí</FormLabel></FormItem>
                                                <FormItem className="flex items-center space-x-2"><FormControl><RadioGroupItem value="no" /></FormControl><FormLabel className="font-normal">No</FormLabel></FormItem>
                                            </RadioGroup>
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name="tiempoRespuesta"
                                render={({ field }) => (
                                    <FormItem className="space-y-3">
                                        <FormLabel>2. ¿El tiempo de respuesta del técnico fue adecuado?</FormLabel>
                                        <FormControl>
                                            <RadioGroup onValueChange={field.onChange} value={field.value} className="flex gap-4">
                                                <FormItem className="flex items-center space-x-2"><FormControl><RadioGroupItem value="si" /></FormControl><FormLabel className="font-normal">Sí</FormLabel></FormItem>
                                                <FormItem className="flex items-center space-x-2"><FormControl><RadioGroupItem value="no" /></FormControl><FormLabel className="font-normal">No</FormLabel></FormItem>
                                            </RadioGroup>
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name="calidad"
                                render={({ field }) => (
                                    <FormItem className="space-y-3">
                                        <FormLabel>3. ¿Cómo calificaría la calidad del servicio recibido?</FormLabel>
                                        <FormControl>
                                            <div className="flex items-center gap-2">
                                                {[1, 2, 3, 4, 5].map((star) => (
                                                    <Star
                                                        key={star}
                                                        className={cn("h-8 w-8 cursor-pointer transition-colors", (field.value || 0) >= star ? "text-yellow-400 fill-yellow-400" : "text-gray-300 hover:text-yellow-300")}
                                                        onClick={() => field.onChange(star)}
                                                    />
                                                ))}
                                            </div>
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name="comentarios"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>4. Comentarios adicionales (opcional)</FormLabel>
                                        <FormControl>
                                            <Textarea placeholder="Sus comentarios nos ayudan a mejorar..." {...field} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                        </CardContent>
                        <CardFooter>
                            <Button type="submit" className="w-full" disabled={isSubmitting}>
                                {isSubmitting ? (
                                    <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Enviando...</>
                                ) : (
                                    <><Send className="mr-2 h-4 w-4" /> Enviar Encuesta</>
                                )}
                            </Button>
                        </CardFooter>
                    </form>
                </Form>
            </Card>
        </div>
    );
}
