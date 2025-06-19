
"use client";

import React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { signOut } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { LogOut, FilePlus, ListChecks, LayoutDashboard } from 'lucide-react';

export default function DashboardPage() {
  const router = useRouter();
  const { toast } = useToast();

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
              <FilePlus className="mr-2 h-5 w-5" /> Nueva Acta
            </Link>
          </Button>
          <Button asChild className="w-full justify-start" variant="outline">
            <Link href="/actas">
              <ListChecks className="mr-2 h-5 w-5" /> Listado de Actas
            </Link>
          </Button>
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
