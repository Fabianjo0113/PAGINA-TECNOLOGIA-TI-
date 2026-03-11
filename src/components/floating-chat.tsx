
"use client";

import { useState, useRef, useEffect } from 'react';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Send, Bot, User, Loader2, X, Paperclip, FileText } from 'lucide-react';
import { queryKnowledgeBase, type KnowledgeBaseInput } from '@/ai/flows/knowledge-base-flow';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import { useLanguage } from '@/context/language-context';


interface FloatingChatProps {
    isOpen: boolean;
    onClose: () => void;
}

export function FloatingChat({ isOpen, onClose }: FloatingChatProps) {
    const { t } = useLanguage();
    const [messages, setMessages] = useState<{ role: 'user' | 'model'; content: string }[]>([]);
    const [input, setInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [documentContent, setDocumentContent] = useState<string | null>(null);
    const [documentName, setDocumentName] = useState<string | null>(null);
    const scrollAreaRef = useRef<HTMLDivElement>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const { toast } = useToast();

    useEffect(() => {
        // Only set the initial message if the chat is opened and there are no messages yet.
        if (isOpen && messages.length === 0) {
            setMessages([{ role: 'model', content: t('ai_assistant_greeting') }]);
        }
    }, [isOpen, t, messages.length]);


    useEffect(() => {
        if (scrollAreaRef.current) {
            scrollAreaRef.current.scrollTo({ top: scrollAreaRef.current.scrollHeight, behavior: 'smooth' });
        }
    }, [messages]);

    const handleSendMessage = async () => {
        if (!input.trim() || isLoading) return;

        const userMessage = { role: 'user' as const, content: input };
        setMessages((prev) => [...prev, userMessage]);
        setInput('');
        setIsLoading(true);

        try {
            const knowledgeInput: KnowledgeBaseInput = {
                query: input,
                ...(documentContent && { documentContent }),
            };
            const response = await queryKnowledgeBase(knowledgeInput);
            setMessages((prev) => [...prev, { role: 'model', content: response }]);
        } catch (error) {
            console.error("Error querying knowledge base:", error);
            const errorMessage = error instanceof Error ? error.message : "No se pudo obtener una respuesta.";
            setMessages((prev) => [...prev, { role: 'model', content: `Error: ${errorMessage}` }]);
        } finally {
            setIsLoading(false);
        }
    };
    
    const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file) {
            setIsLoading(true);
            setDocumentName(file.name);
            toast({ title: t('processing_file'), description: t('file_is_loading', file.name) });

            try {
                let content = '';
                if (file.type === 'application/pdf') {
                    const pdfjs = await import('pdfjs-dist/build/pdf.mjs');
                    // This is needed for the worker to be loaded correctly.
                    pdfjs.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjs.version}/pdf.worker.min.js`;
                    const arrayBuffer = await file.arrayBuffer();
                    const pdf = await pdfjs.getDocument(arrayBuffer).promise;
                    let text = '';
                    for (let i = 1; i <= pdf.numPages; i++) {
                        const page = await pdf.getPage(i);
                        const textContent = await page.getTextContent();
                        text += textContent.items.map(item => (item as any).str).join(' ');
                    }
                    content = text;
                } else if (file.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
                    const mammoth = (await import('mammoth')).default;
                    const arrayBuffer = await file.arrayBuffer();
                    const result = await mammoth.extractRawText({ arrayBuffer });
                    content = result.value;
                } else if (file.type === 'text/plain') {
                    content = await file.text();
                } else {
                    toast({ title: t('unsupported_format'), description: t('unsupported_format_desc'), variant: 'destructive' });
                    setDocumentName(null);
                    setIsLoading(false);
                    return;
                }
                setDocumentContent(content);
                toast({ title: t('file_ready'), description: t('file_ready_desc', file.name) });
            } catch (error) {
                console.error("Error processing file:", error);
                toast({ title: t('file_process_error'), description: t('file_process_error_desc'), variant: 'destructive' });
                setDocumentName(null);
            } finally {
                setIsLoading(false);
            }
        }
    };

    const handleRemoveDocument = () => {
        setDocumentContent(null);
        setDocumentName(null);
        if (fileInputRef.current) {
            fileInputRef.current.value = '';
        }
        toast({
            title: t('file_removed'),
            description: t('file_removed_desc'),
        });
    };
    
    if (!isOpen) {
        return null;
    }

    return (
        <Card className={cn(
            "fixed bottom-24 right-6 z-50 w-[calc(100vw-3rem)] max-w-md h-[60vh] max-h-[700px] flex flex-col shadow-2xl",
            "transition-all duration-300 ease-in-out",
            "origin-bottom-right",
            isOpen ? "opacity-100 scale-100" : "opacity-0 scale-95 pointer-events-none"
        )}>
            <CardHeader className="flex flex-row items-center justify-between border-b p-4">
                <div className="space-y-1">
                    <CardTitle className="text-lg flex items-center gap-2">
                        <Image src="https://i.ibb.co/PZmsLqqZ/logo-chat.png" alt={t('ai_assistant')} width={24} height={24} />
                        {t('ai_assistant')}
                    </CardTitle>
                    <CardDescription className="text-xs">{t('ai_assistant_description')}</CardDescription>
                </div>
                <Button variant="ghost" size="icon" onClick={onClose} className="h-8 w-8 rounded-full">
                    <X className="h-4 w-4" />
                </Button>
            </CardHeader>
            <CardContent className="flex-grow p-0 overflow-hidden">
                <ScrollArea className="h-full p-4" ref={scrollAreaRef}>
                    <div className="space-y-4">
                        {messages.map((message, index) => (
                            <div key={index} className={`flex items-start gap-3 text-sm ${message.role === 'user' ? 'justify-end' : ''}`}>
                                {message.role === 'model' && (
                                    <Avatar className="h-8 w-8 border border-primary/20">
                                        <AvatarFallback className="bg-primary/10 text-primary"><Bot className="h-5 w-5" /></AvatarFallback>
                                    </Avatar>
                                )}
                                <div className={`rounded-lg p-3 max-w-sm break-words ${message.role === 'user' ? 'bg-primary text-primary-foreground' : 'bg-muted'}`}>
                                    <p className="whitespace-pre-wrap">{message.content}</p>
                                </div>
                                {message.role === 'user' && (
                                    <Avatar className="h-8 w-8">
                                        <AvatarFallback><User className="h-5 w-5" /></AvatarFallback>
                                    </Avatar>
                                )}
                            </div>
                        ))}
                        {isLoading && (
                            <div className="flex items-start gap-3">
                                <Avatar className="h-8 w-8 border border-primary/20">
                                    <AvatarFallback className="bg-primary/10 text-primary"><Bot className="h-5 w-5" /></AvatarFallback>
                                </Avatar>
                                <div className="rounded-lg p-3 bg-muted flex items-center">
                                    <Loader2 className="h-5 w-5 animate-spin"/>
                                </div>
                            </div>
                        )}
                    </div>
                </ScrollArea>
            </CardContent>
            <CardFooter className="p-2 border-t flex flex-col gap-2">
                 {documentName && (
                    <div className="flex items-center justify-between w-full p-2 text-xs bg-muted rounded-md">
                        <div className="flex items-center gap-2 truncate">
                            <FileText className="h-4 w-4 text-primary shrink-0" />
                            <span className="truncate" title={documentName}>{documentName}</span>
                        </div>
                        <Button variant="ghost" size="icon" className="h-6 w-6" onClick={handleRemoveDocument}>
                            <X className="h-4 w-4" />
                        </Button>
                    </div>
                )}
                <div className="flex w-full items-center space-x-2">
                    <input type="file" ref={fileInputRef} onChange={handleFileChange} className="hidden" accept=".txt,.pdf,.docx" />
                    <Button variant="ghost" size="icon" onClick={() => fileInputRef.current?.click()}>
                        <Paperclip className="h-5 w-5"/>
                    </Button>
                    <Input
                        type="text"
                        placeholder={t('type_your_question')}
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
                        disabled={isLoading}
                    />
                    <Button onClick={handleSendMessage} disabled={isLoading || !input.trim()}>
                        {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                    </Button>
                </div>
            </CardFooter>
        </Card>
    );
}
