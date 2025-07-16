
"use client";

import React, { useEffect, useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { onAuthStateChanged, type User as FirebaseUser } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { useRouter } from 'next/navigation';
import { Skeleton } from '@/components/ui/skeleton';
import Image from 'next/image';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { ArrowRight } from 'lucide-react';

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
  <div className="space-y-8 animate-pulse">
    <div className="text-center space-y-4">
        <Skeleton className="h-10 w-2/3 mx-auto" />
        <Skeleton className="h-6 w-1/2 mx-auto" />
        <Skeleton className="h-12 w-48 mx-auto" />
    </div>
    <div className="space-y-8">
        <Skeleton className="h-8 w-1/4 mx-auto" />
        <div className="bg-gray-200 p-8 rounded-lg">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="space-y-4">
                    <Skeleton className="h-6 w-1/2" />
                    <Skeleton className="h-64" />
                </div>
                <div className="space-y-4">
                    <Skeleton className="h-6 w-1/2" />
                    <Skeleton className="h-64" />
                </div>
            </div>
        </div>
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
        <div className="w-full space-y-8">
            <header className="text-center">
                <h1 className="text-4xl font-bold tracking-tight text-primary">
                    Bienvenidos al Curso de Inducción
                </h1>
                <p className="mt-2 text-lg text-muted-foreground">
                    Tu guía para empezar con el pie derecho en Mutual Ser.
                </p>
                <Button asChild className="mt-6">
                    <Link href="/curso-induccion">
                        Comenzar Curso <ArrowRight className="ml-2 h-4 w-4" />
                    </Link>
                </Button>
            </header>

            <div className="space-y-8">
                <h2 className="text-2xl font-semibold text-center text-gray-700">TUTORIALES</h2>
                
                <div className="bg-teal-600 p-8 rounded-lg">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                        
                        <div className="space-y-4">
                            <h3 className="text-xl font-bold text-white">Dominio y Aplicaciones</h3>
                            <Card className="overflow-hidden">
                                <Link href="/curso-induccion/dominio" className="block group">
                                    <div className="relative aspect-[16/10]">
                                        <Image 
                                            src="https://i.ibb.co/L5kscfK/paso1.png"
                                            alt="Ingreso a Dominio"
                                            fill
                                            className="object-cover transition-transform duration-300 group-hover:scale-105"
                                            data-ai-hint="login screen"
                                        />
                                    </div>
                                    <CardContent className="p-4 bg-white">
                                        <p className="font-semibold text-gray-800">INGRESO A DOMINIO</p>
                                    </CardContent>
                                </Link>
                            </Card>
                        </div>

                        <div className="space-y-4">
                            <h3 className="text-xl font-bold text-white">Microsoft</h3>
                             <Card className="overflow-hidden">
                                <Link href="/curso-induccion/onedrive/conceptos" className="block group">
                                    <div className="relative aspect-[16/10]">
                                        <Image 
                                            src="https://i.ibb.co/yNnLqgK/onedrive-logo.png"
                                            alt="OneDrive"
                                            fill
                                            className="object-contain p-8 transition-transform duration-300 group-hover:scale-105"
                                            data-ai-hint="cloud storage"
                                        />
                                    </div>
                                    <CardContent className="p-4 bg-white">
                                        <p className="font-semibold text-gray-800">ONEDRIVE</p>
                                    </CardContent>
                                </Link>
                            </Card>
                        </div>

                    </div>
                </div>
            </div>
        </div>
    );
}
