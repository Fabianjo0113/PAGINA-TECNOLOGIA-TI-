
"use client";

import React, { useState, useEffect } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { getUserProfile } from '@/lib/actions';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Skeleton } from '@/components/ui/skeleton';
import { type UserProfileData } from '@/lib/schema';
import { Mail, Briefcase, MapPin, Building, Globe } from 'lucide-react';

const getInitials = (name: string | null | undefined) => {
    if (!name) return 'U';
    return name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
};

export default function EncuestaPage() {
    const [userProfile, setUserProfile] = useState<UserProfileData | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
            if (currentUser) {
                const profile = await getUserProfile(currentUser.uid);
                setUserProfile(profile);
            }
            setLoading(false);
        });
        return () => unsubscribe();
    }, []);

    if (loading) {
        return (
             <Card>
                <CardHeader>
                    <div className="flex items-center gap-4">
                        <Skeleton className="h-14 w-14 rounded-full" />
                        <div className="space-y-2">
                            <Skeleton className="h-6 w-48" />
                            <Skeleton className="h-4 w-64" />
                        </div>
                    </div>
                </CardHeader>
                <CardContent>
                     <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4 text-sm">
                        <Skeleton className="h-5 w-full" />
                        <Skeleton className="h-5 w-full" />
                        <Skeleton className="h-5 w-full" />
                        <Skeleton className="h-5 w-full" />
                        <Skeleton className="h-5 w-full" />
                    </div>
                    <div className="border-2 border-dashed rounded-lg p-12 text-center text-muted-foreground mt-6">
                        <Skeleton className="h-8 w-1/2 mx-auto" />
                    </div>
                </CardContent>
            </Card>
        );
    }
    
    return (
        <div>
            <Card>
                <CardHeader>
                    <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
                        <Avatar className="h-16 w-16">
                            <AvatarImage src={userProfile?.photoURL ?? undefined} />
                            <AvatarFallback className="text-xl">{getInitials(userProfile?.displayName)}</AvatarFallback>
                        </Avatar>
                        <div className="flex-grow">
                            <CardTitle>{userProfile?.displayName || 'Usuario'}</CardTitle>
                            <CardDescription>
                                Tu opinión es clave para mejorar nuestros servicios. Por favor, verifica tu información antes de continuar.
                            </CardDescription>
                        </div>
                    </div>
                     <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-2 mt-4 text-sm text-muted-foreground border-t pt-4">
                        <p className="flex items-center gap-2"><Mail className="h-4 w-4" /> {userProfile?.email}</p>
                        <p className="flex items-center gap-2"><Briefcase className="h-4 w-4" /> {userProfile?.cargo || 'No especificado'}</p>
                        <p className="flex items-center gap-2"><Globe className="h-4 w-4" /> {userProfile?.regional || 'No especificado'}</p>
                        <p className="flex items-center gap-2"><Building className="h-4 w-4" /> {userProfile?.dependencia || 'No especificado'}</p>
                        <p className="flex items-center gap-2 md:col-span-2"><MapPin className="h-4 w-4" /> {userProfile?.location || 'No especificado'}</p>
                    </div>
                </CardHeader>
                <CardContent>
                    <div className="border-2 border-dashed rounded-lg p-12 text-center text-muted-foreground">
                        <p>Próximamente: Las preguntas de la encuesta aparecerán aquí dinámicamente.</p>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}
