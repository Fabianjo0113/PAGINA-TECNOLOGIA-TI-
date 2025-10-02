
"use client";

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Wrench } from 'lucide-react';
import { useRouter } from 'next/navigation';

export default function MantenimientoPage() {
    const router = useRouter();

    return (
        <div className="w-full space-y-6">
            <header
                className="relative w-full h-52 bg-cover bg-center rounded-lg overflow-hidden flex flex-col justify-center items-center text-white"
                style={{ backgroundImage: "url('https://i.ibb.co/sJRX9CtC/descarga-12.png')" }}
              >
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-black/20 z-0" />
                <div className="relative z-10 text-center">
                    <h1 className="text-3xl md:text-4xl font-bold tracking-tight">
                       Portal de Mantenimiento
                    </h1>
                    <p className="text-muted-foreground mt-2 text-white/90">
                        Inicia un nuevo mantenimiento buscando un equipo o crea una nueva acta desde cero.
                    </p>
                </div>
            </header>
            
            <Card className="hover:bg-muted/50 transition-colors">
                <CardHeader>
                    <CardTitle className="flex items-center gap-2"><Wrench className="text-primary"/><span>Mantenimiento desde Cero</span></CardTitle>
                    <CardDescription>
                        Si el equipo es nuevo o no encuentras su historial, puedes crear una nueva acta de mantenimiento en blanco.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <Button onClick={() => router.push('/crear-acta')}>
                       Crear Acta en Blanco
                    </Button>
                </CardContent>
            </Card>
        </div>
    );
}
