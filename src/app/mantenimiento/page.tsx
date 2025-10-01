"use client";

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Loader2, Search, Wrench } from 'lucide-react';
import { findActas } from '@/lib/actions';
import type { ActaData } from '@/lib/schema';
import { useToast } from "@/hooks/use-toast";
import { useRouter } from 'next/navigation';

export default function MantenimientoPage() {
    const [searchTerm, setSearchTerm] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const { toast } = useToast();
    const router = useRouter();

    const handleSearch = async () => {
        if (!searchTerm.trim()) {
            toast({ title: "Campo vacío", description: "Ingrese un serial, cédula o consecutivo para buscar.", variant: "destructive" });
            return;
        }
        setIsLoading(true);
        const result = await findActas(searchTerm.trim());
        setIsLoading(false);
        if (result && result.length > 0) {
            router.push(`/actas/${result[0].id}/edit`);
        } else {
             toast({
                title: "No Encontrado",
                description: "No se encontró ningún equipo con ese criterio.",
                variant: "default"
            });
            // Don't redirect, stay on the page to allow a new search
            // router.push('/crear-acta');
        }
    };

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
            
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2"><Search className="text-primary"/><span>Consultar Equipo o Acta</span></CardTitle>
                    <CardDescription>
                        Busca un acta por número de serial, cédula o consecutivo para cargar la información de su último mantenimiento.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="flex flex-col sm:flex-row gap-2">
                        <Input 
                            placeholder="Ingresa el serial, cédula o consecutivo" 
                            value={searchTerm} 
                            onChange={(e) => setSearchTerm(e.target.value)} 
                            onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                        />
                        <Button onClick={handleSearch} disabled={isLoading}>
                            {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            Buscar y Crear Acta
                        </Button>
                    </div>
                </CardContent>
            </Card>

             <div className="text-center py-4">
                <p className="text-muted-foreground">o</p>
            </div>
            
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
