

"use client";

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { signInWithEmailAndPassword, OAuthProvider, signInWithRedirect } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { User, Lock, Eye, EyeOff, Loader2 } from 'lucide-react';
import { ensureUserProfileExists, sendPasswordResetLink } from '@/lib/actions';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";


const loginSchema = z.object({
  email: z.string().min(1, { message: "El usuario es requerido." }),
  password: z.string().min(1, { message: "La contraseña es requerida." }),
});

type LoginFormValues = z.infer<typeof loginSchema>;

const forgotPasswordSchema = z.object({
  email: z.string().email({ message: "Por favor ingrese un correo válido." }),
});

type ForgotPasswordFormValues = z.infer<typeof forgotPasswordSchema>;


const ADMIN_EMAIL = 'soporteti.mutualser@gmail.com';
const FINANCIERA_EMAIL = 'kaluna@mutualser.org';

const MicrosoftIcon = (props: React.SVGProps<SVGSVGElement>) => (
    <svg viewBox="0 0 21 21" height="1.2em" width="1.2em" {...props} className="mr-2">
      <path fill="#f25022" d="M1 1h9v9H1z" />
      <path fill="#00a4ef" d="M1 11h9v9H1z" />
      <path fill="#7fba00" d="M11 1h9v9h-9z" />
      <path fill="#ffb900" d="M11 11h9v9h-9z" />
    </svg>
);

