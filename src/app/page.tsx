
"use client";

import React, { useEffect, useState, useMemo } from 'react';
import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { onAuthStateChanged, type User as FirebaseUser } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { useRouter } from 'next/navigation';
import { Skeleton } from '@/components/ui/skeleton';
import { ChevronLeft, ChevronRight, FileText, Briefcase, FilePlus, Plane } from 'lucide-react';
import { TeamMembersCard } from '@/components/team-members-card';
import { QuickAccessCard } from '@/components/quick-access-card';


const getDisplayName = (user: FirebaseUser | null): string => {
    if (!user) return 'Usuario';
    if (user.displayName) {
        return user.displayName.toUpperCase();
    }
    if (user.email) {
        return user.email.split('@')[0].toUpperCase();
    }
    return 'USUARIO';
};

const LoadingSkeleton = () => (
  <div className="space-y-6 animate-pulse">
    <Skeleton className="h-8 w-1/3" />
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <Skeleton className="h-64 rounded-lg" />
      <Skeleton className="h-64 rounded-lg" />
    </div>
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <Skeleton className="h-80 rounded-lg" />
      <Skeleton className="h-80 rounded-lg" />
    </div>
  </div>
);


export default function MainMenuPage() {
    const [user, setUser] = useState<FirebaseUser | null>(null);
    const [loading, setLoading] = useState(true);
    const router = useRouter();

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
            if (currentUser) {
                setUser(currentUser);
            } else {
                router.replace('/login');
            }
            setLoading(false); 
        });
        return () => unsubscribe();
    }, [router]);


    if (loading) {
        return <LoadingSkeleton />;
    }

    return (
        <div className="w-full space-y-6">
            <header className="flex justify-between items-center mb-4">
                <h1 className="text-xl font-bold text-gray-700">
                    Hola, {getDisplayName(user)}
                </h1>
            </header>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <Card className="h-[250px] flex flex-col">
                    <CardHeader>
                        <CardTitle className="text-lg">Actividades a realizar</CardTitle>
                    </CardHeader>
                    <CardContent className="flex-1 flex items-center justify-center">
                        <p className="text-muted-foreground">No hay actividades pendientes.</p>
                    </CardContent>
                </Card>
                <Card className="h-[250px] flex flex-col">
                    <CardHeader>
                        <CardTitle className="text-lg">Últimas noticias</CardTitle>
                    </CardHeader>
                    <CardContent className="flex-1 flex items-center justify-between relative">
                        <Button variant="ghost" size="icon" className="absolute left-0 top-1/2 -translate-y-1/2">
                            <ChevronLeft className="h-6 w-6" />
                        </Button>
                        <div className="text-center w-full px-8">
                            <h3 className="font-semibold text-primary">¡Se acerca nuestras evaluaciones de Competencias!!</h3>
                            <p className="text-sm text-muted-foreground mt-2">
                                Recuerda validar el manual sobre el modelo de evaluación que usaremos para este año.
                            </p>
                        </div>
                        <Button variant="ghost" size="icon" className="absolute right-0 top-1/2 -translate-y-1/2">
                            <ChevronRight className="h-6 w-6" />
                        </Button>
                    </CardContent>
                </Card>
            </div>
             <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
                <QuickAccessCard />
                <TeamMembersCard />
            </div>
        </div>
    );
}
