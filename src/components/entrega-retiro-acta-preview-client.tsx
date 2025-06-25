
"use client";

import type { EntregaRetiroActaData } from '@/lib/schema';
import { EntregaRetiroForm } from '@/components/entrega-retiro-form';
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

interface EntregaRetiroActaPreviewClientProps {
  acta: EntregaRetiroActaData & { id: string };
}

export default function EntregaRetiroActaPreviewClient({ acta }: EntregaRetiroActaPreviewClientProps) {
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
    const formCardElement = document.getElementById('entrega-retiro-form-card');
    
    if (!formCardElement) {
      toast({ title: "Error", description: "No se encontró el elemento del formulario para generar el PDF.", variant: "destructive" });
      return;
    }

    setIsDownloading(true);
    toast({ title: "Generando PDF...", description: "Por favor, espera." });

    const textareas = Array.from(formCardElement.querySelectorAll('textarea'));
    const originalTextareaHeights: {el: HTMLTextAreaElement, height: string}[] = [];
    textareas.forEach(ta => {
        originalTextareaHeights.push({el: ta, height: ta.style.height});
        ta.style.height = 'auto';
        ta.style.height = `${ta.scrollHeight}px`;
    });

    try {
      await document.fonts.ready;
      await waitForImagesToLoad(formCardElement);

      const onCloneDocumentSetup = (documentClone: Document) => {
        const elementToProcess = documentClone.getElementById('entrega-retiro-form-card');
        if (!elementToProcess) return;

        const originalElementsWithBg = formCardElement.querySelectorAll('[class*="bg-"]');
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
        const textInputFields = Array.from(documentClone.querySelectorAll(inputSelectors)) as HTMLInputElement[];
        textInputFields.forEach((input) => {
            const div = documentClone.createElement('div');
            div.textContent = input.value;
            const s = window.getComputedStyle(input);
            div.style.cssText = `width:${s.width};height:${s.height};padding:${s.padding};margin:${s.margin};border:${s.border};font-size:${s.fontSize};font-family:${s.fontFamily};line-height:${s.lineHeight};color:${s.color};display:flex;align-items:${s.alignItems === 'normal' ? 'center' : s.alignItems};box-sizing:border-box;background-color:transparent;`;
            input.parentNode?.replaceChild(div, input);
        });

        const clonedTextareas = Array.from(documentClone.querySelectorAll('textarea')) as HTMLTextAreaElement[];
        clonedTextareas.forEach((textarea) => {
            const div = documentClone.createElement('div');
            div.textContent = textarea.value;
            div.style.whiteSpace = 'pre-wrap';
            const s = window.getComputedStyle(textarea);
            div.style.cssText = `width:${s.width};min-height:${s.height};height:${textarea.scrollHeight > parseFloat(s.height) ? `${textarea.scrollHeight}px` : s.height};padding:${s.padding};margin:${s.margin};border:${s.border};font-size:${s.fontSize};font-family:${s.fontFamily};line-height:${s.lineHeight};color:${s.color};box-sizing:border-box;background-color:transparent;`;
            textarea.parentNode?.replaceChild(div, textarea);
        });

        const clonedCheckboxes = Array.from(documentClone.querySelectorAll('input[type="checkbox"]')) as HTMLInputElement[];
        clonedCheckboxes.forEach((c) => { c.style.setProperty('background-color', c.checked ? '#333' : 'white', 'important'); });
        
        const allButtonsInCard = Array.from(elementToProcess.querySelectorAll('button'));
        allButtonsInCard.forEach(button => {
            (button as HTMLElement).style.display = 'none';
        });
      };

      const canvas = await html2canvas(formCardElement, {
        scale: 2, useCORS: true, backgroundColor: '#ffffff', logging: false,
        onclone: onCloneDocumentSetup
      });

      const imgData = canvas.toDataURL('image/png', 1.0);
      const pdf = new jsPDF({ orientation: 'p', unit: 'mm', format: 'a4' });
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = pdf.internal.pageSize.getHeight();

      const imgProps = pdf.getImageProperties(imgData);
      const imgRatio = imgProps.height / imgProps.width;
      const totalPdfHeight = pdfWidth * imgRatio;

      let position = 0;
      let heightLeft = totalPdfHeight;
      const pageMargin = 10;
      const effectivePageHeight = pdfHeight - (2 * pageMargin);

      pdf.addImage(imgData, 'PNG', pageMargin, position + pageMargin, pdfWidth - (2*pageMargin), totalPdfHeight);
      heightLeft -= effectivePageHeight;

      while (heightLeft > 0) {
        position -= effectivePageHeight;
        pdf.addPage();
        pdf.addImage(imgData, 'PNG', pageMargin, position + pageMargin, pdfWidth - (2 * pageMargin), totalPdfHeight);
        heightLeft -= effectivePageHeight;
      }
      
      const safeConsecutivo = acta.consecutivo ? acta.consecutivo.replace(/[^a-zA-Z0-9-_]/g, '_') : acta.id;
      pdf.save(`acta-entrega-retiro-${safeConsecutivo}.pdf`);

      toast({
        title: "PDF Generado",
        description: `El PDF para el acta ${acta.consecutivo || acta.id} se ha descargado.`,
      });
    } catch (error) {
      console.error('Error al generar PDF para Acta Entrega/Retiro:', error);
      toast({
        title: "Error de Generación de PDF",
        description: error instanceof Error ? error.message : "No se pudo generar el PDF.",
        variant: "destructive",
      });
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

    try {
        const formCardElement = document.getElementById('entrega-retiro-form-card');
        if (!formCardElement) throw new Error("No se encontró el elemento del formulario.");

        const textareas = Array.from(formCardElement.querySelectorAll('textarea'));
        const originalTextareaHeights = textareas.map(ta => {
          const originalHeight = ta.style.height;
          ta.style.height = 'auto';
          ta.style.height = `${ta.scrollHeight}px`;
          return { el: ta, height: originalHeight };
        });

        await document.fonts.ready;
        await waitForImagesToLoad(formCardElement);
        const onCloneDocumentSetup = (documentClone: Document) => {
            const elementToProcess = documentClone.getElementById('entrega-retiro-form-card');
            if (!elementToProcess) return;

            const originalElementsWithBg = formCardElement.querySelectorAll('[class*="bg-"]');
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
            const textInputFields = Array.from(documentClone.querySelectorAll(inputSelectors)) as HTMLInputElement[];
            textInputFields.forEach((input) => {
                const div = documentClone.createElement('div');
                div.textContent = input.value;
                const s = window.getComputedStyle(input);
                div.style.cssText = `width:${s.width};height:${s.height};padding:${s.padding};margin:${s.margin};border:${s.border};font-size:${s.fontSize};font-family:${s.fontFamily};line-height:${s.lineHeight};color:${s.color};display:flex;align-items:${s.alignItems === 'normal' ? 'center' : s.alignItems};box-sizing:border-box;background-color:transparent;`;
                input.parentNode?.replaceChild(div, input);
            });

            const clonedTextareas = Array.from(documentClone.querySelectorAll('textarea')) as HTMLTextAreaElement[];
            clonedTextareas.forEach((textarea) => {
                const div = documentClone.createElement('div');
                div.textContent = textarea.value;
                div.style.whiteSpace = 'pre-wrap';
                const s = window.getComputedStyle(textarea);
                div.style.cssText = `width:${s.width};min-height:${s.height};height:${textarea.scrollHeight > parseFloat(s.height) ? `${textarea.scrollHeight}px` : s.height};padding:${s.padding};margin:${s.margin};border:${s.border};font-size:${s.fontSize};font-family:${s.fontFamily};line-height:${s.lineHeight};color:${s.color};box-sizing:border-box;background-color:transparent;`;
                textarea.parentNode?.replaceChild(div, textarea);
            });

            const clonedCheckboxes = Array.from(documentClone.querySelectorAll('input[type="checkbox"]')) as HTMLInputElement[];
            clonedCheckboxes.forEach((c) => { c.style.setProperty('background-color', c.checked ? '#333' : 'white', 'important'); });
            
            const allButtonsInCard = Array.from(elementToProcess.querySelectorAll('button'));
            allButtonsInCard.forEach(button => {
                (button as HTMLElement).style.display = 'none';
            });
        };
        const canvas = await html2canvas(formCardElement, {
            scale: 2, useCORS: true, backgroundColor: '#ffffff', logging: false,
            onclone: onCloneDocumentSetup
        });

        originalTextareaHeights.forEach(({ el, height }) => {
            el.style.height = height;
        });

        const imgData = canvas.toDataURL('image/png', 1.0);
        const pdf = new jsPDF({ orientation: 'p', unit: 'mm', format: 'a4' });
        
        const pdfWidth = pdf.internal.pageSize.getWidth();
        const pdfHeight = pdf.internal.pageSize.getHeight();
        const imgProps = pdf.getImageProperties(imgData);
        const imgRatio = imgProps.height / imgProps.width;
        const totalPdfHeight = pdfWidth * imgRatio;
        let position = 0;
        let heightLeft = totalPdfHeight;
        const pageMargin = 10;
        const effectivePageHeight = pdfHeight - (2 * pageMargin);

        pdf.addImage(imgData, 'PNG', pageMargin, position + pageMargin, pdfWidth - (2*pageMargin), totalPdfHeight);
        heightLeft -= effectivePageHeight;

        while (heightLeft > 0) {
            position -= effectivePageHeight;
            pdf.addPage();
            pdf.addImage(imgData, 'PNG', pageMargin, position + pageMargin, pdfWidth - (2 * pageMargin), totalPdfHeight);
            heightLeft -= effectivePageHeight;
        }

        const pdfDataUri = pdf.output('datauristring');

        const safeConsecutivo = acta.consecutivo ? acta.consecutivo.replace(/[^a-zA-Z0-9-_]/g, '_') : acta.id;
        const fileName = `acta-er-${safeConsecutivo}-${Date.now()}.pdf`;

        const result = await uploadPdfAndGetUrl(pdfDataUri, fileName);

        if (result.error || !result.url) {
            throw new Error(result.error || "No se pudo obtener el enlace del archivo.");
        }

        setGeneratedLink(result.url);
        toast({ title: "Enlace generado", description: "El enlace está listo para ser compartido." });
        setIsEmailDialogOpen(true);

    } catch (error) {
        console.error('Error en el flujo de correo:', error);
        toast({
            title: "Error",
            description: error instanceof Error ? error.message : "Ocurrió un error inesperado.",
            variant: "destructive",
        });
    } finally {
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

  const subject = `Acta de Entrega/Retiro: ${acta.consecutivo || acta.id}`;
  const body = `Hola,\n\nPuedes ver el acta de Entrega/Retiro en el siguiente enlace:\n\n${generatedLink || ''}\n\nSaludos.`;
  const mailtoLink = `mailto:${encodeURIComponent(recipientEmail)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

  return (
    <div className="entrega-retiro-acta-preview-container">
      <div className="container mx-auto py-6 px-4 print-hide">
        <div className="flex flex-col sm:flex-row gap-4 justify-between items-center mb-6">
          <Button variant="outline" asChild>
            <Link href="/actas-entrega-retiro">
              <ArrowLeft className="mr-2 h-4 w-4" /> Volver al Listado
            </Link>
          </Button>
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
      <EntregaRetiroForm initialData={acta} readOnly={true} />
    </div>
  );
}
