
"use client";

import type { RemisionData } from '@/lib/schema';
import { RemisionForm } from '@/components/remision-form';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Download, Loader2, Mail, Copy, Check } from 'lucide-react';
import Link from 'next/link';
import { useState, useCallback } from 'react';
import { useToast } from "@/hooks/use-toast";
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { uploadPdfAndGetUrl } from '@/app/actions';

interface RemisionPreviewClientProps {
  remision: RemisionData & { id: string };
}

export default function RemisionPreviewClient({ remision }: RemisionPreviewClientProps) {
  const { toast } = useToast();
  const [isDownloading, setIsDownloading] = useState(false);
  const [isGeneratingLink, setIsGeneratingLink] = useState(false);
  const [isEmailDialogOpen, setIsEmailDialogOpen] = useState(false);
  const [recipientEmail, setRecipientEmail] = useState('');
  const [generatedLink, setGeneratedLink] = useState<string | null>(null);
  const [hasCopied, setHasCopied] = useState(false);
  
  const waitForImagesToLoad = useCallback(async (element: HTMLElement): Promise<void> => {
    const images = Array.from(element.getElementsByTagName('img'));
    const promises = images
      .filter(img => img.src && (!img.complete || img.naturalHeight === 0))
      .map(img => new Promise<void>(resolve => {
          const timeout = setTimeout(() => {
              console.warn(`Image loading timed out: ${img.src}`);
              resolve();
          }, 5000);

          img.onload = () => {
              clearTimeout(timeout);
              resolve();
          };
          img.onerror = () => {
              clearTimeout(timeout);
              console.error(`Could not load image: ${img.src}`);
              resolve();
          };
      }));

    if (promises.length > 0) {
        await Promise.all(promises);
    }
  }, []);

  const handleDownloadPdf = async () => {
    const formElement = document.getElementById('remision-form');
    if (!formElement) {
      toast({ title: "Error", description: "No se encontró el formulario para generar el PDF (ID: remision-form).", variant: "destructive" });
      return;
    }

    setIsDownloading(true);
    toast({ title: "Generando PDF...", description: "Por favor, espera." });

    const textareas = Array.from(formElement.querySelectorAll('textarea'));
    const originalTextareaHeights = textareas.map(ta => ({ el: ta, height: ta.style.height }));
    textareas.forEach(ta => {
        ta.style.height = 'auto';
        ta.style.height = `${ta.scrollHeight}px`;
    });

    try {
      await document.fonts.ready;
      await waitForImagesToLoad(formElement);

      const onCloneDocumentSetup = (documentClone: Document) => {
        const elementToProcess = documentClone.getElementById('remision-form');
        if (!elementToProcess) return;

        const originalElementsWithBg = formElement.querySelectorAll('[class*="bg-"]');
        const clonedElementsWithBg = elementToProcess.querySelectorAll('[class*="bg-"]');
        originalElementsWithBg.forEach((originalEl, index) => {
            if (clonedElementsWithBg[index]) {
                const bgColor = window.getComputedStyle(originalEl).backgroundColor;
                if (bgColor && bgColor !== 'rgba(0, 0, 0, 0)') {
                    (clonedElementsWithBg[index] as HTMLElement).style.backgroundColor = bgColor;
                }
            }
        });
        
        const inputSelectors = 'input[type="text"], input[type="email"], input[type="number"], input[type="date"], input:not([type="checkbox"]):not([type="radio"])';
        const textInputFields = Array.from(elementToProcess.querySelectorAll(inputSelectors)) as HTMLInputElement[];
        textInputFields.forEach((input) => {
            const div = documentClone.createElement('div');
            div.textContent = input.value;
            const s = window.getComputedStyle(input);
            div.style.cssText = `width:${s.width};height:${s.height};padding:${s.padding};margin:${s.margin};border: 1px solid #ccc; font-size:${s.fontSize};font-family:${s.fontFamily};line-height:${s.lineHeight};color:${s.color};display:flex;align-items:center;box-sizing:border-box;background-color:#f9f9f9;`;
            input.parentNode?.replaceChild(div, input);
        });
    
        const clonedTextareas = Array.from(elementToProcess.querySelectorAll('textarea'));
        clonedTextareas.forEach((textarea) => {
            const div = documentClone.createElement('div');
            div.textContent = textarea.value;
            div.style.whiteSpace = 'pre-wrap';
            const s = window.getComputedStyle(textarea);
            div.style.cssText = `width:${s.width};min-height:${s.height};height:auto;padding:${s.padding};margin:${s.margin};border:1px solid #ccc;font-size:${s.fontSize};font-family:${s.fontFamily};line-height:${s.lineHeight};color:${s.color};box-sizing:border-box;background-color:#f9f9f9;`;
            textarea.parentNode?.replaceChild(div, textarea);
        });
    
        const clonedCheckboxes = Array.from(elementToProcess.querySelectorAll('input[type="checkbox"]'));
        clonedCheckboxes.forEach((c) => { c.style.setProperty('background-color', (c as HTMLInputElement).checked ? '#333' : 'white', 'important'); });
    
        const allButtonsInCard = Array.from(elementToProcess.querySelectorAll('button'));
        allButtonsInCard.forEach(button => {
            (button as HTMLElement).style.display = 'none';
        });
      };

      const canvas = await html2canvas(formElement, {
        scale: 2,
        useCORS: true,
        backgroundColor: '#ffffff',
        logging: false,
        onclone: (doc) => onCloneDocumentSetup(doc),
      });

      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF({ orientation: 'p', unit: 'mm', format: 'a4' });
      const pageMargin = 5;
      const pdfWidth = pdf.internal.pageSize.getWidth() - (pageMargin * 2);
      const pdfHeight = pdf.internal.pageSize.getHeight() - (pageMargin * 2);
      
      const imgProps = pdf.getImageProperties(imgData);
      const imgRatio = imgProps.width / imgProps.height;
      
      let finalImgWidth = pdfWidth;
      let finalImgHeight = pdfWidth / imgRatio;
      
      if (finalImgHeight > pdfHeight) {
          finalImgHeight = pdfHeight;
          finalImgWidth = finalImgHeight * imgRatio;
      }

      const xOffset = pageMargin + (pdfWidth - finalImgWidth) / 2;
      const yOffset = pageMargin;

      pdf.addImage(imgData, 'PNG', xOffset, yOffset, finalImgWidth, finalImgHeight);
      
      const safeConsecutivo = remision.consecutivo ? remision.consecutivo.replace(/[^a-zA-Z0-9-_]/g, '_') : remision.id;
      pdf.save(`remision-${safeConsecutivo}.pdf`);
      toast({ title: "PDF Generado", description: `La remisión ${safeConsecutivo} se ha descargado.` });

    } catch (error) {
      console.error('Error al generar PDF para Remisión:', error);
      toast({ title: "Error de Generación de PDF", description: "No se pudo generar el PDF.", variant: "destructive" });
    } finally {
        originalTextareaHeights.forEach(({el, height}) => { el.style.height = height; });
        setIsDownloading(false);
    }
  };

  const handleEmailFlow = async () => {
    if (!recipientEmail || !recipientEmail.includes('@')) {
      toast({ title: "Correo no válido", description: "Por favor, ingrese una dirección de correo válida.", variant: "destructive" });
      return;
    }

    setIsGeneratingLink(true);
    setGeneratedLink(null);
    setHasCopied(false);
    setIsEmailDialogOpen(false);

    toast({ title: "Procesando...", description: "Generando y subiendo el PDF. Por favor espere.", });

    await new Promise(resolve => setTimeout(resolve, 500));

    const formElement = document.getElementById('remision-form');
    if (!formElement) {
        toast({ title: "Error", description: "No se encontró el formulario para generar el PDF.", variant: "destructive" });
        setIsGeneratingLink(false);
        return;
    }

    const textareas = Array.from(formElement.querySelectorAll('textarea'));
    const originalTextareaHeights = textareas.map(ta => ({ el: ta, height: ta.style.height }));
    textareas.forEach(ta => {
        ta.style.height = 'auto';
        ta.style.height = `${ta.scrollHeight}px`;
    });

    try {
        await document.fonts.ready;
        await waitForImagesToLoad(formElement);

        const onCloneDocumentSetup = (documentClone: Document) => {
          const elementToProcess = documentClone.getElementById('remision-form');
          if (!elementToProcess) return;

          const originalElementsWithBg = formElement.querySelectorAll('[class*="bg-"]');
          const clonedElementsWithBg = elementToProcess.querySelectorAll('[class*="bg-"]');
          originalElementsWithBg.forEach((originalEl, index) => {
              if (clonedElementsWithBg[index]) {
                  const bgColor = window.getComputedStyle(originalEl).backgroundColor;
                  if (bgColor && bgColor !== 'rgba(0, 0, 0, 0)') {
                      (clonedElementsWithBg[index] as HTMLElement).style.backgroundColor = bgColor;
                  }
              }
          });
          
          const inputSelectors = 'input[type="text"], input[type="email"], input[type="number"], input[type="date"], input:not([type="checkbox"]):not([type="radio"])';
          const textInputFields = Array.from(elementToProcess.querySelectorAll(inputSelectors)) as HTMLInputElement[];
          textInputFields.forEach((input) => {
              const div = documentClone.createElement('div');
              div.textContent = input.value;
              const s = window.getComputedStyle(input);
              div.style.cssText = `width:${s.width};height:${s.height};padding:${s.padding};margin:${s.margin};border: 1px solid #ccc; font-size:${s.fontSize};font-family:${s.fontFamily};line-height:${s.lineHeight};color:${s.color};display:flex;align-items:center;box-sizing:border-box;background-color:#f9f9f9;`;
              input.parentNode?.replaceChild(div, input);
          });
      
          const clonedTextareas = Array.from(elementToProcess.querySelectorAll('textarea'));
          clonedTextareas.forEach((textarea) => {
              const div = documentClone.createElement('div');
              div.textContent = textarea.value;
              div.style.whiteSpace = 'pre-wrap';
              const s = window.getComputedStyle(textarea);
              div.style.cssText = `width:${s.width};min-height:${s.height};height:auto;padding:${s.padding};margin:${s.margin};border:1px solid #ccc;font-size:${s.fontSize};font-family:${s.fontFamily};line-height:${s.lineHeight};color:${s.color};box-sizing:border-box;background-color:#f9f9f9;`;
              textarea.parentNode?.replaceChild(div, textarea);
          });
      
          const clonedCheckboxes = Array.from(elementToProcess.querySelectorAll('input[type="checkbox"]'));
          clonedCheckboxes.forEach((c) => { c.style.setProperty('background-color', (c as HTMLInputElement).checked ? '#333' : 'white', 'important'); });
      
          const allButtonsInCard = Array.from(elementToProcess.querySelectorAll('button'));
          allButtonsInCard.forEach(button => {
              (button as HTMLElement).style.display = 'none';
          });
        };

        const canvas = await html2canvas(formElement, {
            scale: 2,
            useCORS: true,
            backgroundColor: '#ffffff',
            logging: false,
            onclone: (doc) => onCloneDocumentSetup(doc),
        });

        const imgData = canvas.toDataURL('image/png');
        const pdf = new jsPDF({ orientation: 'p', unit: 'mm', format: 'a4' });
        
        const pageMargin = 5;
        const pdfWidth = pdf.internal.pageSize.getWidth() - (pageMargin * 2);
        const pdfHeight = pdf.internal.pageSize.getHeight() - (pageMargin * 2);
        
        const imgProps = pdf.getImageProperties(imgData);
        const imgRatio = imgProps.width / imgProps.height;
        
        let finalImgWidth = pdfWidth;
        let finalImgHeight = pdfWidth / imgRatio;
        
        if (finalImgHeight > pdfHeight) {
            finalImgHeight = pdfHeight;
            finalImgWidth = finalImgHeight * imgRatio;
        }

        const xOffset = pageMargin + (pdfWidth - finalImgWidth) / 2;
        const yOffset = pageMargin;

        pdf.addImage(imgData, 'PNG', xOffset, yOffset, finalImgWidth, finalImgHeight);
        
        const pdfDataUri = pdf.output('datauristring');
        
        const safeConsecutivo = remision.consecutivo ? remision.consecutivo.replace(/[^a-zA-Z0-9-_]/g, '_') : remision.id;
        const fileName = `remision-${safeConsecutivo}-${Date.now()}.pdf`;

        const result = await uploadPdfAndGetUrl(pdfDataUri, fileName);

        if (result.error || !result.url) {
            throw new Error(result.error || "No se pudo obtener el enlace del archivo.");
        }

        setGeneratedLink(result.url);
        toast({ title: "Enlace generado", description: "El enlace está listo para ser compartido." });
        setIsEmailDialogOpen(true);

    } catch (error) {
        console.error('Error en el flujo de correo:', error);
        toast({ title: "Error", description: error instanceof Error ? error.message : "Ocurrió un error inesperado.", variant: "destructive" });
    } finally {
        originalTextareaHeights.forEach(({el, height}) => { el.style.height = height; });
        setIsGeneratingLink(false);
    }
  };

  const openEmailDialog = () => {
    setRecipientEmail('');
    setGeneratedLink(null);
    setHasCopied(false);
    setIsEmailDialogOpen(true);
  };

  const copyToClipboard = () => {
    if (generatedLink) {
      navigator.clipboard.writeText(generatedLink);
      setHasCopied(true);
      setTimeout(() => setHasCopied(false), 2000);
    }
  };

  const subject = `Remisión: ${remision.consecutivo || remision.id}`;
  const body = `Hola,\n\nPuedes ver la remisión en el siguiente enlace:\n\n${generatedLink || ''}\n\nSaludos.`;
  const mailtoLink = `mailto:${encodeURIComponent(recipientEmail)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

  return (
    <div className="remision-preview-container">
        <div className="container mx-auto py-6 px-4 print-hide">
             <div className="flex flex-col sm:flex-row gap-4 justify-between items-center mb-6">
                <Button variant="outline" asChild>
                    <Link href="/remisiones/historial">
                        <ArrowLeft className="mr-2 h-4 w-4" /> Volver al Historial
                    </Link>
                </Button>
                <h1 className="text-xl md:text-2xl font-bold text-center sm:text-left flex-grow">
                  Detalle de Remisión: {remision.consecutivo}
                </h1>
                <div className="flex gap-2">
                    <Button onClick={handleDownloadPdf} disabled={isDownloading || isGeneratingLink}>
                    {isDownloading ? (
                        <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Descargando...
                        </>
                    ) : (
                        <>
                        <Download className="mr-2 h-4 w-4" /> Descargar PDF
                        </>
                    )}
                    </Button>
                    <Button variant="outline" onClick={openEmailDialog} disabled={isDownloading || isGeneratingLink}>
                        <Mail className="mr-2 h-4 w-4" /> Enviar por Correo
                    </Button>
                    <Dialog open={isEmailDialogOpen} onOpenChange={setIsEmailDialogOpen}>
                      <DialogContent className="sm:max-w-md">
                        {!generatedLink ? (
                          <>
                            <DialogHeader>
                              <DialogTitle>Enviar por Correo Electrónico</DialogTitle>
                              <DialogDescription>
                                Se generará un enlace seguro para compartir el PDF. Ingresa el correo del destinatario.
                              </DialogDescription>
                            </DialogHeader>
                            <div className="grid gap-4 py-4">
                              <div className="grid grid-cols-4 items-center gap-4">
                                <Label htmlFor="email" className="text-right">Correo</Label>
                                <Input id="email" type="email" value={recipientEmail} onChange={(e) => setRecipientEmail(e.target.value)} className="col-span-3" />
                              </div>
                            </div>
                            <DialogFooter>
                              <Button variant="outline" onClick={() => setIsEmailDialogOpen(false)}>Cancelar</Button>
                              <Button onClick={handleEmailFlow} disabled={isGeneratingLink}>
                                {isGeneratingLink ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Generando...</> : "Generar Enlace"}
                              </Button>
                            </DialogFooter>
                          </>
                        ) : (
                          <>
                            <DialogHeader>
                              <DialogTitle>Enlace Generado Exitosamente</DialogTitle>
                              <DialogDescription>
                                Copia el enlace para compartirlo o abre tu cliente de correo para enviarlo directamente.
                              </DialogDescription>
                            </DialogHeader>
                            <div className="flex items-center space-x-2 pt-4">
                              <Input value={generatedLink} readOnly />
                              <Button type="button" size="sm" className="px-3" onClick={copyToClipboard}>
                                {hasCopied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                                <span className="sr-only">Copiar</span>
                              </Button>
                            </div>
                            <DialogFooter className="sm:justify-between pt-4">
                               <Button variant="outline" onClick={() => setIsEmailDialogOpen(false)}>Cerrar</Button>
                               <Button asChild>
                                  <a href={mailtoLink} target="_blank" rel="noopener noreferrer">Abrir en Correo</a>
                               </Button>
                            </DialogFooter>
                          </>
                        )}
                      </DialogContent>
                    </Dialog>
                </div>
            </div>
        </div>
      <RemisionForm initialData={remision} readOnly={true} />
    </div>
  );
}
