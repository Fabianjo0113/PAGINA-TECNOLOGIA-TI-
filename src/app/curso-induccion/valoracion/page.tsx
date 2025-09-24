
"use client";

import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { ArrowLeft, Send } from 'lucide-react';
import { CourseProgressIndicator } from "@/components/course-progress-indicator";
import { LessonCompletionButton } from "@/components/lesson-completion-button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useForm } from "react-hook-form";
import { z } from 'zod';
import { zodResolver } from "@hookform/resolvers/zod";
import { useToast } from "@/hooks/use-toast";


const valoracionSchema = z.object({
  material: z.string().min(1, "Este campo es obligatorio."),
  metodologia: z.string().min(1, "Este campo es obligatorio."),
  utilidad: z.string().min(1, "Este campo es obligatorio."),
  sugerencias: z.string().optional(),
});

type ValoracionFormValues = z.infer<typeof valoracionSchema>;

export default function ValoracionPage() {
  const { toast } = useToast();
  const form = useForm<ValoracionFormValues>({
    resolver: zodResolver(valoracionSchema),
  });

  const onSubmit = (data: ValoracionFormValues) => {
    console.log(data);
    toast({
      title: "Valoración Enviada",
      description: "Gracias por tus comentarios. Nos ayudan a mejorar.",
    });
    form.reset();
  };

  const options = ["Excelente", "Bueno", "Regular", "Malo"];

  return (
    <div className="w-full space-y-8">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">Valoración de la Inducción General</h1>
        <Button asChild variant="outline">
          <Link href="/curso-induccion/sistemas">
            <ArrowLeft className="mr-2 h-4 w-4" /> Volver al Campus
          </Link>
        </Button>
      </div>

      <Card>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)}>
            <CardHeader>
              <CardTitle>Tu Opinión es Importante</CardTitle>
              <CardDescription>
                Por favor, ayúdanos a mejorar calificando tu experiencia en este curso de inducción.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
                <FormField
                  control={form.control}
                  name="material"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>El material didáctico utilizado fue: <span className="text-destructive">*</span></FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger><SelectValue placeholder="Selecciona una opción..." /></SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {options.map(o => <SelectItem key={o} value={o}>{o}</SelectItem>)}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                 <FormField
                  control={form.control}
                  name="metodologia"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>La Metodología utilizada fue: <span className="text-destructive">*</span></FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger><SelectValue placeholder="Selecciona una opción..." /></SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {options.map(o => <SelectItem key={o} value={o}>{o}</SelectItem>)}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                 <FormField
                  control={form.control}
                  name="utilidad"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>La utilidad del tema aprendido fue: <span className="text-destructive">*</span></FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger><SelectValue placeholder="Selecciona una opción..." /></SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {options.map(o => <SelectItem key={o} value={o}>{o}</SelectItem>)}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="sugerencias"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Sugerencias y/o Felicitaciones:</FormLabel>
                      <FormControl>
                        <Textarea placeholder="Escribe tus comentarios aquí..." {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
            </CardContent>
            <CardFooter className="flex justify-end">
                <Button type="submit">
                    <Send className="mr-2 h-4 w-4" />
                    Enviar Valoración
                </Button>
            </CardFooter>
          </form>
        </Form>
      </Card>

      <CourseProgressIndicator />

      <div className="flex justify-between items-center">
          <Button asChild variant="outline">
              <Link href="/curso-induccion/foro">
                <ArrowLeft className="mr-2 h-4 w-4" /> Lección Anterior
              </Link>
          </Button>
          <LessonCompletionButton lessonId="valoracion" nextLessonUrl="/curso-induccion/evaluacion" />
      </div>
    </div>
  );
}
