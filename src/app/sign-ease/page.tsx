
"use client";

import React, { useRef, useState, useCallback } from 'react';
import Link from 'next/link';
import { ArrowLeft, Download, Trash2, ScanLine } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import SignatureCanvas, { type SignatureCanvasRef } from '@/components/sign-ease/signature-canvas';
import { useToast } from '@/hooks/use-toast';
import { SignatureAnalysisModal } from '@/components/signature-analysis-modal';

export default function SignEasePage() {
  const signatureCanvasRef = useRef<SignatureCanvasRef>(null);
  const { toast } = useToast();
  const [signatureDataUrl, setSignatureDataUrl] = useState<string | null>(null);
  const [isSignatureEmpty, setIsSignatureEmpty] = useState(true);
  const [isAnalysisModalOpen, setIsAnalysisModalOpen] = useState(false);

  const handleDrawEnd = useCallback((isEmpty: boolean) => {
    setIsSignatureEmpty(isEmpty);
    if (!isEmpty) {
      const dataUrl = signatureCanvasRef.current?.toDataURL();
      setSignatureDataUrl(dataUrl || null);
    } else {
      setSignatureDataUrl(null);
    }
  }, []);

  const handleClear = () => {
    signatureCanvasRef.current?.clear();
    setSignatureDataUrl(null);
    setIsSignatureEmpty(true);
    toast({ title: "Lienzo Limpio", description: "La firma ha sido borrada." });
  };

  const handleDownload = () => {
    if (isSignatureEmpty) {
      toast({ title: "Lienzo Vacío", description: "Por favor, dibuje una firma antes de descargar.", variant: "destructive" });
      return;
    }
    const dataUrl = signatureCanvasRef.current?.toDataURL();
    if (dataUrl) {
      const link = document.createElement('a');
      link.href = dataUrl;
      link.download = 'signature.png';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      toast({ title: "Firma Descargada", description: "La imagen de la firma se ha guardado." });
    }
  };

  const handleAnalyze = () => {
    if (isSignatureEmpty || !signatureDataUrl) {
      toast({ title: "Lienzo Vacío", description: "Por favor, dibuje una firma antes de analizar.", variant: "destructive" });
      return;
    }
    setIsAnalysisModalOpen(true);
  };

  return (
    <div className="min-h-screen w-full bg-background flex flex-col items-center justify-center p-4 relative">
      <Link href="/" passHref>
        <Button variant="outline" className="absolute top-6 left-6 z-10 !h-12 !w-12 rounded-full !p-0">
          <ArrowLeft className="h-6 w-6" />
          <span className="sr-only">Volver al inicio</span>
        </Button>
      </Link>
      
      <Card className="w-full max-w-2xl shadow-2xl">
        <CardHeader className="text-center">
          <CardTitle className="text-3xl font-bold font-headline">SignEase</CardTitle>
          <CardDescription>Dibuja tu firma en el lienzo de abajo.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="w-full h-auto aspect-[2/1] bg-white rounded-lg border-2 border-dashed border-primary overflow-hidden">
            <SignatureCanvas
              ref={signatureCanvasRef}
              width={800}
              height={400}
              onDrawEnd={handleDrawEnd}
              className="w-full h-full"
            />
          </div>
          
          {signatureDataUrl && (
            <div className="space-y-2">
              <h3 className="text-center text-sm font-medium text-muted-foreground">Vista Previa</h3>
              <div className="p-4 border rounded-lg bg-gray-50 flex justify-center">
                <img src={signatureDataUrl} alt="Vista previa de la firma" className="h-24 object-contain" />
              </div>
            </div>
          )}
        </CardContent>
        <CardFooter className="flex flex-col sm:flex-row justify-center gap-3">
          <Button variant="outline" onClick={handleClear}>
            <Trash2 className="mr-2 h-4 w-4" />
            Limpiar
          </Button>
          <Button onClick={handleDownload} disabled={isSignatureEmpty}>
            <Download className="mr-2 h-4 w-4" />
            Descargar
          </Button>
          <Button variant="secondary" onClick={handleAnalyze} disabled={isSignatureEmpty}>
            <ScanLine className="mr-2 h-4 w-4" />
            Analizar Firma (IA)
          </Button>
        </CardFooter>
      </Card>
      
      {signatureDataUrl && (
        <SignatureAnalysisModal
          isOpen={isAnalysisModalOpen}
          onClose={() => setIsAnalysisModalOpen(false)}
          signatureDataUri={signatureDataUrl}
        />
      )}
    </div>
  );
}
