
"use client";

import React, { Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { CheckCircle2, FilePlus, List } from 'lucide-react';
import { AppShell } from '@/components/app-shell';

function SuccessContent() {
    const searchParams = useSearchParams();
    const consecutivo = searchParams.get('consecutivo');

    return (
        <div className="flex items-center justify-center py-12">
            <Card className="w-full max-w-lg mx-auto text-center shadow-lg">
                <CardHeader>
                    <div className="mx-auto bg-green-100 rounded-full p-3 w-fit">
                        <CheckCircle2 className="h-10 w-10 text-green-600" />
                    </div>
                    <CardTitle className="mt-4 text-2xl">¡Solicitud Enviada con Éxito!</CardTitle>
                    <CardDescription>
                        Tu solicitud de viático ha sido registrada y enviada para su aprobación.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <p className="text-muted-foreground">Tu número de consecutivo es:</p>
                    <p className="text-xl font-bold my-2 text-primary">{consecutivo || 'N/A'}</p>
                    <p className="text-sm text-muted-foreground mt-4">
                        Puedes hacer seguimiento del estado de tu solicitud en el historial de viáticos.
                    </p>
                </CardContent>
                <CardFooter className="flex flex-col sm:flex-row justify-center gap-4">
                    <Button asChild>
                        <Link href="/financiera/viaticos">
                            <FilePlus className="mr-2 h-4 w-4" />
                            Crear Nueva Solicitud
                        </Link>
                    </Button>
                    <Button asChild variant="outline">
                        <Link href="/financiera/viaticos/historial">
                             <List className="mr-2 h-4 w-4" />
                            Ver Historial de Viáticos
                        </Link>
                    </Button>
                </CardFooter>
            </Card>
        </div>
    );
}

export default function ViaticoSuccessPage() {
    return (
        <AppShell>
            <Suspense fallback={<div>Cargando...</div>}>
                <SuccessContent />
            </Suspense>
        </AppShell>
    )
}
