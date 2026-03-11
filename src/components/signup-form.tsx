
"use client";

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { initializeApp, deleteApp } from 'firebase/app';
import { getAuth, createUserWithEmailAndPassword, updateProfile } from 'firebase/auth';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Form, FormControl, FormField, FormItem, FormMessage } from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { UserPlus, Eye, EyeOff, LogIn, Loader2 } from 'lucide-react';
import { findPersonalByEmail, findUserByEmail, createUserProfile } from '@/lib/actions';
import Image from 'next/image';
import { AnimatedBackground } from '@/components/ui/animated-background';
import { AnimatedParticles } from '@/components/ui/animated-particles';
import type { UserProfileData } from '@/lib/schema';
import { firebaseConfig } from '@/firebase/config';


const ADMIN_EMAIL = 'soporteti.mutualser@gmail.com';

const signupSchema = z.object({
  email: z.string().email({ message: "Por favor, introduce un correo válido." }),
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
    const tempAppName = `temp-signup-${Date.now()}`;
    const tempApp = initializeApp(firebaseConfig, tempAppName);

    try {
      const tempAuth = getAuth(tempApp);
      const userCredential = await createUserWithEmailAndPassword(tempAuth, data.email, data.password);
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

      const newProfileData: Omit<UserProfileData, 'id' | 'createdAt'> = {
          email: user.email!,
          displayName: displayName,
          photoURL: user.photoURL || '',
          role: [userRole],
          firstName: personalData?.nombres || '',
          lastName: personalData?.apellidos || '',
          cargo: isSuperAdmin ? 'Administrador del Sistema' : (personalData?.descripcion_cargo || "Sin Cargo"),
          documentoIdentidad: personalData?.identificacion || '',
          dependencia: personalData?.nombre_centro_costo || '',
          nombreSuperior: '',
          cargoSuperior: '',
          individualPermissions: [],
          location: '',
          phoneNumber: '',
      };

      const profileResult = await createUserProfile(user.uid, newProfileData);
        
      if (!profileResult.success) {
          throw new Error(profileResult.error || "No se pudo crear el documento del perfil de usuario.");
      }
      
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
        
        const existingProfile = await findUserByEmail(data.email);
        if (!existingProfile) {
          errorMessage = "Este correo ya está registrado en el sistema de autenticación pero no tiene un perfil de datos. Pídele al usuario que inicie sesión una vez para que su perfil se cree automáticamente, o contacta a soporte.";
        }
      }
      console.error("Signup error details:", error);
      toast({
        title: "Error al Registrarse",
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
      await deleteApp(tempApp);
    }
  };

  return (
      <Card className="w-full shadow-xl border-none bg-transparent p-0">
        <CardHeader className="text-center items-center p-0 mb-6">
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
                        placeholder="Correo Corporativo"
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
               <Button type="submit" className="w-full" disabled={isLoading}>
                 {isLoading ? <><Loader2 className="mr-2 h-4 w-4 animate-spin"/>Registrando...</> : (
                    <>
                        <UserPlus className="mr-2 h-4 w-4"/>
                        Registrarse
                    </>
                 )}
              </Button>
            </form>
          </Form>
        </CardContent>
         <CardFooter className="p-0 mt-6 md:hidden">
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
