
"use client";

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';
import { Terminal } from 'lucide-react';

export default function DocumentacionPage() {
    return (
        <div className="w-full h-[calc(100vh-12rem)] flex flex-col gap-6">
            <Card>
                <CardHeader>
                    <CardTitle>Documentación del Proyecto</CardTitle>
                    <CardDescription>
                        Aquí puedes explorar la documentación técnica completa del proyecto, generada automáticamente a partir del código fuente.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                   <Alert>
                      <Terminal className="h-4 w-4" />
                      <AlertTitle>¡Aviso Importante!</AlertTitle>
                      <AlertDescription>
                        Para generar o actualizar la documentación, ejecuta el comando <code className="font-mono bg-muted px-1.5 py-1 rounded">npm run docs</code> en tu terminal y luego refresca esta página.
                      </AlertDescription>
                    </Alert>
                </CardContent>
            </Card>
            <div className="flex-grow w-full border-2 border-dashed rounded-lg overflow-hidden">
                <iframe
                    src="/docs/index.html"
                    title="Documentación del Proyecto"
                    className="w-full h-full border-0"
                />
            </div>
        </div>
    );
}
