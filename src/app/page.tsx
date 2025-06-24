
"use client";

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { LogOut, FilePlus, LayoutDashboard, Loader2, PackageOpenIcon } from 'lucide-react';

const ADMIN_EMAIL = 'soporteti.mutualser@gmail.com';

export default function MainMenuPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [user, setUser] = useState<User | null>(null);
  const [loadingAuth, setLoadingAuth] = useState(true);

  // Effect to handle Firebase auth state changes and redirection
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setLoadingAuth(false);
      if (!currentUser) {
        router.push('/login');
      }
    });
    // Cleanup subscription on unmount
    return () => unsubscribe();
  }, [router]);

  const handleLogout = async () => {
    try {
      await signOut(auth);
      toast({
        title: "Sesión Cerrada",
        description: "Has cerrado sesión exitosamente.",
      });
      router.push('/login');
    } catch (error) {
      console.error("Error al cerrar sesión:", error);
      toast({
        title: "Error",
        description: "No se pudo cerrar la sesión.",
        variant: "destructive",
      });
    }
  };

  // Show a loader while authentication is in progress or if there's no user yet (during redirect)
  if (loadingAuth || !user) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-background">
        <Loader2 className="h-10 w-10 animate-spin text-primary" />
      </div>
    );
  }

  // Calculate admin status directly on render to avoid state timing issues
  const isAdmin = user.email?.trim().toLowerCase() === ADMIN_EMAIL.toLowerCase();

  return (
    <div className="flex items-center justify-center min-h-screen bg-background p-4">
      <Card className="w-full max-w-md shadow-xl">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl font-bold flex items-center justify-center">
            <LayoutDashboard className="mr-2 h-6 w-6" /> Menú Principal
          </CardTitle>
          <CardDescription>Selecciona una opción para continuar.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Button asChild className="w-full justify-start">
            <Link href="/crear-acta">
              <FilePlus className="mr-2 h-5 w-5" /> Nueva Acta (Mantenimiento)
            </Link>
          </Button>
          
          {isAdmin && (
            <div className="space-y-4 flex flex-col">
              <Button asChild className="w-full justify-start">
                <Link href="/entrega-retiro-equipos">
                  <PackageOpenIcon className="mr-2 h-5 w-5" /> Nueva Acta (Entrega/Retiro)
                </Link>
              </Button>
               <Button asChild className="w-full justify-start">
                <Link href="/dashboard">
                  <LayoutDashboard className="mr-2 h-5 w-5" /> Reporte de Actas
                </Link>
              </Button>
            </div>
          )}
        </CardContent>
        <CardFooter>
          <Button variant="ghost" className="w-full text-destructive hover:text-destructive hover:bg-destructive/10 justify-start" onClick={handleLogout}>
            <LogOut className="mr-2 h-5 w-5" /> Cerrar Sesión
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}
