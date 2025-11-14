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
import { LogIn, Shield, AlertCircle } from 'lucide-react';
import { initiateEmailSignIn, onAuthUIError } from '@/firebase/non-blocking-login';
import { useAuth } from '@/hooks/use-auth';
import Image from 'next/image';
import { AnimatedParticles } from '@/components/ui/animated-particles';
import { AnimatedBackground } from '@/components/ui/animated-background';
import { cn } from '@/lib/utils';
import { Card, CardContent, CardHeader, CardFooter, CardTitle, CardDescription } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger } from '@/components/ui/dialog';
import SignupForm from '@/components/signup-form';


const loginSchema = z.object({
  email: z.string().min(1, { message: "El usuario es requerido." }),
  password: z.string().min(1, { message: "La contraseña es requerida." }),
});

type LoginFormValues = z.infer<typeof loginSchema>;

const MicrosoftLogo = () => (
    <svg width="21" height="21" viewBox="0 0 21 21" className="mr-2">
        <path fill="#f25022" d="M1 1h9v9H1z"></path>
        <path fill="#00a4ef" d="M1 11h9v9H1z"></path>
        <path fill="#7fba00" d="M11 1h9v9h-9z"></path>
        <path fill="#ffb900" d="M11 11h9v9h-9z"></path>
    </svg>
);


export default function LoginPage() {
  const router = useRouter();
  const { user, loading, auth } = useAuth();
  const [authError, setAuthError] = useState<string | null>(null);
  const [isRedirecting, setIsRedirecting] = useState(false);
  const [isSignupOpen, setIsSignupOpen] = useState(false);

  const form = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  useEffect(() => {
    if (!loading && user && !isRedirecting) {
      setIsRedirecting(true);
      setTimeout(() => {
        router.push('/');
      }, 500); // Wait for animation to complete
    }
  }, [user, loading, router, isRedirecting]);
  
  useEffect(() => {
    const unsubscribe = onAuthUIError(error => {
      setAuthError(error);
      form.reset(); 
    });
    return () => unsubscribe();
  }, [form]);

  const onSubmit = (data: LoginFormValues) => {
    setAuthError(null);
    if(auth) {
        initiateEmailSignIn(auth, data.email, data.password);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center font-sans p-4">
        <div className={cn(
          "w-full max-w-3xl bg-transparent border-2 border-[#0ef] shadow-[0_0_25px_#0ef] transition-all duration-500 ease-in-out z-10 rounded-lg flex",
           isRedirecting && "opacity-0 scale-95"
        )}>
          <div className="relative w-1/2 p-8 flex-col justify-center items-center text-center text-white hidden md:flex overflow-hidden rounded-l-lg">
            <AnimatedBackground />
            <AnimatedParticles />
             <Image 
                src="https://i.ibb.co/vCGfnpGW/Recurso-7.png" 
                alt="Logo" 
                width={150} 
                height={150} 
                className="animate-float z-10"
            />
            <h2 className="text-3xl font-bold text-[#0ef] mt-4 z-10">Bienvenido</h2>
            <p className="text-gray-300 mt-2 z-10">al centro de soporte técnico de Mutualser.</p>
          </div>
          <div className="w-full md:w-1/2 p-6 md:p-8 bg-gray-900/20 rounded-r-lg">
            <Card className="bg-transparent border-none shadow-none">
              <CardHeader className="items-center text-center p-0 mb-4">
                <CardTitle className="text-[#0ef] text-2xl font-bold flex items-center gap-2">
                  <Shield /> Iniciar Sesión
                </CardTitle>
                <CardDescription className="text-gray-400 text-sm pt-2">
                    Ingresa tus credenciales para acceder.
                </CardDescription>
              </CardHeader>
              <CardContent className="p-0">
                {authError && (
                  <Alert variant="destructive" className="mb-4 bg-transparent border-red-500/50 text-red-500">
                    <AlertCircle className="h-4 w-4" />
                    <AlertDescription>{authError}</AlertDescription>
                  </Alert>
                )}
                <Form {...form}>
                  <form onSubmit={form.handleSubmit(onSubmit)} className="w-full space-y-4">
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
                          <FormMessage className="text-red-400 text-xs" />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="password"
                      render={({ field }) => (
                        <FormItem>
                          <FormControl>
                            <Input 
                              type="password" 
                              placeholder="Contraseña"
                              className="w-full p-3 bg-transparent border border-[#0ef] rounded-md text-white placeholder:text-gray-400 text-sm"
                              {...field}
                            />
                          </FormControl>
                          <FormMessage className="text-red-400 text-xs" />
                        </FormItem>
                      )}
                    />
                    <div className="text-right">
                      <Link href="/forgot-password" className="text-xs text-gray-400 hover:text-[#0ef]">
                        ¿Olvidaste tu contraseña?
                      </Link>
                    </div>
                    <Button type="submit" className="w-full p-3 bg-[#0ef] text-black font-bold rounded-md cursor-pointer transition-colors hover:bg-[#00c0cc]">
                      <LogIn className="mr-2 h-4 w-4"/> Ingresar
                    </Button>
                  </form>
                </Form>
                <div className="flex items-center w-full my-4">
                    <div className="flex-grow border-t border-gray-600"></div>
                    <span className="px-2 text-gray-400 text-xs">O</span>
                    <div className="flex-grow border-t border-gray-600"></div>
                </div>
                <Button variant="outline" className="w-full bg-transparent border-gray-600 text-white hover:bg-gray-800 hover:text-white">
                    <MicrosoftLogo />
                    Ingresar con Microsoft
                </Button>
              </CardContent>
              <CardFooter className="p-0 mt-4">
                <Dialog open={isSignupOpen} onOpenChange={setIsSignupOpen}>
                   <p className="text-xs text-gray-400 w-full text-center">
                    ¿No tienes cuenta?{' '}
                     <DialogTrigger asChild>
                        <Button variant="link" className="p-0 h-auto text-xs font-medium text-[#0ef] hover:underline">
                            Regístrate aquí
                        </Button>
                     </DialogTrigger>
                  </p>
                  <DialogContent className="sm:max-w-md">
                     <SignupForm onSignupSuccess={() => setIsSignupOpen(false)} />
                  </DialogContent>
                </Dialog>
              </CardFooter>
            </Card>
          </div>
        </div>
    </div>
  );
}
