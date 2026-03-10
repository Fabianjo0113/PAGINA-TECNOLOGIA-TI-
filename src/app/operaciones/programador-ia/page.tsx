
"use client";

import { PageHeader } from '@/components/page-header';
import { AppShell } from '@/components/app-shell';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Bot } from 'lucide-react';

export default function ProgramadorIaPage() {
    return (
        <AppShell>
            <div className="w-full space-y-6">
                <PageHeader 
                    title="Programador de Mantenimiento con IA"
                    description="Esta funcionalidad está temporalmente deshabilitada."
                />
                <Card className="text-center py-20">
                    <CardHeader>
                        <div className="mx-auto bg-yellow-100 rounded-full p-3 w-fit text-yellow-600">
                            <Bot className="h-8 w-8" />
                        </div>
                        <CardTitle className="mt-4">Próximamente</CardTitle>
                        <CardDescription>El programador de mantenimiento con IA está en desarrollo y estará disponible pronto.</CardDescription>
                    </CardHeader>
                </Card>
            </div>
        </AppShell>
    );
}
