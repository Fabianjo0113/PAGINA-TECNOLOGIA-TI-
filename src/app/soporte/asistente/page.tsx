
"use client";

import React, { useState, useRef } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Loader2, Wand2, Bot, Clipboard, Check, Image as ImageIcon, X } from 'lucide-react';
import { useAuth } from '@/hooks/use-auth';
import {
  GenerateSupportResponseInputSchema,
  type GenerateSupportResponseInput,
  type GenerateSupportResponseOutput,
} from '@/lib/schema';
import { generateSupportResponse } from '@/ai/flows/generate-support-response-flow';
import { PageHeader } from '@/components/page-header';
import { AppShell } from '@/components/app-shell';
import { useToast } from '@/hooks/use-toast';
import { Skeleton } from '@/components/ui/skeleton';
import Image from 'next/image';

function AsistenteSoportePageComponent() {
  const { userProfile } = useAuth();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [generatedResponse, setGeneratedResponse] = useState<GenerateSupportResponseOutput | null>(null);
  const [hasCopied, setHasCopied] = useState(false);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const form = useForm<GenerateSupportResponseInput>({
    resolver: zodResolver(GenerateSupportResponseInputSchema),
    defaultValues: {
      technicianName: userProfile?.displayName || '',
      userName: '',
      caseNumber: '',
      interactionType: 'initial_contact',
      issueSummary: '',
      screenshotDataUri: '',
    },
  });

  React.useEffect(() => {
    if (userProfile) {
      form.setValue('technicianName', userProfile.displayName || '');
    }
  }, [userProfile, form]);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      if (file) {
          const reader = new FileReader();
          reader.onloadend = () => {
              const dataUri = reader.result as string;
              setImagePreview(dataUri);
              form.setValue('screenshotDataUri', dataUri);
          };
          reader.readAsDataURL(file);
      }
  };

  const removeImage = () => {
      setImagePreview(null);
      form.setValue('screenshotDataUri', undefined);
      if(fileInputRef.current) {
        fileInputRef.current.value = '';
      }
  };

  const onSubmit = async (data: GenerateSupportResponseInput) => {
    setIsLoading(true);
    setGeneratedResponse(null);
    try {
      const response = await generateSupportResponse(data);
      setGeneratedResponse(response);
    } catch (error) {
      console.error("Error generating support response:", error);
      toast({
        title: 'Error de IA',
        description: 'No se pudo generar el guion. Inténtalo de nuevo.',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };
  
  const copyToClipboard = () => {
    if (generatedResponse?.script) {
        navigator.clipboard.writeText(generatedResponse.script);
        setHasCopied(true);
        toast({ title: 'Copiado', description: 'El guion ha sido copiado al portapapeles.' });
        setTimeout(() => setHasCopied(false), 2000);
    }
  };


  return (
    <div className="w-full space-y-6">
      <PageHeader
        title="Asistente de Soporte con IA"
        description="Genera guiones de comunicación profesionales basados en el protocolo de atención al usuario de Mutualser."
      />
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
        <Card>
          <CardHeader>
            <CardTitle>Generador de Guion</CardTitle>
            <CardDescription>Completa la información para que la IA cree el guion.</CardDescription>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                 <FormField
                  control={form.control}
                  name="technicianName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Tu Nombre (Técnico)</FormLabel>
                      <FormControl><Input {...field} readOnly className="bg-muted" /></FormControl>
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="userName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Nombre del Usuario</FormLabel>
                      <FormControl><Input {...field} placeholder="Ej: Carlos Pérez" /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                 <FormField
                  control={form.control}
                  name="caseNumber"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Número de Caso (Zonatic)</FormLabel>
                      <FormControl><Input {...field} placeholder="Ej: ZT-12345" /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="interactionType"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Tipo de Interacción</FormLabel>
                       <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl><SelectTrigger><SelectValue placeholder="Selecciona un tipo..." /></SelectTrigger></FormControl>
                        <SelectContent>
                          <SelectItem value="initial_contact">Comentario de Primer Contacto</SelectItem>
                          <SelectItem value="follow_up_advances">Seguimiento Avances del Caso</SelectItem>
                          <SelectItem value="follow_up_paused">Seguimiento Pausa del Caso</SelectItem>
                          <SelectItem value="follow_up_escalated">Seguimiento Escalamiento de Casos</SelectItem>
                          <SelectItem value="follow_up_resolved">Seguimiento Solución de Casos</SelectItem>
                          <SelectItem value="email_response">Respuesta por Correo</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="issueSummary"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Resumen del Problema/Avance</FormLabel>
                      <FormControl><Textarea {...field} placeholder="Ej: El usuario reporta que no puede acceder a la VPN..." /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                 <FormField
                  control={form.control}
                  name="screenshotDataUri"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Captura de Pantalla (Opcional)</FormLabel>
                      <FormControl>
                        <div>
                          <Button type="button" variant="outline" onClick={() => fileInputRef.current?.click()}>
                            <ImageIcon className="mr-2 h-4 w-4" />
                            Subir Imagen
                          </Button>
                          <Input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={handleFileChange} />
                        </div>
                      </FormControl>
                       {imagePreview && (
                        <div className="mt-2 relative w-fit">
                          <Image src={imagePreview} alt="Previsualización" width={200} height={120} className="rounded-md border object-contain"/>
                          <Button type="button" variant="destructive" size="icon" className="absolute -top-2 -right-2 h-6 w-6 rounded-full" onClick={removeImage}>
                            <X className="h-4 w-4"/>
                          </Button>
                        </div>
                       )}
                      <FormMessage />
                    </FormItem>
                  )}
                 />
                <Button type="submit" disabled={isLoading} className="w-full">
                  {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Wand2 className="mr-2 h-4 w-4" />}
                  {isLoading ? 'Generando...' : 'Generar Guion'}
                </Button>
              </form>
            </Form>
          </CardContent>
        </Card>
        
        <Card className="lg:sticky top-20">
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><Bot /> Guion Generado por IA</CardTitle>
          </CardHeader>
          <CardContent className="min-h-[300px]">
            {isLoading ? (
                <div className="space-y-4">
                    <Skeleton className="h-6 w-3/4" />
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-4 w-2/3" />
                    <Skeleton className="h-8 w-full mt-6" />
                </div>
            ) : generatedResponse ? (
                <div className="space-y-4">
                     <div className="bg-muted p-4 rounded-lg relative">
                        <Button variant="ghost" size="icon" className="absolute top-2 right-2 h-7 w-7" onClick={copyToClipboard}>
                           {hasCopied ? <Check className="h-4 w-4 text-green-500" /> : <Clipboard className="h-4 w-4" />}
                        </Button>
                        <h4 className="font-semibold mb-2">Guion Sugerido:</h4>
                        <p className="text-sm whitespace-pre-wrap">{generatedResponse.script}</p>
                    </div>
                     <div className="border-l-4 border-primary pl-4">
                        <h4 className="font-semibold text-sm">Puntos Clave a Recordar:</h4>
                        <ul className="list-disc list-inside text-sm text-muted-foreground mt-2 space-y-1">
                            {generatedResponse.keyPoints.map((point, index) => (
                                <li key={index}>{point}</li>
                            ))}
                        </ul>
                    </div>
                </div>
            ) : (
                <div className="flex flex-col items-center justify-center h-full text-center text-muted-foreground">
                    <p>El guion aparecerá aquí una vez que completes el formulario.</p>
                </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default function AsistenteSoportePage() {
    return (
        <AppShell>
            <AsistenteSoportePageComponent />
        </AppShell>
    );
}
