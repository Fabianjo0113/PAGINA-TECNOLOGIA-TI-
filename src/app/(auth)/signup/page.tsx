"use client";

import React, { useState } from 'react';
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
import { UserPlus, Eye, EyeOff, LogIn } from 'lucide-react';
import { findPersonalByEmail } from '@/lib/actions';
import Image from 'next/image';
import Link from 'next/link';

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
      <Card className="w-full max-w-md shadow-xl border-none bg-transparent">
        <CardHeader className="text-center items-center p-0 mb-4">
           <Image src="https://i.ibb.co/vCGfnpGW/Recurso-7.png" alt="Logo Gerencia de TI" width={80} height={80} className="mb-4 md:hidden" />
          <CardTitle className="text-2xl font-bold flex items-center justify-center text-[#0ef]">
            <UserPlus className="mr-2 h-6 w-6" /> Crear Cuenta
          </CardTitle>
          <CardDescription className="text-gray-400 text-sm pt-2">Regístrate con tu correo corporativo.</CardDescription>
        </CardHeader>
        <CardContent className="p-0">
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
                        className="w-full p-3 bg-transparent border border-[#0ef] rounded-md text-white placeholder:text-gray-400 text-sm"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage className="text-red-400 text-xs"/>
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
                            className="w-full p-3 bg-transparent border border-[#0ef] rounded-md text-white placeholder:text-gray-400 text-sm"
                            {...field}
                          />
                        </FormControl>
                        <Button type="button" variant="ghost" size="icon" className="absolute top-1/2 right-2 -translate-y-1/2 h-7 w-7 text-gray-400 hover:text-[#0ef]" onClick={() => setShowPassword(!showPassword)}>
                            {showPassword ? <EyeOff className="h-4 w-4"/> : <Eye className="h-4 w-4"/>}
                        </Button>
                    </div>
                    <FormMessage className="text-red-400 text-xs"/>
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
                            className="w-full p-3 bg-transparent border border-[#0ef] rounded-md text-white placeholder:text-gray-400 text-sm"
                            {...field}
                          />
                        </FormControl>
                         <Button type="button" variant="ghost" size="icon" className="absolute top-1/2 right-2 -translate-y-1/2 h-7 w-7 text-gray-400 hover:text-[#0ef]" onClick={() => setShowConfirmPassword(!showConfirmPassword)}>
                            {showConfirmPassword ? <EyeOff className="h-4 w-4"/> : <Eye className="h-4 w-4"/>}
                        </Button>
                    </div>
                    <FormMessage className="text-red-400 text-xs"/>
                  </FormItem>
                )}
              />
               <Button type="submit" className="w-full p-3 bg-[#0ef] text-black font-bold rounded-md cursor-pointer transition-colors hover:bg-[#00c0cc]" disabled={isLoading}>
                 {isLoading ? "Registrando..." : (
                    <>
                        <LogIn className="mr-2 h-4 w-4"/>
                        Registrarse
                    </>
                 )}
              </Button>
            </form>
          </Form>
        </CardContent>
         <CardFooter className="p-0 mt-4 md:hidden">
            <p className="text-xs text-gray-400 w-full text-center">
              ¿Ya tienes cuenta?{' '}
              <Link href="/login" className="font-medium text-[#0ef] hover:underline">
                  Inicia sesión
              </Link>
            </p>
        </CardFooter>
      </Card>
  );
}


export default function SignupPage() {
    return (
        <div 
            className="h-screen flex items-center justify-center p-4 bg-cover bg-center bg-no-repeat"
            style={{backgroundImage: "url('https://images.unsplash.com/photo-1520607162513-77705c0f0d4a?q=80&w=2069&auto=format&fit=crop&ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D')"}}
        >
            <div className="absolute inset-0 bg-blue-900/50 backdrop-blur-sm" />
            <Card className="w-full max-w-md bg-card/80 backdrop-blur-xl border-white/20 shadow-2xl rounded-2xl z-10 animate-subtle-breathing p-8">
                <SignupForm />
                 <div className="text-center text-sm mt-6">
                    <span className="text-muted-foreground">¿Ya tienes una cuenta? </span>
                    <Link href="/login" className="font-semibold text-primary hover:underline">
                        Inicia sesión aquí
                    </Link>
                </div>
            </Card>
        </div>
    )
}
