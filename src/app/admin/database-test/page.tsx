
'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Loader2, Server } from 'lucide-react';
import { PageHeader } from '@/components/page-header';
import { useAuth } from '@/hooks/use-auth';
import { AppShell } from '@/components/app-shell';

function DatabaseTestPageComponent() {
    const [loadingPublic, setLoadingPublic] = useState(false);
    const [resultPublic, setResultPublic] = useState<any>(null);
    const [errorPublic, setErrorPublic] = useState<string | null>(null);

    const testPublicConnection = async () => {
        setLoadingPublic(true);
        setResultPublic(null);
        setErrorPublic(null);
        try {
            const response = await fetch('/api/');
            if (!response.ok) {
                const errorText = await response.text();
                throw new Error(`Error del servidor: ${response.status} ${response.statusText}. Detalles: ${errorText}`);
            }
            const data = await response.json();
            setResultPublic(data);
        } catch (e: any) {
            setErrorPublic(e.message || "Ocurrió un error al conectar con la API pública.");
        } finally {
            setLoadingPublic(false);
        }
    };

    return (
        <div className="w-full space-y-6">
            <PageHeader
                title="Prueba de Conexión a Base de Datos"
                description="Verifica que el backend pueda conectarse correctamente a la base de datos."
            />
            <div className="grid md:grid-cols-1 gap-6">
                {/* Public Connection Test */}
                <Card>
                    <CardHeader>
                        <CardTitle>Prueba de Conexión Pública</CardTitle>
                        <CardDescription>
                            Llama a la función <strong>/api</strong> que se conecta a la base de datos de Cloud SQL.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <Button onClick={testPublicConnection} disabled={loadingPublic}>
                            {loadingPublic ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Server className="mr-2 h-4 w-4" />}
                            Probar Conexión a BD
                        </Button>
                         {errorPublic && (
                            <Card className="mt-4 bg-destructive/10 border-destructive">
                                <CardHeader><CardTitle className="text-destructive text-base">Error</CardTitle></CardHeader>
                                <CardContent><p className="font-mono text-xs text-destructive">{errorPublic}</p></CardContent>
                            </Card>
                        )}
                        {resultPublic && (
                            <Card className="mt-4">
                                <CardHeader><CardTitle className="text-green-600 text-base">¡Conexión Exitosa!</CardTitle></CardHeader>
                                <CardContent><pre className="mt-2 p-2 bg-muted rounded-md text-xs">{JSON.stringify(resultPublic, null, 2)}</pre></CardContent>
                            </Card>
                        )}
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}

export default function DatabaseTestPage() {
    return (
        <AppShell>
            <DatabaseTestPageComponent />
        </AppShell>
    );
}
