
"use client";

import React, { useState } from 'react';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { Mail, ArrowLeft, Loader2 } from 'lucide-react';
import { sendPasswordResetLink } from '@/lib/actions';

const forgotPasswordSchema = z.object({
  email: z.string().email({ message: "Por favor ingrese un correo válido." }),
});

type ForgotPasswordFormValues = z.infer<typeof forgotPasswordSchema>;

export default function ForgotPasswordPage() {
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);

  const form = useForm<ForgotPasswordFormValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: {
      email: '',
    },
  });

  const onSubmit = async (data: ForgotPasswordFormValues) => {
    setIsLoading(true);
    const result = await sendPasswordResetLink(data.email);
    setIsLoading(false);
    
    // We always show a generic success message to the user
    toast({
      title: "Solicitud Enviada",
      description: result.message,
    });
    setIsSubmitted(true);
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-background p-4">
      <Card className="w-full max-w-md shadow-xl">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl font-bold flex items-center justify-center">
            <Mail className="mr-2 h-6 w-6" /> Restablecer Contraseña
          </CardTitle>
          <CardDescription>
            {isSubmitted 
              ? "El enlace ha sido enviado. Por favor, revisa tu bandeja de entrada."
              : "Ingresa tu correo electrónico para recibir un enlace de restablecimiento."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isSubmitted ? (
             <div className="text-center p-4 bg-green-50 border border-green-200 rounded-md">
                <p className="text-sm text-green-800">
                    Si tu correo está registrado, recibirás un enlace para restablecer tu contraseña en los próximos minutos. No olvides revisar tu carpeta de spam.
                </p>
             </div>
          ) : (
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                <FormField
                  control={form.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Correo Electrónico</FormLabel>
                      <FormControl>
                        <Input type="email" placeholder="tu@correo.com" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <Button type="submit" className="w-full" disabled={isLoading}>
                  {isLoading ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Enviando...</> : "Enviar Enlace de Restablecimiento"}
                </Button>
              </form>
            </Form>
          )}
        </CardContent>
        <CardFooter className="flex flex-col items-center space-y-2">
          <Button variant="link" asChild>
            <Link href="/login" className="font-medium text-primary hover:underline">
              <ArrowLeft className="mr-2 h-4 w-4" /> Volver a Iniciar Sesión
            </Link>
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}

    