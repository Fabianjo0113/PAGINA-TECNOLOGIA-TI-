
'use client';

import { useEffect, useState } from 'react';
import { PageHeader } from '@/components/page-header';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Skeleton } from '@/components/ui/skeleton';
import { AppShell } from '@/components/app-shell';

function DatabaseInfoPageComponent() {
    const [backendData, setBackendData] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        async function fetchData() {
            try {
                const response = await fetch('/backend.json');
                if (!response.ok) {
                    throw new Error(`HTTP error! status: ${response.status}`);
                }
                const data = await response.json();
                setBackendData(data);
            } catch (e: any) {
                setError(`Failed to load database information: ${e.message}`);
                console.error(e);
            } finally {
                setLoading(false);
            }
        }
        fetchData();
    }, []);

    if (loading) {
        return (
             <div className="w-full space-y-6">
                <PageHeader
                    title="Información de la Base de Datos"
                    description="Un resumen técnico de las entidades, estructura y reglas de la base de datos."
                />
                <Card><CardHeader><Skeleton className="h-6 w-1/3" /></CardHeader><CardContent><Skeleton className="h-40 w-full" /></CardContent></Card>
                <Card><CardHeader><Skeleton className="h-6 w-1/4" /></CardHeader><CardContent><Skeleton className="h-10 w-full" /></CardContent></Card>
                <Card><CardHeader><Skeleton className="h-6 w-1/3" /></CardHeader><CardContent><Skeleton className="h-64 w-full" /></CardContent></Card>
            </div>
        );
    }
    
    if (error || !backendData) {
         return (
            <div className="w-full space-y-6">
                 <PageHeader
                    title="Error"
                    description="No se pudo cargar la información de la base de datos."
                />
                <Card>
                    <CardHeader><CardTitle className="text-destructive">Error de Carga</CardTitle></CardHeader>
                    <CardContent><p>{error}</p></CardContent>
                </Card>
            </div>
        );
    }

    const { entities, auth, firestore } = backendData;

    return (
        <div className="w-full space-y-6">
            <PageHeader
                title="Información de la Base de Datos"
                description="Un resumen técnico de las entidades, estructura y reglas de la aplicación."
            />

            <Card>
                <CardHeader>
                    <CardTitle>Entidades de Datos Principales</CardTitle>
                    <CardDescription>Estos son los modelos de datos fundamentales de la aplicación.</CardDescription>
                </CardHeader>
                <CardContent>
                    <Accordion type="single" collapsible className="w-full">
                        {Object.entries(entities).map(([key, entity]: [string, any]) => (
                            <AccordionItem value={key} key={key}>
                                <AccordionTrigger>{entity.title}</AccordionTrigger>
                                <AccordionContent>
                                    <p className="text-sm text-muted-foreground mb-4">{entity.description}</p>
                                    <div className="table-responsive">
                                        <Table>
                                            <TableHeader>
                                                <TableRow>
                                                    <TableHead>Campo</TableHead>
                                                    <TableHead>Tipo</TableHead>
                                                    <TableHead>Descripción</TableHead>
                                                    <TableHead>Requerido</TableHead>
                                                </TableRow>
                                            </TableHeader>
                                            <TableBody>
                                                {Object.entries(entity.properties).map(([propKey, propValue]: [string, any]) => (
                                                    <TableRow key={propKey}>
                                                        <TableCell className="font-medium">{propKey}</TableCell>
                                                        <TableCell>{propValue.type}{propValue.format ? ` (${propValue.format})` : ''}</TableCell>
                                                        <TableCell>{propValue.description}</TableCell>
                                                        <TableCell>{entity.required?.includes(propKey) ? 'Sí' : 'No'}</TableCell>
                                                    </TableRow>
                                                ))}
                                            </TableBody>
                                        </Table>
                                    </div>
                                </AccordionContent>
                            </AccordionItem>
                        ))}
                    </Accordion>
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle>Autenticación</CardTitle>
                    <CardDescription>Configuración de la autenticación de usuarios.</CardDescription>
                </CardHeader>
                <CardContent>
                    <p>Proveedores Habilitados:</p>
                    <div className="flex gap-2 mt-2">
                        {auth.providers.map((provider: string) => (
                            <Badge key={provider} variant="secondary">{provider}</Badge>
                        ))}
                    </div>
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle>Estructura de Firestore</CardTitle>
                    <CardDescription>Cómo se organizan los datos en las colecciones de la base de datos.</CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="space-y-4">
                        {Object.entries(firestore).map(([path, definition]: [string, any]) => (
                             <div key={path} className="p-3 border rounded-md">
                                <p className="font-mono text-sm text-primary">{path}</p>
                                <p className="text-xs text-muted-foreground mt-1">{definition.description}</p>
                                <Badge variant="outline" className="mt-2 text-xs">
                                    Schema: {typeof definition.schema === 'string' ? definition.schema.split('/').pop() : definition.schema?.$ref.split('/').pop()}
                                </Badge>
                             </div>
                        ))}
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}

export default function DatabaseInfoPage() {
    return (
        <AppShell>
            <DatabaseInfoPageComponent />
        </AppShell>
    );
}
