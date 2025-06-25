
"use client";

import type { ActaData } from '@/lib/schema';
import { ActaForm } from '@/components/acta-form';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Download, Loader2 } from 'lucide-react';
import Link from 'next/link';
import { useState, useCallback } from 'react';
import { useToast } from "@/hooks/use-toast";
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';

interface ActaPreviewClientProps {
  acta: ActaData & { id: string };
}

export default function ActaPreviewClient({ acta }: ActaPreviewClientProps) {
  const { toast } = useToast();
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);

  const waitForImagesToLoad = useCallback(async (element: HTMLElement): Promise<void> => {
    const images = Array.from(element.getElementsByTagName('img'));
    
    if (images.length === 0) {
        return Promise.resolve();
    }

    const imagePromises = images.map(img => {
        return new Promise<void>((resolve) => {
            if (!img.src || img.src.startsWith('data:')) { 
                resolve();
                return;
            }

            if (img.complete && img.naturalHeight !== 0) { 
                resolve();
                return;
            }

            let eventHandlersAttached = false;
            const timeoutDuration = 10000;

            const cleanup = () => {
                clearTimeout(timeoutId);
                img.removeEventListener('load', handleLoad);
                img.removeEventListener('error', handleError);
            };

            const handleLoad = () => { if (!eventHandlersAttached) return; cleanup(); resolve(); };
            const handleError = () => { if (!eventHandlersAttached) return; cleanup(); resolve(); };
            const timeoutId = setTimeout(() => { if (!eventHandlersAttached) return; cleanup(); resolve(); }, timeoutDuration);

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

    try {
        await Promise.all(imagePromises);
    } catch (error) {
        console.error("waitForImagesToLoad Error:", error);
    }
  }, []);
  
  const handleDownloadPdf = async () => {
    const formCardElement = document.getElementById('acta-form-card');
    const headerElement = document.getElementById('acta-form-header');
    const letterheadUrl = 'https://soportemutualser.firebaseapp.com/images/formato-acta-membrete.png';

    if (!formCardElement || !headerElement) {
      toast({
        title: "Error",
        description: "No se encontró el elemento del formulario para generar el PDF.",
        variant: "destructive",
      });
      return;
    }
  
    setIsDownloadingPdf(true);
    toast({
      title: "Generando PDF...",
      description: "Por favor, espera mientras se crea el documento.",
    });
    
    const textareas = Array.from(formCardElement.querySelectorAll('textarea'));
    const originalTextareaHeights: {el: HTMLTextAreaElement, height: string}[] = [];
    textareas.forEach(ta => {
        originalTextareaHeights.push({el: ta, height: ta.style.height});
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
      
      await waitForImagesToLoad(formCardElement); 
      
      const onCloneDocumentSetup = (documentClone: Document, targetElementId?: string) => {
        const elementToProcess = targetElementId ? documentClone.getElementById(targetElementId) : documentClone.body;
        if (!elementToProcess) return;

        elementToProcess.style.backgroundColor = 'transparent';
        elementToProcess.style.boxShadow = 'none';
        elementToProcess.style.border = 'none';
        
        const elementsWithBg = Array.from(elementToProcess.querySelectorAll('.bg-gray-50, .bg-gray-100, .bg-gray-200, .bg-gray-300, .bg-white, .bg-card, .bg-background'));
        elementsWithBg.forEach(el => { (el as HTMLElement).style.backgroundColor = 'transparent'; });
        
        const logoIdsToHide = ['logo-icontec', 'logo-iqnet', 'logo-mutualser'];
        logoIdsToHide.forEach(id => {
          const logoElement = elementToProcess.querySelector(`#${id}`) as HTMLElement | null;
          if (logoElement) logoElement.style.display = 'none';
        });

        const inputSelectors = 'input[type="text"], input[type="email"], input[type="number"], input[type="date"], input:not([type="checkbox"]):not([type="radio"])';
        const textInputFields = Array.from(elementToProcess.querySelectorAll(inputSelectors)) as HTMLInputElement[];
        textInputFields.forEach((input) => {
            const div = documentClone.createElement('div');
            div.textContent = input.value;
            const s = window.getComputedStyle(input);
            div.style.cssText = `width:${s.width};height:${s.height};padding:${s.padding};margin:${s.margin};border:${s.border};font-size:${s.fontSize};font-family:${s.fontFamily};line-height:${s.lineHeight};color:${s.color};display:flex;align-items:${s.alignItems === 'normal' ? 'center' : s.alignItems};box-sizing:border-box;background-color:transparent;`;
            input.parentNode?.replaceChild(div, input);
        });
        
        const clonedTextareas = Array.from(elementToProcess.querySelectorAll('textarea')) as HTMLTextAreaElement[];
        clonedTextareas.forEach((textarea) => {
            const div = documentClone.createElement('div');
            div.textContent = textarea.value;
            div.style.whiteSpace = 'pre-wrap';
            const s = window.getComputedStyle(textarea);
            div.style.cssText = `width:${s.width};min-height:${s.height};height:${textarea.scrollHeight > parseFloat(s.height) ? `${textarea.scrollHeight}px` : s.height};padding:${s.padding};margin:${s.margin};border:${s.border};font-size:${s.fontSize};font-family:${s.fontFamily};line-height:${s.lineHeight};color:${s.color};box-sizing:border-box;background-color:transparent;`;
            textarea.parentNode?.replaceChild(div, textarea);
        });

        const clonedCheckboxes = Array.from(elementToProcess.querySelectorAll('input[type="checkbox"]')) as HTMLInputElement[];
        clonedCheckboxes.forEach((c) => { c.style.setProperty('background-color', c.checked ? '#333' : 'white', 'important'); });
      };

      const headerCanvas = await html2canvas(headerElement, {
        scale: 2, useCORS: true, allowTaint: false, backgroundColor: null, logging: false,
        onclone: (doc) => onCloneDocumentSetup(doc, 'acta-form-header')
      });
      const headerImgData = headerCanvas.toDataURL('image/png', 1.0);
      
      const pdf = new jsPDF('p', 'mm', 'legal'); 
      const pdfPageWidth = pdf.internal.pageSize.getWidth();
      const pdfPageHeight = pdf.internal.pageSize.getHeight();

      const headerImgProps = pdf.getImageProperties(headerImgData);
      const headerPdfRenderHeight = (headerImgProps.height * pdfPageWidth) / headerImgProps.width;

      const fullCardCanvas = await html2canvas(formCardElement, { 
        scale: 2, useCORS: true, allowTaint: false, backgroundColor: null, logging: false,
        onclone: (doc) => onCloneDocumentSetup(doc, 'acta-form-card')
      });
      const fullCardImgProps = pdf.getImageProperties(fullCardCanvas); 
      
      const headerHeightInFullCardCanvas_px = headerImgProps.height; 
      const contentStartYInFullCardCanvas_px = headerHeightInFullCardCanvas_px;
      const contentHeightInFullCardCanvas_px = fullCardImgProps.height - contentStartYInFullCardCanvas_px;
      const totalContentHeightInPdfUnits = (contentHeightInFullCardCanvas_px * pdfPageWidth) / fullCardImgProps.width;
      
      const BOTTOM_MARGIN_MM = 20; 
      let renderedContentHeightInPdfUnits = 0; 
      let pageCount = 0;

      while (renderedContentHeightInPdfUnits < totalContentHeightInPdfUnits) {
        pageCount++;
        if (pageCount > 1) {
          pdf.addPage();
        }
        
        pdf.addImage(letterheadImgData, 'PNG', 0, 0, pdfPageWidth, pdfPageHeight, undefined, 'FAST');
        pdf.addImage(headerImgData, 'PNG', 0, 0, pdfPageWidth, headerPdfRenderHeight, undefined, 'FAST');
        
        const mainContentRenderStartYonPdfPage = headerPdfRenderHeight; 
        const availableHeightForContentOnPdfPage = pdfPageHeight - mainContentRenderStartYonPdfPage - BOTTOM_MARGIN_MM;

        if (availableHeightForContentOnPdfPage <= 0) break; 
        
        const sliceHeightForThisPage_pdfUnits = Math.min(availableHeightForContentOnPdfPage, totalContentHeightInPdfUnits - renderedContentHeightInPdfUnits);
        const sliceHeightForThisPage_px = (sliceHeightForThisPage_pdfUnits / totalContentHeightInPdfUnits) * contentHeightInFullCardCanvas_px;
        const alreadyRenderedContentPortion_px = (renderedContentHeightInPdfUnits / totalContentHeightInPdfUnits) * contentHeightInFullCardCanvas_px;
        const srcY_px = contentStartYInFullCardCanvas_px + alreadyRenderedContentPortion_px;
        
        if (sliceHeightForThisPage_px <= 0) break;

        const tempSliceCanvas = document.createElement('canvas');
        tempSliceCanvas.width = fullCardImgProps.width; 
        tempSliceCanvas.height = Math.max(1, sliceHeightForThisPage_px); 
        const sliceCtx = tempSliceCanvas.getContext('2d');

        if (sliceCtx) {
          sliceCtx.drawImage(fullCardCanvas, 0, srcY_px, fullCardImgProps.width, sliceHeightForThisPage_px, 0, 0, fullCardImgProps.width, sliceHeightForThisPage_px);
          const pageSliceImgData = tempSliceCanvas.toDataURL('image/png', 1.0);
          pdf.addImage(pageSliceImgData, 'PNG', 0, mainContentRenderStartYonPdfPage, pdfPageWidth, sliceHeightForThisPage_pdfUnits, undefined, 'FAST');
          renderedContentHeightInPdfUnits += sliceHeightForThisPage_pdfUnits;
        } else {
            break;
        }
      }
      
      const safeConsecutivo = acta.consecutivo ? acta.consecutivo.replace(/[^a-zA-Z0-9-_]/g, '_') : acta.id;
      pdf.save(`acta-${safeConsecutivo}.pdf`);
  
      toast({
        title: "PDF Generado",
        description: `El PDF para el acta ${acta.consecutivo || acta.id} se ha descargado.`,
      });
    } catch (error) {
      console.error('Error al generar PDF:', error);
      toast({
        title: "Error de Generación de PDF",
        description: error instanceof Error ? error.message : "No se pudo generar el PDF. Revise la consola.",
        variant: "destructive",
      });
    } finally {
        originalTextareaHeights.forEach(({el, height}) => { el.style.height = height; });
        setIsDownloadingPdf(false);
    }
  };

  const initialDataWithDateConversion = { ...acta, };

  return (
    <div className="acta-preview-container">
      <div className="container mx-auto py-6 px-4 print-hide">
        <div className="flex flex-col sm:flex-row gap-4 justify-between items-center mb-6">
          <Button variant="outline" asChild>
            <Link href="/actas">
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
          </div>
        </div>
      </div>
      <ActaForm initialData={initialDataWithDateConversion} readOnly={true} />
    </div>
  );
}
