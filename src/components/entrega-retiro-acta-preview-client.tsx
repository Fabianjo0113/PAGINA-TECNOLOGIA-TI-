"use client";

import type { EntregaRetiroActaData } from '@/lib/schema';
import { EntregaRetiroForm } from '@/components/entrega-retiro-form';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Download, Loader2, Mail } from 'lucide-react';
import Link from 'next/link';
import { useState, useCallback } from 'react';
import { useToast } from "@/hooks/use-toast";
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';


interface EntregaRetiroActaPreviewClientProps {
  acta: EntregaRetiroActaData & { id: string };
}

export default function EntregaRetiroActaPreviewClient({ acta }: EntregaRetiroActaPreviewClientProps) {
  const { toast } = useToast();
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);

  const waitForImagesToLoad = useCallback(async (element: HTMLElement): Promise<void> => {
    const images = Array.from(element.getElementsByTagName('img'));
    if (images.length === 0) return Promise.resolve();
    
    const imagePromises = images.map(img => {
        return new Promise<void>((resolve) => {
            if (!img.src || img.src.startsWith('data:')) return resolve();
            if (img.complete && img.naturalHeight !== 0) return resolve();
            
            let eventHandlersAttached = false;
            const timeoutDuration = 10000;
            const cleanup = () => { clearTimeout(timeoutId); img.removeEventListener('load', handleLoad); img.removeEventListener('error', handleError); };
            const handleLoad = () => { if (eventHandlersAttached) { cleanup(); resolve(); } };
            const handleError = () => { if (eventHandlersAttached) { cleanup(); resolve(); } };
            const timeoutId = setTimeout(() => { if (eventHandlersAttached) { cleanup(); resolve(); } }, timeoutDuration);
            
            img.addEventListener('load', handleLoad);
            img.addEventListener('error', handleError);
            eventHandlersAttached = true;
            
            if (img.complete) {
                cleanup();
                if (img.naturalHeight !== 0) resolve();
                else resolve();
            }
        });
    });
    try { await Promise.all(imagePromises); } catch (error) { console.error("waitForImagesToLoad error:", error); }
  }, []);

  const handleDownloadPdf = async () => {
    const formCardElement = document.getElementById('entrega-retiro-form-card');
    
    if (!formCardElement) {
      toast({ title: "Error", description: "No se encontró el elemento del formulario para generar el PDF.", variant: "destructive" });
      return;
    }

    setIsDownloadingPdf(true);
    toast({ title: "Generando PDF...", description: "Por favor, espera." });

    const textareas = Array.from(formCardElement.querySelectorAll('textarea'));
    const originalTextareaHeights: {el: HTMLTextAreaElement, height: string}[] = [];
    textareas.forEach(ta => {
        originalTextareaHeights.push({el: ta, height: ta.style.height});
        ta.style.height = 'auto';
        ta.style.height = `${ta.scrollHeight}px`;
    });

    try {
      await waitForImagesToLoad(formCardElement);

      const onCloneDocumentSetup = (documentClone: Document) => {
        const elementToProcess = documentClone.getElementById('entrega-retiro-form-card');
        if (!elementToProcess) return;

        // Apply computed background colors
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
        
        const signatureButtons = Array.from(documentClone.querySelectorAll('button')) as HTMLButtonElement[];
        signatureButtons.forEach(button => {
            if(button.textContent?.includes('Analizar') || button.textContent?.includes('Limpiar')){
                 button.style.display = 'none';
            }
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
        setIsDownloadingPdf(false);
    }
  };

  const handleSendEmail = async () => {
    toast({
      title: "Preparando Correo...",
      description: "Primero se descargará el PDF. Luego, podrás adjuntarlo al correo que se abrirá.",
    });

    await handleDownloadPdf();

    const subject = `Acta de Entrega/Retiro: ${acta.consecutivo || acta.id}`;
    const body = `Hola,\n\nEl acta de Entrega/Retiro con consecutivo ${acta.consecutivo || acta.id} se ha descargado y está lista para ser adjuntada a este correo.\n\nPor favor, busca el archivo en tu carpeta de descargas.\n\nSaludos.`;
    const mailtoLink = `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

    setTimeout(() => {
        window.location.href = mailtoLink;
    }, 500);
  };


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
            <Button onClick={handleDownloadPdf} disabled={isDownloadingPdf}>
              {isDownloadingPdf ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Descargando...
                </>
              ) : (
                <>
                  <Download className="mr-2 h-4 w-4" /> Descargar PDF
                </>
              )}
            </Button>
             <Button onClick={handleSendEmail} variant="outline" disabled={isDownloadingPdf}>
                <Mail className="mr-2 h-4 w-4" /> Enviar por Correo
            </Button>
          </div>
        </div>
      </div>
      <EntregaRetiroForm initialData={acta} readOnly={true} />
    </div>
  );
}
