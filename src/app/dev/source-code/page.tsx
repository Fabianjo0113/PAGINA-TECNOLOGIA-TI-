"use client";

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { sourceCode } from '@/lib/source-code';
import { ScrollArea } from '@/components/ui/scroll-area';
import { PageHeader } from '@/components/page-header';

export default function SourceCodePage() {
    const [searchTerm, setSearchTerm] = useState('');

    const filteredSourceCode = sourceCode.filter(file =>
        file.path.toLowerCase().includes(searchTerm.toLowerCase())
    );

    return (
        <div className="w-full space-y-6">
            <PageHeader
                title="Visor de Código Fuente del Proyecto"
                description="Explora todos los archivos que componen esta aplicación."
            />
            <Card>
                <CardHeader>
                    <input
                        type="text"
                        placeholder="Buscar archivo por ruta..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full p-2 border rounded-md"
                    />
                </CardHeader>
                <CardContent>
                    <Accordion type="single" collapsible className="w-full">
                        {filteredSourceCode.map((file, index) => (
                            <AccordionItem value={`item-${index}`} key={index}>
                                <AccordionTrigger>{file.path}</AccordionTrigger>
                                <AccordionContent>
                                    <ScrollArea className="h-96 w-full rounded-md border bg-muted p-4">
                                        <pre className="text-sm">{file.content}</pre>
                                    </ScrollArea>
                                </AccordionContent>
                            </AccordionItem>
                        ))}
                    </Accordion>
                </CardContent>
            </Card>
        </div>
    );
}
