"use client";

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm, FormProvider } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Form, FormControl, FormField, FormItem, FormMessage } from "@/components/ui/form";
import { Alert, AlertDescription } from '@/components/ui/alert';
import { LogIn, Shield, AlertCircle, Eye, EyeOff, ArrowLeft, Loader2, UserPlus } from 'lucide-react';
import { initiateEmailSignIn, onAuthUIError } from '@/firebase/non-blocking-login';
import { useAuth } from '@/hooks/use-auth';
import { cn } from '@/lib/utils';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { motion, AnimatePresence } from 'framer-motion';
import { findUserByEmail, type UserProfileData } from '@/lib/actions';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Skeleton } from '@/components/ui/skeleton';

const emailSchema = z.object({
  email: z.string().email("Por favor, introduce un correo válido."),
});

const passwordSchema = z.object({
  password: z.string().min(1, "La contraseña es requerida."),
});

type EmailFormValues = z.infer<typeof emailSchema>;
type PasswordFormValues = z.infer<typeof passwordSchema>;

const ADMIN_EMAIL = 'soporteti.mutualser@gmail.com';

const StepEmail = ({ onEmailSubmit, isLoading }: { onEmailSubmit: (data: EmailFormValues) => void, isLoading: boolean }) => {
  const form = useForm<EmailFormValues>({
    resolver: zodResolver(emailSchema),
    defaultValues: { email: '' },
  });

  return (
    <motion.div initial={{ opacity: 0, x: -50 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 50 }}>
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onEmailSubmit)} className="space-y-6">
          <FormField
            control={form.control}
            name="email"
            render={({ field }) => (
              <FormItem>
                <FormControl>
                  <Input 
                    type="email" 
                    placeholder="Correo electrónico"
                    autoComplete="email"
                    className="h-12 text-base"
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <Button type="submit" className="w-full h-12 text-base" disabled={isLoading}>
            {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : 'Siguiente'}
          </Button>
        </form>
      </Form>
    </motion.div>
  );
};

const StepPassword = ({ userProfile, onPasswordSubmit, onBack, isLoading }: { userProfile: UserProfileData, onPasswordSubmit: (data: PasswordFormValues) => void, onBack: () => void, isLoading: boolean }) => {
  const form = useForm<PasswordFormValues>({
    resolver: zodResolver(passwordSchema),
    defaultValues: { password: '' },
  });
  const [showPassword, setShowPassword] = useState(false);

  return (
    <motion.div initial={{ opacity: 0, x: 50 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -50 }}>
       <motion.div 
         className="flex flex-col items-center gap-2 mb-6"
         initial={{ opacity: 0, y: -10 }}
         animate={{ opacity: 1, y: 0 }}
         transition={{ delay: 0.2 }}
       >
            <Avatar className="h-16 w-16">
                <AvatarImage src={userProfile.photoURL || undefined} alt={userProfile.displayName || ''} />
                <AvatarFallback>{(userProfile.displayName || 'U').substring(0, 2)}</AvatarFallback>
            </Avatar>
            <div className="text-center">
                <p className="font-semibold text-lg">{userProfile.displayName}</p>
                <p className="text-sm text-muted-foreground">{userProfile.email}</p>
            </div>
       </motion.div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onPasswordSubmit)} className="space-y-4">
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
                      autoComplete="current-password"
                      className="h-12 text-base pr-10"
                      {...field}
                    />
                  </FormControl>
                  <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute inset-y-0 right-0 px-3 flex items-center text-muted-foreground">
                    {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                  </button>
                </div>
                <FormMessage />
              </FormItem>
            )}
          />
           <div className="text-right">
              <Link href="/forgot-password" tabIndex={-1} className="text-xs text-muted-foreground hover:text-primary hover:underline">
                ¿Olvidaste tu contraseña?
              </Link>
            </div>
          <Button type="submit" className="w-full h-12 text-base" disabled={isLoading}>
            {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : 'Ingresar'}
          </Button>
           <Button type="button" variant="link" onClick={onBack} className="w-full text-muted-foreground">
              <ArrowLeft className="mr-2 h-4 w-4" /> Cambiar de usuario
          </Button>
        </form>
      </Form>
    </motion.div>
  );
};


