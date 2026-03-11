
"use client";

import React from 'react';
import { getDocumentoBySlug } from '@/lib/actions';
import { useRouter, notFound } from 'next/navigation';
import { PageHeader } from '@/components/page-header';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { ArrowLeft, Loader2 } from 'lucide-react';
import { AppShell } from '@/components/app-shell';

function DocumentoPageComponent() {
    const router = useRouter();
    const [documento, setDocumento] = React.useState<{ title: string; description: string; content: string } | null>(null);
    const [loading, setLoading] = React.useState(true);

    React.useEffect(() => {
        async function fetchDocumento() {
            const data = await getDocumentoBySlug('recomendaciones-evolucion-proyecto');
            if (!data) {
                notFound();
                return;
            }
            setDocumento(data);
            setLoading(false);
        }
        fetchDocumento();
    }, []);

    if (loading) {
        return <div className="flex justify-center items-center h-64"><Loader2 className="h-8 w-8 animate-spin" /></div>;
    }
    
    if(!documento) return null;

    return (
        <div className="w-full space-y-6">
            <PageHeader title={documento.title} description={documento.description} />
             <div className="flex justify-end items-center">
                <Button asChild variant="outline"><Link href="/documentacion"><ArrowLeft className="mr-2 h-4 w-4" /> Volver</Link></Button>
            </div>
            <Card>
                <CardContent className="pt-6">
                    <div className="prose dark:prose-invert max-w-none" dangerouslySetInnerHTML={{ __html: documento.content }} />
                </CardContent>
            </Card>
        </div>
    );
}

export default function RecomendacionesPage() {
    return (
        <AppShell>
            <DocumentoPageComponent />
        </AppShell>
    );
}
