"use client";

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { signInWithEmailAndPassword, OAuthProvider, signInWithPopup } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { User, Lock, Eye, EyeOff } from 'lucide-react';
import Image from 'next/image';

const loginSchema = z.object({
  email: z.string().min(1, { message: "El usuario es requerido." }),
  password: z.string().min(1, { message: "La contraseña es requerida." }),
});

type LoginFormValues = z.infer<typeof loginSchema>;

const MicrosoftIcon = (props: React.SVGProps<SVGSVGElement>) => (
    <svg viewBox="0 0 21 21" height="1.2em" width="1.2em" {...props} className="mr-2">
      <path fill="#f25022" d="M1 1h9v9H1z" />
      <path fill="#00a4ef" d="M1 11h9v9H1z" />
      <path fill="#7fba00" d="M11 1h9v9h-9z" />
      <path fill="#ffb900" d="M11 11h9v9h-9z" />
    </svg>
);

export default function LoginPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const form = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  const onSubmit = async (data: LoginFormValues) => {
    setIsLoading(true);
    try {
      // Assuming 'email' field from form corresponds to 'username' which is an email
      await signInWithEmailAndPassword(auth, data.email, data.password);
      toast({
        title: "Inicio de Sesión Exitoso",
        description: "Bienvenido de nuevo!",
      });
      router.push('/');
    } catch (error: any) {
      let errorMessage = "Ocurrió un error al iniciar sesión.";
      if (error.code === 'auth/user-not-found' || error.code === 'auth/wrong-password' || error.code === 'auth/invalid-credential') {
        errorMessage = "Usuario o contraseña incorrectos.";
      }
      console.error("Login error:", error);
      toast({
        title: "Error de Inicio de Sesión",
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleMicrosoftLogin = async () => {
    setIsLoading(true);
    try {
      const provider = new OAuthProvider('microsoft.com');
      const result = await signInWithPopup(auth, provider);
      const user = result.user;

      toast({
        title: "Inicio de Sesión Exitoso",
        description: `Bienvenido de nuevo, ${user.displayName || user.email}!`,
      });
      router.push('/');
    } catch (error: any) {
      let errorMessage = "Ocurrió un error al iniciar sesión con Microsoft.";
      if (error.code === 'auth/account-exists-with-different-credential') {
        errorMessage = "Ya existe una cuenta con este correo, pero con un método de inicio de sesión diferente.";
      } else if (error.code === 'auth/popup-closed-by-user') {
        errorMessage = "La ventana de inicio de sesión fue cerrada antes de completar el proceso.";
      }
      console.error("Microsoft login error:", error);
      toast({
        title: "Error de Inicio de Sesión",
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#E9F2FA] flex items-center justify-center p-4 font-sans">
      <div className="w-full max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-2 bg-white rounded-2xl shadow-2xl overflow-hidden my-8">
        
        {/* Left Side: Form */}
        <div className="p-8 sm:p-12 flex flex-col justify-center">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="font-semibold text-gray-700">Usuario</FormLabel>
                    <div className="relative mt-1">
                      <User className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
                      <FormControl>
                         <Input placeholder="Usuario" {...field} className="pl-10 h-12" />
                      </FormControl>
                    </div>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="password"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="font-semibold text-gray-700">Contraseña</FormLabel>
                     <div className="relative mt-1">
                        <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
                        <FormControl>
                            <Input type={showPassword ? 'text' : 'password'} placeholder="Contraseña" {...field} className="pl-10 pr-10 h-12" />
                        </FormControl>
                        <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                            {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                        </button>
                    </div>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <div className="pt-4">
                <Button type="submit" className="w-full bg-[#00529A] hover:bg-[#00417A] h-12 text-base font-bold" disabled={isLoading}>
                    {isLoading ? "Ingresando..." : "Ingresar"}
                </Button>
              </div>
              
              <div className="flex items-center my-6">
                <hr className="flex-grow border-gray-200" />
                <span className="mx-4 text-sm text-gray-400">O</span>
                <hr className="flex-grow border-gray-200" />
              </div>

              <div className="flex justify-center">
                <Button type="button" variant="outline" className="w-auto h-12 border-gray-300" onClick={handleMicrosoftLogin} disabled={isLoading}>
                    <MicrosoftIcon />
                    Ingresar con Microsoft
                </Button>
              </div>
            </form>
          </Form>
        </div>

        {/* Right Side: Image and Promo */}
        <div className="hidden lg:block relative bg-[#F6FBFF] p-12">
            <div className="absolute top-8 left-8">
                 <Image src="https://soportemutualser.firebaseapp.com/images/mutualser-logo.png" alt="Mutualser Logo" width={130} height={37} className="object-contain" />
            </div>
            <div className="absolute top-8 right-8">
                 <Image data-ai-hint="company logo" src="https://placehold.co/150x40.png" alt="Gestión Humana Logo" width={150} height={40} className="object-contain" />
            </div>

            <div className="relative z-20 flex flex-col justify-center h-full">
                <div className="bg-[#00529A] text-white p-8 rounded-xl shadow-lg -ml-24">
                    <h2 className="text-3xl font-bold mb-4 leading-tight">¡Inicia la formulación y aprobación de METAS 2025!</h2>
                    <p className="text-white/90 text-sm mb-6">Estimado colaborador, ya está disponible en Smart People este fundamental proceso que nos permite alinear esfuerzos, promover la mejora continua y asegurar el cumplimiento de nuestros compromisos institucionales; por lo que tu participación activa será clave para construir un plan sólido y coherente con nuestra misión.</p>
                    <div className="flex justify-between items-end">
                        <h3 className="text-2xl font-bold">¡CONTAMOS CONTIGO!</h3>
                        <Image data-ai-hint="rocket" src="https://placehold.co/100x100.png" alt="Rocket" width={80} height={80} />
                    </div>
                </div>
            </div>

            <div className="absolute bottom-0 right-0 z-10">
               <Image data-ai-hint="business person" src="https://placehold.co/400x550.png" alt="Colaborador" width={400} height={550} className="object-contain object-bottom" />
            </div>

            <div className="absolute bottom-8 right-8 z-30">
                 <Image data-ai-hint="company logo" src="https://placehold.co/100x40.png" alt="Estrategia Logo" width={100} height={40} className="object-contain" />
            </div>
        </div>
      </div>
    </div>
  );
}