export default function LoginPage() {
  const router = useRouter();
  const { user, loading, auth } = useAuth();

  const [step, setStep] = useState<'email' | 'password'>('email');
  const [authError, setAuthError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [userProfile, setUserProfile] = useState<UserProfileData | null>(null);
  const [email, setEmail] = useState('');

  useEffect(() => {
    if (!loading && user) {
      router.push('/');
    }
  }, [user, loading, router]);

  useEffect(() => {
    const unsubscribe = onAuthUIError(error => {
      setAuthError(error);
      setIsLoading(false);
      // Keep user on password screen to allow re-entry
    });
    return () => unsubscribe();
  }, []);

  const handleEmailSubmit = async (data: EmailFormValues) => {
    setIsLoading(true);
    setAuthError(null);

    const submittedEmail = data.email.trim().toLowerCase();

    // Special admin bypass
    if (submittedEmail === ADMIN_EMAIL) {
        setUserProfile({ 
            id: 'admin_user',
            email: ADMIN_EMAIL, 
            displayName: 'Soporte TI',
            photoURL: 'https://i.ibb.co/27TyjTw/Whats-App-Image-2024-10-03-at-4-59-47-PM.jpg',
            role: 'admin' 
        } as UserProfileData);
        setEmail(submittedEmail);
        setStep('password');
        setIsLoading(false);
        return;
    }

    const profile = await findUserByEmail(submittedEmail);
    setIsLoading(false);

    if (profile) {
      setUserProfile(profile);
      setEmail(submittedEmail);
      setStep('password');
    } else {
      setAuthError("No se encontró ninguna cuenta con este correo electrónico.");
    }
  };

  const handlePasswordSubmit = (data: PasswordFormValues) => {
    setIsLoading(true);
    setAuthError(null);
    if(auth) {
      initiateEmailSignIn(auth, email, data.password);
    }
  };

  const handleBack = () => {
    setAuthError(null);
    setUserProfile(null);
    setStep('email');
  };

  return (
    <div 
        className="h-screen flex items-center justify-center p-4 bg-cover bg-center bg-no-repeat"
        style={{backgroundImage: "url('https://images.unsplash.com/photo-1520607162513-77705c0f0d4a?q=80&w=2069&auto=format&fit=crop&ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D')"}}
    >
       <div className="absolute inset-0 bg-blue-900/50 backdrop-blur-sm" />
        <Card className="w-full max-w-md bg-card/80 backdrop-blur-xl border-white/20 shadow-2xl rounded-2xl z-10 animate-subtle-breathing">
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
                <CardTitle className="text-2xl font-bold">
                    {step === 'email' ? 'Bienvenido al Portal' : 'Hola de nuevo'}
                </CardTitle>
                <CardDescription>
                    {step === 'email' ? 'Ingresa tu correo para continuar.' : 'Ingresa tu contraseña para acceder.'}
                </CardDescription>
           </CardHeader>
           <CardContent className="p-6 pt-0">
             {authError && (
              <Alert variant="destructive" className="mb-4 text-xs">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>{authError}</AlertDescription>
              </Alert>
            )}
            <AnimatePresence mode="wait">
                {step === 'email' && (
                    <StepEmail key="email" onEmailSubmit={handleEmailSubmit} isLoading={isLoading} />
                )}
                {step === 'password' && userProfile && (
                    <StepPassword key="password" userProfile={userProfile} onPasswordSubmit={handlePasswordSubmit} onBack={handleBack} isLoading={isLoading} />
                )}
            </AnimatePresence>
           </CardContent>
            {step === 'email' && (
                 <div className="text-center text-sm pb-6">
                    <span className="text-muted-foreground">¿No tienes una cuenta? </span>
                    <Link href="/signup" className="font-semibold text-primary hover:underline">
                        Crea una cuenta
                    </Link>
                </div>
            )}
        </Card>
        <footer className="fixed bottom-0 left-0 w-full p-4 text-center text-xs text-white/50">
            © 2025 Mutualser EPS. Todos los Derechos Reservados. Desarrollado por Fabian Carbal & Jose Dominguez.
        </footer>
    </div>
  );
}
