
"use client";

import { InformeTecnicoForm } from '@/components/informe-tecnico-form';
import type { InformeTecnicoData } from '@/lib/schema';
import { Button } from '@/components/ui/button';
import { Printer, ArrowLeft } from 'lucide-react';
import Link from 'next/link';

interface InformeTecnicoViewProps {
    informe: InformeTecnicoData;
}

export function InformeTecnicoView({ informe }: InformeTecnicoViewProps) {
    
    const handlePrint = () => {
        window.print();
    };

    return (
        <div className="informe-tecnico-container">
            <div className="container mx-auto py-6 px-4 print-hide">
                <div className="flex flex-col sm:flex-row gap-4 justify-between items-center mb-6">
                    <Button variant="outline" asChild>
                        <Link href="/gestion-actas/informe-tecnico/historial">
                        <ArrowLeft className="mr-2 h-4 w-4" /> Volver al Historial
                        </Link>
                    </Button>
                    <h1 className="text-xl md:text-2xl font-bold text-center sm:text-left flex-grow">
                        Detalle del Informe: {informe.consecutivo}
                    </h1>
                    <Button onClick={handlePrint}>
                        <Printer className="mr-2 h-4 w-4" /> Imprimir / Guardar PDF
                    </Button>
                </div>
            </div>
            <InformeTecnicoForm initialData={informe} readOnly={true} />
        </div>
    );
}
