"use client";

import { useState, useMemo } from 'react';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { sourceFiles } from '@/lib/source-code';
import { PageHeader } from '@/components/page-header';
import { Input } from '@/components/ui/input';
import { Search } from 'lucide-react';
import { ScrollArea } from '@/components/ui/scroll-area';

// Simple syntax highlighting logic
const SyntaxHighlighter = ({ code, language }: { code: string; language: string }) => {
    // A very basic highlighter for demonstration
    const highlight = (text: string) => {
        if (language === 'tsx' || language === 'ts' || language === 'javascript') {
             return text
                .replace(/"(.*?)"/g, '<span class="text-green-400">"$1"</span>')
                .replace(/'(.*?)'/g, '<span class="text-green-400">\'$1\'</span>')
                .replace(/\b(import|export|from|const|let|var|function|return|if|else|async|await|new|Promise|React|useState|useEffect|useMemo)\b/g, '<span class="text-purple-400">$1</span>')
                .replace(/([A-Z][a-zA-Z0-9]+)/g, '<span class="text-yellow-400">$1</span>')
                .replace(/(\(|\)|\{|\}|\[|\])/g, '<span class="text-cyan-400">$1</span>')
                .replace(/(\/\/.*)/g, '<span class="text-gray-500">$1</span>');
        }
        return text;
    }
    return (
        <pre className="bg-[#1e1e1e] p-4 rounded-md overflow-x-auto">
            <code className="text-white font-mono text-sm" dangerouslySetInnerHTML={{ __html: highlight(code) }} />
        </pre>
    );
};


export default function SourceCodePage() {
    const [searchTerm, setSearchTerm] = useState('');

    const filteredFiles = useMemo(() => {
        if (!searchTerm) return sourceFiles;
        return sourceFiles.filter(file => file.path.toLowerCase().includes(searchTerm.toLowerCase()));
    }, [searchTerm]);

    const getLanguage = (path: string) => {
        const extension = path.split('.').pop();
        switch (extension) {
            case 'ts':
            case 'tsx':
                return 'typescript';
            case 'js':
            case 'jsx':
                return 'javascript';
            case 'json':
                return 'json';
            case 'css':
                return 'css';
            case 'md':
                return 'markdown';
            default:
                return 'plaintext';
        }
    };

    return (
        <div className="w-full space-y-6">
            <PageHeader
                title="Visor de Código Fuente del Proyecto"
                description="Explora todos los archivos que componen esta aplicación."
            />

            <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                <Input
                    placeholder="Buscar archivo por ruta..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10 h-11"
                />
            </div>

            <Accordion type="single" collapsible className="w-full">
                <ScrollArea className="h-[calc(100vh-20rem)] border rounded-md">
                    <div className="p-4">
                        {filteredFiles.map((file, index) => (
                            <AccordionItem value={`item-${index}`} key={file.path}>
                                <AccordionTrigger>{file.path}</AccordionTrigger>
                                <AccordionContent>
                                    <SyntaxHighlighter code={file.content} language={getLanguage(file.path)} />
                                </AccordionContent>
                            </AccordionItem>
                        ))}
                    </div>
                </ScrollArea>
            </Accordion>
        </div>
    );
}