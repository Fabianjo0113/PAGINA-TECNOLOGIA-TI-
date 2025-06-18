
"use client";

import React, { useState, useRef, useEffect } from 'react';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import SignatureCanvas, { type SignatureCanvasRef } from '@/components/sign-ease/signature-canvas';
import { analyzeSignature, type SignatureAnalysisOutput } from '@/ai/flows/signature-analysis';
import { useToast } from '@/hooks/use-toast';
import { Eraser, ScanLine, Download, Loader2, AlertTriangle, CheckCircle2 } from 'lucide-react';

export default function SignEasePage() {
  const canvasRef = useRef<SignatureCanvasRef>(null);
  const { toast } = useToast();

  const [signatureDataUrl, setSignatureDataUrl] = useState<string | null>(null);
  const [analysisResult, setAnalysisResult] = useState<SignatureAnalysisOutput | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isCanvasPristine, setIsCanvasPristine] = useState(true);
  
  // Effect to ensure canvas is cleared on initial load if needed, and to check pristine state.
  useEffect(() => {
    if (canvasRef.current) {
      setIsCanvasPristine(canvasRef.current.isEmpty());
    }
  }, []);


  const handleClearSignature = () => {
    canvasRef.current?.clear();
    setSignatureDataUrl(null);
    setAnalysisResult(null);
    setIsCanvasPristine(true);
  };

  const handleAnalyzeSignature = async () => {
    if (!canvasRef.current || canvasRef.current.isEmpty()) {
      toast({
        title: 'Canvas Empty',
        description: 'Please draw a signature before analyzing.',
        variant: 'destructive',
      });
      return;
    }

    const dataUrl = canvasRef.current.toDataURL('image/png');
    if (!dataUrl) {
       toast({
        title: 'Canvas Empty',
        description: 'Could not get signature data. Please try drawing again.',
        variant: 'destructive',
      });
      return;
    }

    setSignatureDataUrl(dataUrl); // Set for preview
    setIsAnalyzing(true);
    setAnalysisResult(null);

    try {
      const result = await analyzeSignature({ signatureDataUri: dataUrl });
      setAnalysisResult(result);
      if (result.authenticity.isValid) {
        toast({
          title: 'Analysis Complete',
          description: 'Signature appears authentic.',
        });
      } else {
         toast({
          title: 'Analysis Complete',
          description: `Signature has potential issues: ${result.authenticity.problems}`,
          variant: 'default', // Use default or a custom warning variant if available
        });
      }
    } catch (error) {
      console.error('Signature analysis error:', error);
      toast({
        title: 'Analysis Failed',
        description: error instanceof Error ? error.message : 'An unknown error occurred during analysis.',
        variant: 'destructive',
      });
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleDownloadSignature = () => {
    if (!signatureDataUrl) {
      toast({
        title: 'No Signature',
        description: 'Please draw and analyze a signature first.',
        variant: 'destructive',
      });
      return;
    }
    const link = document.createElement('a');
    link.href = signatureDataUrl;
    link.download = 'signature.png';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleCanvasDrawEnd = (isEmpty: boolean) => {
    setIsCanvasPristine(isEmpty);
    if (isEmpty) {
        // If canvas becomes empty (e.g. after a clear), reset preview and analysis
        setSignatureDataUrl(null);
        setAnalysisResult(null);
    } else {
        // Optionally, update signatureDataUrl for live preview as user draws
        // For now, we only set it on analyze
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 bg-background">
      <Card className="w-full max-w-2xl shadow-2xl rounded-xl">
        <CardHeader className="text-center">
          <CardTitle className="text-4xl font-headline text-primary">SignEase</CardTitle>
          <CardDescription className="text-lg">
            Draw your signature, get AI-powered analysis, and download it.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div 
            className="border-2 border-dashed border-input rounded-lg overflow-hidden cursor-crosshair bg-white"
            aria-label="Signature drawing area container"
            data-ai-hint="signature canvas"
            >
            <SignatureCanvas
              ref={canvasRef}
              width={600}
              height={300}
              onDrawEnd={handleCanvasDrawEnd}
              className="w-full h-auto aspect-[2/1] rounded-md"
              backgroundColor="#FFFFFF"
            />
          </div>
          
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button
              onClick={handleClearSignature}
              variant="outline"
              className="w-full sm:w-auto transition-transform active:scale-95"
              aria-label="Clear signature canvas"
            >
              <Eraser className="mr-2 h-5 w-5" /> Clear Signature
            </Button>
            <Button
              onClick={handleAnalyzeSignature}
              disabled={isAnalyzing || isCanvasPristine}
              className="w-full sm:w-auto transition-transform active:scale-95"
              aria-label="Analyze signature"
            >
              {isAnalyzing ? (
                <Loader2 className="mr-2 h-5 w-5 animate-spin" />
              ) : (
                <ScanLine className="mr-2 h-5 w-5" />
              )}
              Analyze Signature
            </Button>
          </div>

          {signatureDataUrl && (
            <div className="space-y-4 pt-4 border-t">
              <h3 className="text-xl font-headline text-center">Signature Preview</h3>
              <div className="flex justify-center p-2 border rounded-md bg-gray-50">
                <Image 
                  src={signatureDataUrl} 
                  alt="Drawn signature preview" 
                  width={300} 
                  height={150} 
                  className="rounded border"
                  data-ai-hint="signature drawing"
                  priority={true} // Mark as priority if it's LCP
                />
              </div>
              <Button
                onClick={handleDownloadSignature}
                variant="default"
                className="w-full transition-transform active:scale-95"
                aria-label="Download signature"
              >
                <Download className="mr-2 h-5 w-5" /> Download Signature
              </Button>
            </div>
          )}

          {analysisResult && (
            <div className="space-y-3 pt-4 border-t">
              <h3 className="text-xl font-headline text-center">Analysis Result</h3>
              <div className={`p-4 rounded-md flex items-start space-x-3 ${analysisResult.authenticity.isValid ? 'bg-green-100 border-green-300 text-green-700' : 'bg-red-100 border-red-300 text-red-700'}`}>
                {analysisResult.authenticity.isValid ? 
                  <CheckCircle2 className="h-6 w-6 text-green-500 mt-1" /> : 
                  <AlertTriangle className="h-6 w-6 text-red-500 mt-1" />
                }
                <div>
                  <p className="font-semibold">
                    Authenticity: {analysisResult.authenticity.isValid ? 'Likely Authentic' : 'Potential Issues'}
                  </p>
                  <p className="text-sm">{analysisResult.authenticity.problems || "No specific problems noted."}</p>
                </div>
              </div>
            </div>
          )}
        </CardContent>
        <CardFooter className="text-center block">
          <p className="text-xs text-muted-foreground">
            &copy; {new Date().getFullYear()} SignEase. AI analysis is for informational purposes.
          </p>
        </CardFooter>
      </Card>
    </div>
  );
}

