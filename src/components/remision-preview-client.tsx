
"use client";

import type { RemisionData } from '@/lib/schema';
import { RemisionForm } from '@/components/remision-form';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Download, Loader2 } from 'lucide-react';
import Link from 'next/link';
import { useState, useCallback } from 'react';
import { useToast } from "@/hooks/use-toast";
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';

interface RemisionPreviewClientProps {
  remision: RemisionData & { id: string };
}

export default function RemisionPreviewClient({ remision }: RemisionPreviewClientProps) {
  const { toast } = useToast();
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);
  const letterheadUrl = 'https://soportemutualser.firebaseapp.com/images/formato-acta-membrete.png';

  const onCloneDocumentSetup = useCallback((documentClone: Document) => {
    const elementToProcess = documentClone.getElementById('remision-form');
    if (!elementToProcess) return;
    
    elementToProcess.style.backgroundColor = 'transparent';
    const elementsWithBg = Array.from(elementToProcess.querySelectorAll('.bg-gray-50, .bg-gray-50\\/50, .bg-white, .bg-card, .bg-background'));
    elementsWithBg.forEach(el => { (el as HTMLElement).style.backgroundColor = 'transparent'; });

    const inputSelectors = 'input[type="text"], input[type="email"], input[type="number"], input[type="date"], input:not([type="checkbox"]):not([type="radio"])';
    const textInputFields = Array.from(elementToProcess.querySelectorAll(inputSelectors)) as HTMLInputElement[];
    textInputFields.forEach((input) => {
        const div = documentClone.createElement('div');
        div.textContent = input.value;
        const s = window.getComputedStyle(input);
        div.style.cssText = `width:${s.width};height:${s.height};padding:${s.padding};margin:${s.margin};border:${s.border};font-size:${s.fontSize};font-family:${s.fontFamily};line-height:${s.lineHeight};color:${s.color};display:flex;align-items:${s.alignItems === 'normal' ? 'center' : s.alignItems};box-sizing:border-box;background-color:transparent;`;
        input.parentNode?.replaceChild(div, input);
    });

    const clonedTextareas = Array.from(elementToProcess.querySelectorAll('textarea'));
    clonedTextareas.forEach((textarea) => {
        const div = documentClone.createElement('div');
        div.textContent = textarea.value;
        div.style.whiteSpace = 'pre-wrap';
        const s = window.getComputedStyle(textarea);
        div.style.cssText = `width:${s.width};min-height:${s.height};height:${textarea.scrollHeight > parseFloat(s.height) ? `${textarea.scrollHeight}px` : s.height};padding:${s.padding};margin:${s.margin};border:${s.border};font-size:${s.fontSize};font-family:${s.fontFamily};line-height:${s.lineHeight};color:${s.color};box-sizing:border-box;background-color:transparent;`;
        textarea.parentNode?.replaceChild(div, textarea);
    });

    const clonedCheckboxes = Array.from(elementToProcess.querySelectorAll('input[type="checkbox"]'));
    clonedCheckboxes.forEach((c) => { c.style.setProperty('background-color', (c as HTMLInputElement).checked ? '#333' : 'white', 'important'); });

    Array.from(documentClone.querySelectorAll('button')).forEach(button => {
      if(button.textContent?.includes('Limpiar')) button.style.display = 'none';
    });
  }, []);

  const handleDownloadPdf = async () => {
    const formElement = document.getElementById('remision-form');
    if (!formElement) {
      toast({ title: "Error", description: "No se encontró el formulario para generar el PDF (ID: remision-form).", variant: "destructive" });
      return;
    }

    setIsDownloadingPdf(true);
    toast({ title: "Generando PDF...", description: "Por favor, espera." });

    const textareas = Array.from(formElement.querySelectorAll('textarea'));
    const originalTextareaHeights = textareas.map(ta => ({ el: ta, height: ta.style.height }));
    textareas.forEach(ta => {
        ta.style.height = 'auto';
        ta.style.height = `${ta.scrollHeight}px`;
    });

    try {
      const letterheadImgData = await new Promise<string>((resolve, reject) => {
          const img = new Image();
          img.crossOrigin = 'anonymous';
          img.onload = () => {
              const canvas = document.createElement('canvas');
              canvas.width = img.width;
              canvas.height = img.height;
              const ctx = canvas.getContext('2d');
              if (!ctx) return reject('Failed to get canvas context');
              ctx.drawImage(img, 0, 0);
              resolve(canvas.toDataURL('image/png'));
          };
          img.onerror = () => reject(new Error('No se pudo cargar el membrete para el PDF.'));
          img.src = letterheadUrl;
      });

      const canvas = await html2canvas(formElement, {
        scale: 2,
        useCORS: true,
        backgroundColor: null,
        logging: false,
        onclone: (doc) => onCloneDocumentSetup(doc),
      });

      const contentImgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('p', 'mm', 'a4');
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = pdf.internal.pageSize.getHeight();
      const contentImgProps = pdf.getImageProperties(contentImgData);
      const contentImgHeight = (contentImgProps.height * pdfWidth) / contentImgProps.width;
      let heightLeft = contentImgHeight;
      let position = 0;
      
      const margin = 15;
      const contentPdfWidth = pdfWidth - margin * 2;
      const contentPdfHeight = (contentImgProps.height * contentPdfWidth) / contentImgProps.width;

      let renderedHeight = 0;
      let page = 1;
      while (renderedHeight < contentPdfHeight) {
          if (page > 1) pdf.addPage();
          
          pdf.addImage(letterheadImgData, 'PNG', 0, 0, pdfWidth, pdfHeight, undefined, 'FAST');

          const pageHeight = pdf.internal.pageSize.getHeight() - margin * 2;
          const sliceHeight = Math.min(pageHeight, contentPdfHeight - renderedHeight);

          const tempCanvas = document.createElement('canvas');
          const alreadyRenderedPx = (renderedHeight / contentPdfHeight) * contentImgProps.height;
          const sliceHeightPx = (sliceHeight / contentPdfHeight) * contentImgProps.height;
          
          tempCanvas.width = contentImgProps.width;
          tempCanvas.height = sliceHeightPx;
          const ctx = tempCanvas.getContext('2d');

          if(ctx) {
            ctx.drawImage(canvas, 0, alreadyRenderedPx, contentImgProps.width, sliceHeightPx, 0, 0, contentImgProps.width, sliceHeightPx);
            const sliceDataUrl = tempCanvas.toDataURL('image/png');
            pdf.addImage(sliceDataUrl, 'PNG', margin, margin, contentPdfWidth, sliceHeight);
          }
          
          renderedHeight += sliceHeight;
          page++;
      }
      
      const safeConsecutivo = remision.consecutivo ? remision.consecutivo.replace(/[^a-zA-Z0-9-_]/g, '_') : remision.id;
      pdf.save(`remision-${safeConsecutivo}.pdf`);
      toast({ title: "PDF Generado", description: `La remisión ${safeConsecutivo} se ha descargado.` });

    } catch (error) {
      console.error('Error al generar PDF para Remisión:', error);
      toast({ title: "Error de Generación de PDF", description: "No se pudo generar el PDF.", variant: "destructive" });
    } finally {
        originalTextareaHeights.forEach(({el, height}) => { el.style.height = height; });
        setIsDownloadingPdf(false);
    }
  };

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
                </div>
            </div>
        </div>
      <RemisionForm initialData={remision} readOnly={true} />
    </div>
  );
}
