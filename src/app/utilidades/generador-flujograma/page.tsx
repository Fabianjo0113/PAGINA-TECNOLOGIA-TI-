
"use client";

import { useState, useRef, useEffect } from 'react';
import mermaid from 'mermaid';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Loader2, Wand2, Clipboard, Check } from 'lucide-react';
import { generateFlowchart } from '@/ai/flows/generate-flowchart-flow';
import { PageHeader } from '@/components/page-header';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/hooks/use-toast';
import { AppShell } from '@/components/app-shell';

// Initialize Mermaid on the client side
if (typeof window !== 'undefined') {
    mermaid.initialize({
        startOnLoad: false,
        theme: 'base',
        themeVariables: {
          background: '#ffffff',
          primaryColor: '#F8F9FA',
          primaryTextColor: '#1C2B3A',
          primaryBorderColor: '#DEE2E6',
          lineColor: '#3B82F6',
          textColor: '#030712',
          fontSize: '14px',
        }
    });
}

function GeneradorFlujogramaPageComponent() {
  const { toast } = useToast();
  const [description, setDescription] = useState('');
  const [flowchartCode, setFlowchartCode] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isRendering, setIsRendering] = useState(false);
  const [hasCopied, setHasCopied] = useState(false);
  const diagramRef = useRef<HTMLDivElement>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const renderDiagram = async () => {
      if (flowchartCode && diagramRef.current) {
        setIsRendering(true);
        setError(null);
        try {
          // Add a unique ID to prevent mermaid from complaining about re-rendering
          const uniqueId = `mermaid-diagram-${Date.now()}`;
          const { svg } = await mermaid.render(uniqueId, flowchartCode);
          if (diagramRef.current) {
            diagramRef.current.innerHTML = svg;
          }
        } catch (e: any) {
          console.error("Mermaid rendering error:", e);
          setError("Error en la sintaxis del diagrama. No se puede visualizar.");
        } finally {
          setIsRendering(false);
        }
      }
    };
    renderDiagram();
  }, [flowchartCode]);

  const handleGenerate = async () => {
    if (!description.trim()) {
        toast({ title: 'Descripción vacía', description: 'Por favor, describe el proceso que quieres diagramar.', variant: 'destructive' });
        return;
    };
    setIsLoading(true);
    setFlowchartCode('');
    setError(null);
    try {
      const response = await generateFlowchart({ description });
      setFlowchartCode(response.flowchartCode);
    } catch (e) {
      console.error(e);
      toast({ title: 'Error de IA', description: 'No se pudo generar el flujograma.', variant: 'destructive' });
      setError("La IA no pudo generar un diagrama. Intenta reformular tu descripción.");
    } finally {
      setIsLoading(false);
    }
  };

  const copyToClipboard = () => {
    if (flowchartCode) {
        navigator.clipboard.writeText(flowchartCode);
        setHasCopied(true);
        toast({ title: 'Copiado', description: 'El código del diagrama ha sido copiado.' });
        setTimeout(() => setHasCopied(false), 2000);
    }
  };

  return (
    <div className="w-full space-y-6">
      <PageHeader
        title="Generador de Flujogramas con IA"
        description="Describe un proceso con tus palabras y la IA lo convertirá en un diagrama de flujo profesional."
      />
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        <Card>
          <CardHeader>
            <CardTitle>1. Describe el Proceso</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <Textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Ejemplo: El usuario crea una solicitud. Luego, el líder de equipo la aprueba. Si es aprobada, pasa a contabilidad para el pago. Si es rechazada, se notifica al usuario y se cierra el caso."
                rows={10}
                className="text-base"
              />
              <Button onClick={handleGenerate} disabled={isLoading} className="w-full">
                {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Wand2 className="mr-2 h-4 w-4" />}
                {isLoading ? 'Generando...' : 'Generar Diagrama'}
              </Button>
            </div>
          </CardContent>
        </Card>
        <Card className="lg:sticky top-20">
          <CardHeader>
             <div className="flex justify-between items-center">
                <CardTitle>2. Resultado del Diagrama</CardTitle>
                 {flowchartCode && (
                     <Button variant="ghost" size="sm" onClick={copyToClipboard}>
                        {hasCopied ? <Check className="h-4 w-4 text-green-500"/> : <Clipboard className="h-4 w-4"/>}
                        <span className="ml-2">{hasCopied ? 'Copiado!' : 'Copiar Código'}</span>
                    </Button>
                 )}
             </div>
          </CardHeader>
          <CardContent className="min-h-[300px] flex items-center justify-center bg-muted/30 rounded-b-lg">
            {isLoading || isRendering ? (
              <Skeleton className="h-[250px] w-full" />
            ) : error ? (
                <p className="text-destructive text-center p-4">{error}</p>
            ) : flowchartCode ? (
              <div ref={diagramRef} className="w-full" />
            ) : (
              <p className="text-muted-foreground text-center">El diagrama aparecerá aquí.</p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default function GeneradorFlujogramaPage() {
    return (
        <AppShell>
            <GeneradorFlujogramaPageComponent />
        </AppShell>
    )
}
