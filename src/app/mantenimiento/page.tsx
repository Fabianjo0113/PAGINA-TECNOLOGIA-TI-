
"use client";

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Wrench, Search, Loader2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { findLatestActaBySerial } from '@/lib/actions';
import { useToast } from "@/hooks/use-toast";

export default function MantenimientoPage() {
    const router = useRouter();
    const [searchTerm, setSearchTerm] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const { toast } = useToast();

    const handleSearchAndCreate = async () => {
        if (!searchTerm.trim()) {
            // If search is empty, go directly to create a blank acta
            router.push('/crear-acta');
            return;
        }

        setIsLoading(true);
        try {
            const acta = await findLatestActaBySerial(searchTerm);
            if (acta) {
                toast({
                    title: "Acta Encontrada",
                    description: `Cargando datos del acta ${acta.consecutivo} para crear una nueva.`,
                });
                router.push(`/actas/${acta.id}/edit`);
            } else {
                toast({
                    title: "No se encontró acta",
                    description: "Se creará un acta nueva. Si buscaste por cédula, esta se usará.",
                    variant: "default",
                });
                // Check if the search term could be a 'cedula' (numeric)
                const isNumeric = /^\d+$/.test(searchTerm);
                if (isNumeric) {
                     router.push(`/crear-acta?cedula=${searchTerm}`);
                } else {
                     router.push('/crear-acta');
                }
            }
        } catch (error) {
            console.error("Search error:", error);
            toast({ title: "Error", description: "Ocurrió un error durante la búsqueda.", variant: "destructive" });
            setIsLoading(false);
        }
        // Don't set isLoading to false here, as we are navigating away
    };
    
    const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
        if (event.key === 'Enter') {
            handleSearchAndCreate();
        }
    };

    return (
        <div className="w-full space-y-6 flex flex-col items-center">
            <header
                className="relative w-full max-w-4xl h-52 bg-cover bg-center rounded-lg overflow-hidden flex flex-col justify-center items-center text-white"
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
            
            <Card className="w-full max-w-xl">
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <Search className="text-primary h-6 w-6"/>
                        <span>Consultar Equipo o Acta</span>
                    </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                     <Input 
                        placeholder="Ingrese serial, cédula o consecutivo"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        onKeyDown={handleKeyDown}
                        className="h-11 text-base"
                      />
                     <Button 
                        className="w-full h-12 text-lg" 
                        onClick={handleSearchAndCreate} 
                        disabled={isLoading}
                    >
                        {isLoading ? <Loader2 className="mr-2 h-5 w-5 animate-spin" /> : <Wrench className="mr-2 h-5 w-5" />}
                        {isLoading ? "Buscando..." : "Buscar y Crear Acta"}
                    </Button>
                </CardContent>
            </Card>
        </div>
    );
}