function ForgotPasswordDialog() {
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isOpen, setIsOpen] = useState(false);

  const form = useForm<ForgotPasswordFormValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: {
      email: '',
    },
  });

  const onOpenChange = (open: boolean) => {
    if (!open) {
      form.reset();
      setIsSubmitted(false);
      setIsLoading(false);
    }
    setIsOpen(open);
  };
  
  const onSubmit = async (data: ForgotPasswordFormValues) => {
    setIsLoading(true);
    const result = await sendPasswordResetLink(data.email);
    setIsLoading(false);
    toast({
      title: "Solicitud Enviada",
      description: result.message,
    });
    setIsSubmitted(true);
  };

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button variant="link" type="button" className="p-0 h-auto font-medium text-primary hover:underline">
          ¿Olvidaste tu contraseña?
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Restablecer Contraseña</DialogTitle>
          <DialogDescription>
            {isSubmitted 
              ? "El enlace ha sido enviado. Por favor, revisa tu bandeja de entrada."
              : "Ingresa tu correo electrónico para recibir un enlace de restablecimiento."}
          </DialogDescription>
        </DialogHeader>
        {isSubmitted ? (
             <div className="text-center p-4 my-4 bg-green-50 border border-green-200 rounded-md">
                <p className="text-sm text-green-800">
                    Si tu correo está registrado, recibirás un enlace en los próximos minutos. No olvides revisar tu carpeta de spam.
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
                 <DialogFooter>
                  <Button type="submit" className="w-full" disabled={isLoading}>
                    {isLoading ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Enviando...</> : "Enviar Enlace"}
                  </Button>
                </DialogFooter>
              </form>
            </Form>
        )}
      </DialogContent>
    </Dialog>
  );
}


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

  const handleSuccessfulLogin = (userEmail: string) => {
    toast({
        title: "Inicio de Sesión Exitoso",
        description: "Bienvenido de nuevo!",
    });

    router.push('/');
  };


  const onSubmit = async (data: LoginFormValues) => {
    setIsLoading(true);
    try {
      const userCredential = await signInWithEmailAndPassword(auth, data.email, data.password);
      const user = userCredential.user;

      await ensureUserProfileExists({
        uid: user.uid,
        email: user.email,
        displayName: user.displayName,
        photoURL: user.photoURL,
      });

      handleSuccessfulLogin(user.email!);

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
      // Using signInWithRedirect instead of signInWithPopup to avoid unauthorized-domain error in some environments.
      await signInWithRedirect(auth, provider);
      // The user will be redirected to the Microsoft login page.
      // After login, they will be redirected back. The onAuthStateChanged listener in AppShell will handle the rest.
    } catch (error: any) {
      let errorMessage = "Ocurrió un error al iniciar sesión con Microsoft.";
      if (error.code === 'auth/account-exists-with-different-credential') {
        errorMessage = "Ya existe una cuenta con este correo, pero con un método de inicio de sesión diferente.";
      } else if (error.code === 'auth/popup-closed-by-user') {
        errorMessage = "La ventana de inicio de sesión fue cerrada antes de completar el proceso.";
      } else if (error.code === 'auth/unauthorized-domain') {
          errorMessage = "Este dominio no está autorizado para operaciones de OAuth. Por favor, añádelo a la lista de dominios autorizados en la consola de Firebase.";
      }
      console.error("Microsoft login error:", error);
      toast({
        title: "Error de Inicio de Sesión",
        description: errorMessage,
        variant: "destructive",
      });
       setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4 font-sans">
      <div className="w-full max-w-4xl mx-auto grid grid-cols-1 lg:grid-cols-2 bg-card rounded-2xl shadow-2xl overflow-hidden my-8">
        
        {/* Left Side: Form */}
        <div className="p-8 flex flex-col justify-center">
            <div className="flex justify-center mb-2">
                 <Image src="https://i.ibb.co/vCGfnpGW/Recurso-7.png" alt="Gerencia TI Logo" width={150} height={90} className="object-contain" />
            </div>
          <h1 className="text-xl font-bold text-card-foreground mb-1">Bienvenido de Nuevo</h1>
          <p className="text-muted-foreground mb-4 text-sm">Ingresa a tu cuenta para continuar.</p>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-3">
              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="font-semibold text-card-foreground text-sm">Usuario</FormLabel>
                    <div className="relative mt-1">
                      <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                      <FormControl>
                         <Input placeholder="Usuario" {...field} className="pl-9 h-10" />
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
                    <FormLabel className="font-semibold text-card-foreground text-sm">Contraseña</FormLabel>
                     <div className="relative mt-1">
                        <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                        <FormControl>
                            <Input type={showPassword ? 'text' : 'password'} placeholder="Contraseña" {...field} className="pl-9 pr-10 h-10" />
                        </FormControl>
                        <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                    </div>
                    <FormMessage />
                  </FormItem>
                )}
              />
               <div className="flex justify-end text-xs">
                <ForgotPasswordDialog />
              </div>
              <div className="pt-1">
                <Button type="submit" className="w-full bg-primary hover:bg-primary/90 h-10 font-bold" disabled={isLoading}>
                    {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : "Ingresar"}
                </Button>
              </div>
              
              <div className="flex items-center my-3">
                <hr className="flex-grow border-border" />
                <span className="mx-4 text-xs text-muted-foreground">O</span>
                <hr className="flex-grow border-border" />
              </div>

              <div className="flex justify-center">
                <Button type="button" variant="outline" className="w-auto h-10 border-input" onClick={handleMicrosoftLogin} disabled={isLoading}>
                    <MicrosoftIcon />
                    Ingresar con Microsoft
                </Button>
              </div>
            </form>
          </Form>
           <div className="text-center mt-3">
            <p className="text-xs text-muted-foreground">
              ¿No tienes cuenta?{' '}
              <Link href="/signup" className="font-medium text-primary hover:underline">
                Regístrate aquí
              </Link>
            </p>
          </div>
        </div>

        {/* Right Side: Image and Promo */}
        <div className="hidden lg:flex flex-col items-center justify-center relative p-12">
            <div className="mt-8">
                <Image src="https://i.ibb.co/VWKHwtkh/logo-mutualser.png" alt="Mutualser Logo" width={200} height={120} className="object-contain" data-ai-hint="logo company" />
            </div>
        </div>
      </div>
    </div>
  );
}
