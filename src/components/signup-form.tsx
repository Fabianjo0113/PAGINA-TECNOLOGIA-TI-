"use client";

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { createUserWithEmailAndPassword, updateProfile } from 'firebase/auth';
import { auth, db } from '@/lib/firebase';
import { doc, setDoc, Timestamp } from 'firebase/firestore';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { UserPlus, Eye, EyeOff } from 'lucide-react';
import { findPersonalByEmail } from '@/lib/actions';
import Image from 'next/image';

const ADMIN_EMAIL = 'soporteti.mutualser@gmail.com';

const signupSchema = z.object({
  email: z.string().email({ message: "Por favor ingrese un correo válido." }),
  password: z.string().min(6, { message: "La contraseña debe tener al menos 6 caracteres." }),
  confirmPassword: z.string(),
}).refine(data => data.password === data.confirmPassword, {
  message: "Las contraseñas no coinciden.",
  path: ["confirmPassword"],
});

type SignupFormValues = z.infer<typeof signupSchema>;

interface SignupFormProps {
    onSignupSuccess?: () => void;
}

export default function SignupForm({ onSignupSuccess }: SignupFormProps) {
  const router = useRouter();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const form = useForm<SignupFormValues>({
    resolver: zodResolver(signupSchema),
    defaultValues: {
      email: '',
      password: '',
      confirmPassword: '',
    },
  });

  const onSubmit = async (data: SignupFormValues) => {
    setIsLoading(true);
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, data.email, data.password);
      const user = userCredential.user;

      const personalData = await findPersonalByEmail(user.email!);
      const displayName = personalData ? `${personalData.nombres || ''} ${personalData.apellidos || ''}`.trim() : user.email!.split('@')[0];
      const isSuperAdmin = user.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase();
      
      let userRole = 'usuario';
      if (isSuperAdmin) {
        userRole = 'admin';
      } else if (personalData?.cargo?.toUpperCase().includes('AUXILIAR DE SERVICIO TI')) {
        userRole = 'tecnico';
      }

      await updateProfile(user, { displayName });

      await setDoc(doc(db, "users", user.uid), {
        email: user.email,
        createdAt: Timestamp.now(),
        displayName: displayName,
        photoURL: user.photoURL || '',
        firstName: personalData?.nombres || '',
        lastName: personalData?.apellidos || '',
        cargo: isSuperAdmin ? 'Administrador del Sistema' : (personalData?.cargo || "Sin Cargo"),
        documentoIdentidad: personalData?.identificacion || '',
        role: userRole,
      });
      
      toast({
        title: "Cuenta Creada Exitosamente",
        description: "¡Bienvenido! Ahora puedes iniciar sesión.",
      });

      if (onSignupSuccess) {
        onSignupSuccess();
      } else {
        router.push('/login');
      }

    } catch (error: any) {
      let errorMessage = "Ocurrió un error al crear la cuenta.";
      if (error.code === 'auth/email-already-in-use') {
        errorMessage = "Este correo electrónico ya está registrado.";
      }
      console.error("Signup error details:", error);
      toast({
        title: "Error al Registrarse",
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
      <Card className="w-full max-w-md shadow-xl border-none">
        <CardHeader className="text-center items-center">
          <Image src="https://i.ibb.co/vCGfnpGW/Recurso-7.png" alt="Logo Gerencia de TI" width={80} height={80} className="mb-4" />
          <CardTitle className="text-2xl font-bold flex items-center justify-center">
            <UserPlus className="mr-2 h-6 w-6" /> Crear Cuenta
          </CardTitle>
          <CardDescription>Regístrate con tu correo corporativo.</CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Correo Electrónico Corporativo</FormLabel>
                    <FormControl>
                      <Input type="email" placeholder="tu.usuario@mutualser.com" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="password"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Contraseña</FormLabel>
                    <div className="relative">
                        <FormControl>
                          <Input type={showPassword ? "text" : "password"} placeholder="••••••••" {...field} />
                        </FormControl>
                        <Button type="button" variant="ghost" size="icon" className="absolute top-1/2 right-2 -translate-y-1/2 h-7 w-7" onClick={() => setShowPassword(!showPassword)}>
                            {showPassword ? <EyeOff className="h-4 w-4"/> : <Eye className="h-4 w-4"/>}
                        </Button>
                    </div>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="confirmPassword"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Confirmar Contraseña</FormLabel>
                     <div className="relative">
                        <FormControl>
                          <Input type={showConfirmPassword ? "text" : "password"} placeholder="••••••••" {...field} />
                        </FormControl>
                         <Button type="button" variant="ghost" size="icon" className="absolute top-1/2 right-2 -translate-y-1/2 h-7 w-7" onClick={() => setShowConfirmPassword(!showConfirmPassword)}>
                            {showConfirmPassword ? <EyeOff className="h-4 w-4"/> : <Eye className="h-4 w-4"/>}
                        </Button>
                    </div>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <Button type="submit" className="w-full" disabled={isLoading}>
                {isLoading ? "Registrando..." : "Registrarse"}
              </Button>
            </form>
          </Form>
        </CardContent>
        {!onSignupSuccess && (
            <CardFooter className="flex flex-col items-center space-y-2">
                <p className="text-sm text-muted-foreground">
                    ¿Ya tienes una cuenta?{' '}
                    <Link href="/login" className="font-medium text-primary hover:underline">
                    Inicia sesión aquí
                    </Link>
                </p>
            </CardFooter>
        )}
      </Card>
  );
}
