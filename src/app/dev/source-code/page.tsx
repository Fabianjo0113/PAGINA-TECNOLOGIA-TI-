
"use client";

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { ScrollArea } from "@/components/ui/scroll-area";
import { PageHeader } from '@/components/page-header';
import { files } from '@/lib/source-code';

// This is a simplified syntax highlighter
const SyntaxHighlighter = ({ code, language }: { code: string; language: string }) => {
    return (
        <pre className="p-4 rounded-md bg-gray-900 text-white overflow-x-auto text-sm">
            <code>
                {code}
            </code>
        </pre>
    );
};

export default function SourceCodePage() {
    const [openFile, setOpenFile] = useState<string | null>(null);

    return (
        <div className="w-full space-y-6">
            <PageHeader 
                title="Código Fuente del Proyecto"
                description="Aquí puedes ver el código completo de todos los archivos de la aplicación."
            />
            <Card>
                <CardContent className="pt-6">
                    <Accordion type="single" collapsible onValueChange={setOpenFile} value={openFile || undefined}>
                        {files.map(file => (
                            <AccordionItem value={file.path} key={file.path}>
                                <AccordionTrigger>{file.path}</AccordionTrigger>
                                <AccordionContent>
                                    <ScrollArea className="h-[500px] w-full">
                                        <SyntaxHighlighter code={file.content} language={file.path.split('.').pop() || 'tsx'} />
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
