
"use client";

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import { analyzeSignature, type SignatureAnalysisOutput } from '@/ai/flows/signature-analysis';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { ThumbsUp, ThumbsDown, AlertCircle } from 'lucide-react';

interface SignatureAnalysisModalProps {
  isOpen: boolean;
  onClose: () => void;
  signatureDataUri: string;
}

export function SignatureAnalysisModal({ isOpen, onClose, signatureDataUri }: SignatureAnalysisModalProps) {
  const [analysisResult, setAnalysisResult] = useState<SignatureAnalysisOutput | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen && signatureDataUri) {
      const performAnalysis = async () => {
        setIsLoading(true);
        setError(null);
        setAnalysisResult(null);
        try {
          const result = await analyzeSignature({ signatureDataUri });
          if (result && result.authenticity && typeof result.authenticity.isValid === 'boolean') {
            setAnalysisResult(result);
          } else {
            console.error("Signature analysis returned unexpected structure:", result);
            setError("El análisis de IA devolvió una respuesta con estructura inesperada.");
            setAnalysisResult(null); 
          }
        } catch (err) {
          console.error("Signature analysis error (fetch/network or server action failure):", err);
          setError(err instanceof Error ? err.message : "Ocurrió un error inesperado durante el análisis.");
          setAnalysisResult(null); 
        } finally {
          setIsLoading(false);
        }
      };
      performAnalysis();
    }
  }, [isOpen, signatureDataUri]);

  const handleOpenChange = (open: boolean) => {
    if (!open) {
      onClose();
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Análisis de Firma con IA</DialogTitle>
          <DialogDescription>
            Resultado del análisis de la firma proporcionada.
          </DialogDescription>
        </DialogHeader>
        <div className="mt-4 space-y-4">
          <div className="border p-2 rounded-md flex justify-center bg-gray-50">
            <Image src={signatureDataUri} alt="Firma Analizada" width={250} height={125} className="object-contain" />
          </div>

          {isLoading && (
            <div className="space-y-2">
              <Skeleton className="h-4 w-1/3" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-3/4" />
            </div>
          )}

          {error && !isLoading && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>Error de Análisis</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {analysisResult && !isLoading && !error && (
            <div>
              {analysisResult.authenticity.isValid ? (
                <Alert variant="default" className="border-green-500 bg-green-50">
                  <ThumbsUp className="h-5 w-5 text-green-600" />
                  <AlertTitle className="text-green-700">Firma Válida</AlertTitle>
                  <AlertDescription className="text-green-600">
                    {analysisResult.authenticity.problems || "La IA considera que la firma es auténtica."}
                  </AlertDescription>
                </Alert>
              ) : (
                <Alert variant="destructive" className="border-red-500 bg-red-50">
                  <ThumbsDown className="h-5 w-5 text-red-600" />
                  <AlertTitle className="text-red-700">Firma Inválida o con Problemas</AlertTitle>
                  <AlertDescription className="text-red-600">
                    {analysisResult.authenticity.problems || "La IA ha detectado problemas con la firma o no pudo validarla."}
                  </AlertDescription>
                </Alert>
              )}
            </div>
          )}
        </div>
        <DialogFooter className="mt-6">
          <Button onClick={onClose} variant="outline">Cerrar</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
