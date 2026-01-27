
"use client";

import { useState, useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { MapPin, Play, Square, Loader2 } from 'lucide-react';
import { useAuth } from '@/hooks/use-auth';
import { db } from '@/lib/firebase';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';

export function GeolocationTracker() {
    const { user, userProfile } = useAuth();
    const { toast } = useToast();
    const [isTracking, setIsTracking] = useState(false);
    const [status, setStatus] = useState<'idle' | 'tracking' | 'error' | 'loading'>('idle');
    const [lastPosition, setLastPosition] = useState<GeolocationCoordinates | null>(null);
    const watchIdRef = useRef<number | null>(null);

    const startTracking = () => {
        if (!navigator.geolocation) {
            toast({ title: 'Error', description: 'La geolocalización no es soportada por este navegador.', variant: 'destructive' });
            setStatus('error');
            return;
        }

        setStatus('loading');
        watchIdRef.current = navigator.geolocation.watchPosition(
            async (position) => {
                setLastPosition(position.coords);
                setStatus('tracking');
                if (user) {
                    try {
                        const locationRef = doc(db, 'technicianLocations', user.uid);
                        await setDoc(locationRef, {
                            lat: position.coords.latitude,
                            lng: position.coords.longitude,
                            timestamp: serverTimestamp(),
                            name: userProfile?.displayName || user.email,
                        }, { merge: true });
                    } catch (error) {
                        console.error("Error updating location:", error);
                        toast({ title: 'Error de Red', description: 'No se pudo reportar la ubicación.', variant: 'destructive' });
                    }
                }
            },
            (error) => {
                console.error("Geolocation error:", error);
                setStatus('error');
                toast({
                    title: 'Error de Geolocalización',
                    description: `No se pudo obtener la ubicación: ${error.message}`,
                    variant: 'destructive'
                });
                stopTracking();
            },
            {
                enableHighAccuracy: true,
                timeout: 10000,
                maximumAge: 0,
            }
        );
        setIsTracking(true);
    };

    const stopTracking = () => {
        if (watchIdRef.current !== null) {
            navigator.geolocation.clearWatch(watchIdRef.current);
            watchIdRef.current = null;
        }
        setIsTracking(false);
        setStatus('idle');
        setLastPosition(null);
    };
    
    useEffect(() => {
        // Cleanup on unmount
        return () => {
            if (watchIdRef.current !== null) {
                navigator.geolocation.clearWatch(watchIdRef.current);
            }
        };
    }, []);

    return (
        <Card>
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    <MapPin className="h-6 w-6 text-primary" />
                    Seguimiento en Tiempo Real
                </CardTitle>
                <CardDescription>
                    Activa el seguimiento para que tu líder pueda ver tu ubicación durante la jornada.
                </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="text-sm">
                    {status === 'tracking' && lastPosition ? (
                        <p>Última ubicación reportada: <span className="font-semibold">{lastPosition.latitude.toFixed(4)}, {lastPosition.longitude.toFixed(4)}</span></p>
                    ) : status === 'loading' ? (
                        <p className="flex items-center gap-2 text-muted-foreground"><Loader2 className="animate-spin h-4 w-4"/> Obteniendo ubicación...</p>
                    ) : status === 'error' ? (
                        <p className="text-destructive font-semibold">Error al obtener la ubicación.</p>
                    ) : (
                        <p className="text-muted-foreground">El seguimiento está inactivo.</p>
                    )}
                </div>
                {isTracking ? (
                    <Button onClick={stopTracking} variant="destructive">
                        <Square className="mr-2 h-4 w-4" /> Detener Seguimiento
                    </Button>
                ) : (
                    <Button onClick={startTracking} disabled={status === 'loading'}>
                        <Play className="mr-2 h-4 w-4" /> Iniciar Seguimiento
                    </Button>
                )}
            </CardContent>
        </Card>
    );
}
