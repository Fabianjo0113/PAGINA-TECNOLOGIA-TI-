
"use client";

import React, { useEffect, useState, useRef } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { LucideIcon, FilePlus, Landmark, Archive, Loader2 } from 'lucide-react';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { getUserProfile } from '@/app/actions';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { TeamMembersCard } from '@/components/team-members-card';
import { QuickAccessCard } from '@/components/quick-access-card';


export default function MainMenuPage() {
    const router = useRouter();
    const [loading, setLoading] = useState(true);
    const [userName, setUserName] = useState('');

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, async (user) => {
            if (user) {
                const profile = await getUserProfile(user.uid);
                if (profile) {
                    setUserName(profile.displayName || user.displayName || 'Usuario');
                    // Redirigir a los auxiliares a la página de búsqueda de mantenimiento.
                    if (profile.cargo === 'AUXILIAR DE SERVICIO TI') {
                        router.replace('/mantenimiento');
                    } else {
                        setLoading(false);
                    }
                } else {
                    setUserName(user.displayName || 'Usuario');
                    setLoading(false);
                }
            } else {
                router.replace('/login');
            }
        });

        return () => unsubscribe();
    }, [router]);
    
    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-screen">
                <Loader2 className="h-12 w-12 animate-spin text-primary" />
            </div>
        );
    }

    return (
        <div className="w-full space-y-8">
            <header 
                className="relative w-full overflow-hidden h-64 flex flex-col justify-center items-center text-white p-4 rounded-lg bg-cover bg-center"
                style={{ backgroundImage: "url('https://i.ibb.co/sJRX9CtC/descarga-12.png')" }}
            >
                 <div className="absolute inset-0 bg-black/50 z-10" />
                <div className="relative z-20 p-6 rounded-lg bg-black/20 backdrop-blur-sm text-center">
                    <h1 className="text-4xl md:text-5xl font-bold tracking-tight">
                        Hola, {userName}
                    </h1>
                    <p className="mt-2 text-lg md:text-xl max-w-2xl">
                        Bienvenido al Portal de Gestión Integral de TI.
                    </p>
                </div>
            </header>
            
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2">
                    <QuickAccessCard />
                </div>
                <div>
                   <TeamMembersCard />
                </div>
            </div>
        </div>
    );
}

    
