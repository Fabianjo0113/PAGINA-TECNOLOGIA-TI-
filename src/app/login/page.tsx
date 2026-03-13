
"use client";

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Form, FormControl, FormField, FormItem, FormMessage } from "@/components/ui/form";
import { Alert, AlertDescription } from '@/components/ui/alert';
import { LogIn, AlertCircle, Eye, EyeOff, Loader2 } from 'lucide-react';
import { useAuth } from '@/hooks/use-auth';
import Image from 'next/image';
import { AnimatedParticles } from '@/components/ui/animated-particles';
import { AnimatedBackground } from '@/components/ui/animated-background';
import { auth } from '@/lib/firebase';
import { signInWithEmailAndPassword } from 'firebase/auth';

const loginSchema = z.object({
  email: z.string().email("Por favor, introduce un correo válido."),
  password: z.string().min(1, "La contraseña es requerida."),
});

type LoginFormValues = z.infer<typeof loginSchema>;

export default function LoginPage() {
  const router = useRouter();
  const { user, loading } = useAuth();
  const [authError, setAuthError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const form = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  useEffect(() => {
    if (!loading && user) {
      router.replace('/');
    }
  }, [user, loading, router]);

  const handleLoginSubmit = async (data: LoginFormValues) => {
    setIsLoading(true);
    setAuthError(null);
    try {
        if (!auth) {
            throw new Error("La configuración de autenticación no está disponible.");
        }
        await signInWithEmailAndPassword(auth, data.email, data.password);
        // On success, onAuthStateChanged in useAuth will handle loading state and redirection.
    } catch (error: any) {
        let errorMessage = "Ocurrió un error al iniciar sesión.";
        if (error.code === 'auth/user-not-found' || error.code === 'auth/wrong-password' || error.code === 'auth/invalid-credential') {
            errorMessage = "Usuario o contraseña incorrectos.";
        } else if (error.code === 'auth/invalid-email') {
            errorMessage = "El formato del correo electrónico no es válido.";
        }
        setAuthError(errorMessage);
        setIsLoading(false); // Ensure loading is stopped on error.
    }
  };

  return (
    <div className="relative flex items-center justify-center min-h-screen overflow-hidden p-4">
        <AnimatedBackground />
        <AnimatedParticles />
        <div className="relative z-10 w-full max-w-md mx-auto bg-[#161623]/80 backdrop-blur-xl border border-white/20 rounded-2xl shadow-2xl overflow-hidden">
            <div className="p-8 md:p-12">
                 <div className="text-center mb-8">
                     <Image src="https://i.ibb.co/vCGfnpGW/Recurso-7.png" alt="Logo Gerencia de TI" width={80} height={80} className="mx-auto mb-4" />
                     <h2 className="text-2xl font-bold text-[#0ef]">Acceso al Portal de Gestión TI</h2>
                     <p className="text-gray-400 text-sm">Ingresa con tus credenciales corporativas.</p>
                 </div>

                {authError && (
                    <Alert variant="destructive" className="mb-4 text-xs">
                        <AlertCircle className="h-4 w-4" />
                        <AlertDescription>{authError}</AlertDescription>
                    </Alert>
                )}

                <Form {...form}>
                    <form onSubmit={form.handleSubmit(handleLoginSubmit)} className="space-y-4">
                        <FormField control={form.control} name="email" render={({ field }) => (
                            <FormItem>
                                <FormControl>
                                    <Input 
                                        type="email" 
                                        placeholder="Correo Corporativo"
                                        className="w-full p-3 bg-transparent border border-[#0ef] rounded-md text-white placeholder:text-gray-400 text-sm"
                                        {...field}
                                    />
                                </FormControl>
                                <FormMessage className="text-red-400 text-xs"/>
                            </FormItem>
                        )}/>
                        <FormField control={form.control} name="password" render={({ field }) => (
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
                        )}/>
                        
                        <div className="text-right">
                          <Link href="/forgot-password" tabIndex={-1} className="text-xs text-gray-400 hover:text-[#0ef] hover:underline">
                            ¿Olvidaste tu contraseña?
                          </Link>
                        </div>

                        <Button type="submit" className="w-full p-3 bg-[#0ef] text-black font-bold rounded-md cursor-pointer transition-colors hover:bg-[#00c0cc]" disabled={isLoading || loading}>
                             {isLoading || loading ? <><Loader2 className="mr-2 h-4 w-4 animate-spin"/> Ingresando...</> : "INGRESAR"}
                        </Button>
                    </form>
                </Form>

                 <div className="mt-8 text-center text-xs text-gray-400">
                    <p>¿Ya tienes una cuenta? <Link href="/signup" className="font-medium text-[#0ef] hover:underline">Crea una aquí</Link></p>
                </div>
            </div>
        </div>
    </div>
  );
}
