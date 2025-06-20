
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
    // console.log("waitForImagesToLoad: Starting image loading check...");
    const images = Array.from(element.getElementsByTagName('img'));
    
    if (images.length === 0) {
        // console.log("waitForImagesToLoad: No images found to load.");
        return Promise.resolve();
    }

    const imagePromises = images.map(img => {
        return new Promise<void>((resolve) => {
            if (!img.src || img.src.startsWith('data:')) { 
                // console.log(`waitForImagesToLoad: Skipping non-network or data URI image: ${img.src ? img.src.substring(0,60) : 'empty_src'}`);
                resolve();
                return;
            }

            if (img.complete) { 
                if (img.naturalHeight !== 0 && img.naturalWidth !== 0) {
                    // console.log(`waitForImagesToLoad: Image already complete and loaded: ${img.src}`);
                    resolve();
                } else {
                    // console.warn(`waitForImagesToLoad: Image already complete but potentially failed (zero/error size): ${img.src}`);
                    resolve(); 
                }
                return;
            }

            let eventHandlersAttached = false;
            const timeoutDuration = 10000; // 10 seconds timeout per image

            const cleanup = () => {
                clearTimeout(timeoutId);
                img.removeEventListener('load', handleLoad);
                img.removeEventListener('error', handleError);
            };

            const handleLoad = () => {
                if (!eventHandlersAttached) return;
                // console.log(`waitForImagesToLoad: Image loaded successfully (browser event): ${img.src}`);
                cleanup();
                resolve();
            };

            const handleError = () => {
                if (!eventHandlersAttached) return;
                // console.warn(`waitForImagesToLoad: Image failed to load (browser error event): ${img.src}`);
                cleanup();
                resolve(); 
            };
            
            const timeoutId = setTimeout(() => {
                if (!eventHandlersAttached) return;
                // console.warn(`waitForImagesToLoad: Image timed out (browser timeout): ${img.src}`);
                cleanup();
                resolve(); 
            }, timeoutDuration);

            img.addEventListener('load', handleLoad);
            img.addEventListener('error', handleError);
            eventHandlersAttached = true;

            if (img.complete) {
                cleanup(); 
                if (img.naturalHeight !== 0 && img.naturalWidth !== 0) {
                    // console.log(`waitForImagesToLoad: Image completed sync after listener attach (loaded): ${img.src}`);
                    resolve();
                } else {
                    // console.warn(`waitForImagesToLoad: Image completed sync after listener attach (failed): ${img.src}`);
                    resolve();
                }
            }
        });
    });

    try {
        // console.log(`waitForImagesToLoad: Awaiting ${imagePromises.length} image promises...`);
        await Promise.all(imagePromises);
        // console.log("waitForImagesToLoad: All image promises settled (loaded, errored, or timed out by browser).");
    } catch (error) {
        console.error("waitForImagesToLoad: Error in Promise.all (this is unexpected as promises should always resolve):", error);
    }
  }, []);
  
  const handleDownloadPdf = async () => {
    // console.log("handleDownloadPdf: Process started.");
    const formCardElement = document.getElementById('acta-form-card');
    const headerElement = document.getElementById('acta-form-header');


    if (!formCardElement) {
      toast({
        title: "Error",
        description: "No se encontró el formulario para generar el PDF.",
        variant: "destructive",
      });
      // console.error("handleDownloadPdf: formCardElement not found.");
      return;
    }
    if (!headerElement) {
      toast({
        title: "Error",
        description: "No se encontró el encabezado del formulario para generar el PDF.",
        variant: "destructive",
      });
      // console.error("handleDownloadPdf: headerElement not found.");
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
      // console.log("handleDownloadPdf: Waiting for images to load (browser attempt)...");
      await waitForImagesToLoad(formCardElement); // Waits for all images in the entire form
      // console.log("handleDownloadPdf: Browser image loading attempts finished. Starting html2canvas...");
      
      const onCloneDocumentSetup = (documentClone: Document, targetElementId?: string) => {
        const elementToProcess = targetElementId ? documentClone.getElementById(targetElementId) : documentClone.body;
        if (!elementToProcess) return;

        const clonedImages = Array.from(elementToProcess.getElementsByTagName('img'));
        clonedImages.forEach((img) => {
            const originalSrc = img.getAttribute('src');
            if (originalSrc && (originalSrc.startsWith('http://') || originalSrc.startsWith('https://'))) {
                img.crossOrigin = 'anonymous';
            }
            img.style.setProperty('display', 'block', 'important');
            img.style.setProperty('visibility', 'visible', 'important');
        });

        // Replace inputs with divs
        const inputSelectors = 'input[type="text"], input[type="email"], input[type="number"], input[type="date"], input:not([type="checkbox"]):not([type="radio"])';
        const textInputFields = Array.from(elementToProcess.querySelectorAll(inputSelectors)) as HTMLInputElement[];
        textInputFields.forEach((input) => {
            const div = documentClone.createElement('div');
            div.textContent = input.value;
            const computedStyle = window.getComputedStyle(input);
            div.style.cssText = input.style.cssText; // Copy inline styles
             // Override with computed styles for layout critical properties
            div.style.width = computedStyle.width;
            div.style.height = computedStyle.height;
            div.style.padding = computedStyle.padding;
            div.style.border = computedStyle.border;
            div.style.fontSize = computedStyle.fontSize;
            div.style.fontFamily = computedStyle.fontFamily;
            div.style.lineHeight = computedStyle.lineHeight;
            div.style.color = computedStyle.color;
            div.style.backgroundColor = computedStyle.backgroundColor === 'rgba(0, 0, 0, 0)' || computedStyle.backgroundColor === 'transparent' ? 'white' : computedStyle.backgroundColor;
            div.style.display = 'flex';
            div.style.alignItems = computedStyle.alignItems === 'normal' ? 'center' : computedStyle.alignItems; // Default to center if normal
            div.style.boxSizing = 'border-box';
            input.parentNode?.replaceChild(div, input);
        });
        
        // Replace textareas with divs
        const clonedTextareas = Array.from(elementToProcess.querySelectorAll('textarea')) as HTMLTextAreaElement[];
        clonedTextareas.forEach((textarea) => {
            const div = documentClone.createElement('div');
            div.textContent = textarea.value;
            div.style.whiteSpace = 'pre-wrap';
            const computedStyle = window.getComputedStyle(textarea);
            div.style.cssText = textarea.style.cssText; // Copy inline styles
            div.style.width = computedStyle.width;
            div.style.minHeight = computedStyle.height; 
            div.style.height = textarea.scrollHeight > parseFloat(computedStyle.height) ? `${textarea.scrollHeight}px` : computedStyle.height;
            div.style.padding = computedStyle.padding;
            div.style.border = computedStyle.border;
            div.style.fontSize = computedStyle.fontSize;
            div.style.fontFamily = computedStyle.fontFamily;
            div.style.lineHeight = computedStyle.lineHeight;
            div.style.color = computedStyle.color;
            div.style.backgroundColor = computedStyle.backgroundColor === 'rgba(0, 0, 0, 0)' || computedStyle.backgroundColor === 'transparent' ? 'white' : computedStyle.backgroundColor;
            div.style.boxSizing = 'border-box';
            textarea.parentNode?.replaceChild(div, textarea);
        });

        // Handle checkboxes
        const clonedCheckboxes = Array.from(elementToProcess.querySelectorAll('input[type="checkbox"]')) as HTMLInputElement[];
        clonedCheckboxes.forEach((checkbox) => {
            checkbox.style.setProperty('appearance', 'none', 'important');
            checkbox.style.setProperty('-webkit-appearance', 'none', 'important');
            checkbox.style.setProperty('width', '10px', 'important');
            checkbox.style.setProperty('height', '10px', 'important');
            checkbox.style.setProperty('border', '1px solid #333', 'important');
            checkbox.style.setProperty('background-color', checkbox.checked ? '#333' : 'white', 'important');
            checkbox.style.setProperty('margin', '2px', 'important');
            checkbox.style.setProperty('vertical-align', 'middle', 'important');
        });
      };

      // 1. Render Header separately
      const headerCanvas = await html2canvas(headerElement, {
        scale: 2, useCORS: true, allowTaint: false, backgroundColor: '#ffffff', logging: false,
        onclone: (doc) => onCloneDocumentSetup(doc, 'acta-form-header')
      });
      const headerImgData = headerCanvas.toDataURL('image/png', 1.0);
      
      const pdf = new jsPDF('p', 'mm', 'legal');
      const pdfPageWidth = pdf.internal.pageSize.getWidth();
      const pdfPageHeight = pdf.internal.pageSize.getHeight();

      const headerImgProps = pdf.getImageProperties(headerImgData);
      const headerPdfRenderHeight = (headerImgProps.height * pdfPageWidth) / headerImgProps.width;

      // 2. Render Main Content (full form card) separately
      const mainCanvas = await html2canvas(formCardElement, {
        scale: 2, useCORS: true, allowTaint: false, backgroundColor: '#ffffff', logging: false,
        onclone: (doc) => onCloneDocumentSetup(doc, 'acta-form-card')
      });
      const mainImgData = mainCanvas.toDataURL('image/png', 1.0);
      const mainImgProps = pdf.getImageProperties(mainImgData);
      const mainCanvasScaledWidth = pdfPageWidth;
      const mainCanvasScaledHeight = (mainImgProps.height * mainCanvasScaledWidth) / mainImgProps.width;
      
      const BOTTOM_MARGIN_MM = 20;
      let currentYonMainCanvasInPdfUnits = 0; 
      let pageCount = 0;

      while (currentYonMainCanvasInPdfUnits < mainCanvasScaledHeight) {
        pageCount++;
        if (pageCount > 1) {
          pdf.addPage();
        }

        pdf.addImage(headerImgData, 'PNG', 0, 0, pdfPageWidth, headerPdfRenderHeight, undefined, 'FAST');

        const mainContentStartYonPdfPage = headerPdfRenderHeight;
        const availableHeightForMainContentOnPdfPage = pdfPageHeight - mainContentStartYonPdfPage - BOTTOM_MARGIN_MM;

        if (availableHeightForMainContentOnPdfPage <= 0) {
          console.warn("Not enough space for content after header and margins.");
          break;
        }

        // Convert currentY and availableHeight from PDF units to source mainCanvas pixel units
        const srcY_px = (currentYonMainCanvasInPdfUnits / mainCanvasScaledHeight) * mainImgProps.height;
        const srcHeight_px_for_this_page = (availableHeightForMainContentOnPdfPage / mainCanvasScaledHeight) * mainImgProps.height;
        
        const remainingSrcHeight_px = mainImgProps.height - srcY_px;
        const actualSrcSliceHeight_px = Math.min(srcHeight_px_for_this_page, remainingSrcHeight_px);

        if (actualSrcSliceHeight_px <= 0) break;

        const tempSliceCanvas = document.createElement('canvas');
        tempSliceCanvas.width = mainImgProps.width;
        tempSliceCanvas.height = actualSrcSliceHeight_px;
        const sliceCtx = tempSliceCanvas.getContext('2d');

        if (sliceCtx) {
          sliceCtx.drawImage(
            mainCanvas,
            0, srcY_px, mainImgProps.width, actualSrcSliceHeight_px,
            0, 0, mainImgProps.width, actualSrcSliceHeight_px
          );
          const pageSliceImgData = tempSliceCanvas.toDataURL('image/png', 1.0);
          
          const actualSliceDisplayHeightOnPdf = (actualSrcSliceHeight_px / mainImgProps.height) * mainCanvasScaledHeight;

          pdf.addImage(pageSliceImgData, 'PNG', 0, mainContentStartYonPdfPage, mainCanvasScaledWidth, actualSliceDisplayHeightOnPdf, undefined, 'FAST');
          currentYonMainCanvasInPdfUnits += actualSliceDisplayHeightOnPdf;
        } else {
            console.error("Failed to get context for temporary slice canvas");
            break;
        }
      }
      
      const safeConsecutivo = acta.consecutivo ? acta.consecutivo.replace(/[^a-zA-Z0-9-_]/g, '_') : acta.id;
      pdf.save(`acta-${safeConsecutivo}.pdf`);
      // console.log("handleDownloadPdf: PDF saved.");
  
      toast({
        title: "PDF Generado",
        description: `El PDF para el acta ${acta.consecutivo || acta.id} se ha descargado.`,
      });
    } catch (error) {
      console.error('Error al generar PDF:', error);
      toast({
        title: "Error de Generación de PDF",
        description: error instanceof Error ? error.message : "No se pudo generar el PDF. Revise la consola para más detalles.",
        variant: "destructive",
      });
    } finally {
        // console.log("handleDownloadPdf: Process finished, running finally block.");
        originalTextareaHeights.forEach(({el, height}) => {
            el.style.height = height; 
        });
        setIsDownloadingPdf(false);
    }
  };

  const initialDataWithDateConversion = {
    ...acta,
  };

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
