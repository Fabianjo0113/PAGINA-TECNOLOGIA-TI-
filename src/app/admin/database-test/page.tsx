
'use client';

import { PageHeader } from '@/components/page-header';
import { AppShell } from '@/components/app-shell';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { ServerOff } from 'lucide-react';

export default function DatabaseTestPage() {
    return (
        <AppShell>
            <div className="w-full space-y-6">
                <PageHeader
                    title="Prueba de Conexión (Deshabilitada)"
                    description="Esta página de prueba ha sido deshabilitada."
                />
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                           <ServerOff className="h-5 w-5 text-muted-foreground" /> 
                           Página Deshabilitada
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <p className="text-muted-foreground">
                            Esta funcionalidad de prueba ha sido deshabilitada porque no es aplicable a la arquitectura actual de la aplicación.
                        </p>
                    </CardContent>
                </Card>
            </div>
        </AppShell>
    );
}
