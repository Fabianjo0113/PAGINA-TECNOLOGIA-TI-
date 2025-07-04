
"use client";

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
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
import { User, Lock, Eye, EyeOff, Loader2 } from 'lucide-react';
import { ensureUserProfileExists, sendPasswordResetLink } from '@/app/actions';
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

  const onSubmit = async (data: LoginFormValues) => {
    setIsLoading(true);
    try {
      const userCredential = await signInWithEmailAndPassword(auth, data.email, data.password);
      const user = userCredential.user;

      // Ensure user profile exists in Firestore
      await ensureUserProfileExists({
        uid: user.uid,
        email: user.email,
        displayName: user.displayName,
        photoURL: user.photoURL,
      });

      toast({
        title: "Inicio de Sesión Exitoso",
        description: "Bienvenido de nuevo!",
      });

      const isAdmin = user.email?.trim().toLowerCase() === ADMIN_EMAIL.toLowerCase();
      if (isAdmin) {
        router.push('/');
      } else {
        router.push('/crear-acta');
      }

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

      // Ensure user profile exists in Firestore
      await ensureUserProfileExists({
        uid: user.uid,
        email: user.email,
        displayName: user.displayName,
        photoURL: user.photoURL,
      });

      toast({
        title: "Inicio de Sesión Exitoso",
        description: `Bienvenido de nuevo, ${user.displayName || user.email}!`,
      });

      const isAdmin = user.email?.trim().toLowerCase() === ADMIN_EMAIL.toLowerCase();
      if (isAdmin) {
        router.push('/');
      } else {
        router.push('/crear-acta');
      }
      
    } catch (error: any)
{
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
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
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
               <div className="flex justify-end text-sm">
                <ForgotPasswordDialog />
              </div>
              <div className="pt-2">
                <Button type="submit" className="w-full bg-[#00529A] hover:bg-[#00417A] h-12 text-base font-bold" disabled={isLoading}>
                    {isLoading ? "Ingresando..." : "Ingresar"}
                </Button>
              </div>
              
              <div className="flex items-center my-4">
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
           <div className="text-center mt-6">
            <p className="text-sm text-muted-foreground">
              ¿No tienes cuenta?{' '}
              <Link href="/signup" className="font-medium text-primary hover:underline">
                Regístrate aquí
              </Link>
            </p>
          </div>
        </div>

        {/* Right Side: Image and Promo */}
        <div className="hidden lg:flex flex-col items-center justify-center relative bg-[#F6FBFF] p-12">
            <div className="absolute top-8 right-8">
                 <Image src="https://i.ibb.co/fGZLD80h/logo-mutualser-largo.png" alt="Mutualser Logo" width={200} height={40} className="object-contain" />
            </div>
            <div className="logo-container">
                <Image src="https://i.ibb.co/vCGfnpGW/Recurso-7.png" alt="Gerencia TI Logo" width={300} height={180} className="logo-image object-contain" />
                <div className="shine-effect"></div>
            </div>
        </div>
      </div>
    </div>
  );
}
