
"use client";

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { createUserWithEmailAndPassword, updateProfile } from 'firebase/auth';
import { auth, db } from '@/lib/firebase';
import { doc, setDoc, Timestamp } from 'firebase/firestore';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { UserPlus, Eye, EyeOff, LogIn, Loader2 } from 'lucide-react';
import { findPersonalByEmail } from '@/lib/actions';
import Image from 'next/image';
import Link from 'next/link';
import { motion } from 'framer-motion';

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

export function SignupForm({ onSignupSuccess }: SignupFormProps) {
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
      } else if (personalData?.descripcion_cargo?.toUpperCase().includes('AUXILIAR DE SERVICIO TI')) {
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
        cargo: isSuperAdmin ? 'Administrador del Sistema' : (personalData?.descripcion_cargo || "Sin Cargo"),
        documentoIdentidad: personalData?.identificacion || '',
        role: userRole,
      });
      
      toast({
        title: "Cuenta Creada Exitosamente",
        description: "¡Bienvenido! Ahora puedes iniciar sesión.",
      });

      if (onSignupSuccess) {
        onSignupSuccess();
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
    <>
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <FormField
            control={form.control}
            name="email"
            render={({ field }) => (
              <FormItem>
                <FormControl>
                  <Input 
                    type="email" 
                    placeholder="Correo electrónico" 
                    className="h-12 text-base"
                    {...field}
                  />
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
                <div className="relative">
                    <FormControl>
                      <Input 
                        type={showPassword ? "text" : "password"} 
                        placeholder="Contraseña" 
                        className="h-12 text-base pr-10"
                        {...field}
                      />
                    </FormControl>
                    <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute inset-y-0 right-0 px-3 flex items-center text-muted-foreground">
                        {showPassword ? <EyeOff className="h-5 w-5"/> : <Eye className="h-5 w-5"/>}
                    </button>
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
                 <div className="relative">
                    <FormControl>
                      <Input 
                        type={showConfirmPassword ? "text" : "password"} 
                        placeholder="Confirmar Contraseña" 
                        className="h-12 text-base pr-10"
                        {...field}
                      />
                    </FormControl>
                     <button type="button" onClick={() => setShowConfirmPassword(!showConfirmPassword)} className="absolute inset-y-0 right-0 px-3 flex items-center text-muted-foreground">
                        {showConfirmPassword ? <EyeOff className="h-5 w-5"/> : <Eye className="h-5 w-5"/>}
                    </button>
                </div>
                <FormMessage />
              </FormItem>
            )}
          />
           <Button type="submit" className="w-full h-12 text-base" disabled={isLoading}>
             {isLoading ? <><Loader2 className="mr-2 h-4 w-4 animate-spin"/> Registrando...</> : "Registrarse"}
          </Button>
        </form>
      </Form>
    </>
  );
}

export default function SignupPage() {
    const router = useRouter();

    return (
        <div 
            className="h-screen flex flex-col items-center justify-center p-4 bg-cover bg-center bg-no-repeat"
            style={{backgroundImage: "url('https://images.unsplash.com/photo-1520607162513-77705c0f0d4a?q=80&w=2069&auto=format&fit=crop&ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D')"}}
        >
            <div className="absolute inset-0 bg-blue-900/50 backdrop-blur-sm" />
            <div className="relative z-10 w-full max-w-md flex flex-col flex-grow justify-center">
                <Card className="w-full bg-card/80 backdrop-blur-xl border-white/20 shadow-2xl rounded-2xl animate-subtle-breathing">
                     <CardHeader className="text-center p-6">
                        <motion.div layoutId="logo">
                             <img 
                                src="https://i.ibb.co/VWKHwtkh/logo-mutualser.png"
                                alt="Logo Mutual SER" 
                                width={120} 
                                height={120} 
                                className="mx-auto mb-4"
                            />
                        </motion.div>
                        <CardTitle className="text-2xl font-bold flex items-center justify-center">
                           <UserPlus className="mr-2 h-6 w-6" /> Crear Cuenta
                        </CardTitle>
                        <CardDescription>
                           Regístrate con tu correo corporativo.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="p-6 pt-0">
                        <SignupForm onSignupSuccess={() => router.push('/login')} />
                    </CardContent>
                    <CardFooter className="flex justify-center p-6 pt-0">
                        <p className="text-sm text-muted-foreground">
                            ¿Ya tienes una cuenta?{' '}
                            <Link href="/login" className="font-semibold text-primary hover:underline">
                                Inicia sesión aquí
                            </Link>
                        </p>
                    </CardFooter>
                </Card>
            </div>
             <footer className="relative z-10 w-full p-4 text-center text-xs text-white/50">
                © 2025 Mutualser EPS. Todos los Derechos Reservados. Desarrollado por Fabian Carbal & Jose Dominguez.
            </footer>
        </div>
    )
}
