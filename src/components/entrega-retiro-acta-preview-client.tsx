
"use client";

import type { EntregaRetiroActaData } from '@/lib/schema';
import { EntregaRetiroForm } from '@/components/entrega-retiro-form';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Download, Loader2 } from 'lucide-react';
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
    if (images.length === 0) {
        return Promise.resolve();
    }
    const imagePromises = images.map(img => {
        return new Promise<void>((resolve) => {
            if (!img.src || img.src.startsWith('data:')) {
                resolve();
                return;
            }
            if (img.complete) {
                if (img.naturalHeight !== 0 && img.naturalWidth !== 0) resolve();
                else resolve(); // Potentially failed
                return;
            }
            let eventHandlersAttached = false;
            const timeoutDuration = 10000;
            const cleanup = () => { clearTimeout(timeoutId); img.removeEventListener('load', handleLoad); img.removeEventListener('error', handleError); };
            const handleLoad = () => { if (!eventHandlersAttached) return; cleanup(); resolve(); };
            const handleError = () => { if (!eventHandlersAttached) return; cleanup(); resolve(); }; // Resolve on error too
            const timeoutId = setTimeout(() => { if (!eventHandlersAttached) return; cleanup(); resolve(); }, timeoutDuration); // Resolve on timeout
            img.addEventListener('load', handleLoad);
            img.addEventListener('error', handleError);
            eventHandlersAttached = true;
            if (img.complete) { cleanup(); if (img.naturalHeight !== 0 && img.naturalWidth !== 0) resolve(); else resolve(); }
        });
    });
    try { await Promise.all(imagePromises); } catch (error) { console.error("waitForImagesToLoad error:", error); }
  }, []);

  const handleDownloadPdf = async () => {
    const formCardElement = document.getElementById('entrega-retiro-form-card');
    const headerElement = formCardElement?.querySelector('.bg-blue-600.rounded-t-lg') as HTMLElement | null; // Targets the CardHeader

    if (!formCardElement) {
      toast({ title: "Error", description: "No se encontró el formulario para generar el PDF. (ID: entrega-retiro-form-card)", variant: "destructive" });
      return;
    }
    if (!headerElement) {
      toast({ title: "Error", description: "No se encontró el encabezado del formulario para generar el PDF.", variant: "destructive" });
      return;
    }

    setIsDownloadingPdf(true);
    toast({ title: "Generando PDF...", description: "Por favor, espera mientras se crea el documento." });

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
        // Hide specific logos for PDF
        const logoIdsToHide = ['logo-icontec-er', 'logo-iqnet-er', 'logo-mutualser-er'];
        logoIdsToHide.forEach(id => {
          const logoElement = documentClone.getElementById(id) as HTMLElement | null;
          if (logoElement) {
            logoElement.style.display = 'none';
          }
        });
        
        const vigiladoText = documentClone.querySelector('.absolute.right-0.top-1\\/2') as HTMLElement | null;
        if(vigiladoText) {
            vigiladoText.style.display = 'none';
        }

        const clonedImages = Array.from(documentClone.getElementsByTagName('img'));
        clonedImages.forEach((img) => {
            const originalSrc = img.getAttribute('src');
            if (originalSrc && (originalSrc.startsWith('http://') || originalSrc.startsWith('https://'))) {
                img.crossOrigin = 'anonymous';
            }
            img.style.setProperty('display', 'block', 'important');
            img.style.setProperty('visibility', 'visible', 'important');
        });

        const inputSelectors = 'input[type="text"], input[type="email"], input[type="number"], input[type="date"], input:not([type="checkbox"]):not([type="radio"])';
        const textInputFields = Array.from(documentClone.querySelectorAll(inputSelectors)) as HTMLInputElement[];
        textInputFields.forEach((input) => {
            const div = documentClone.createElement('div');
            div.textContent = input.value;
            const computedStyle = window.getComputedStyle(input);
            div.style.cssText = input.style.cssText;
            div.style.width = computedStyle.width;
            div.style.height = computedStyle.height;
            div.style.padding = computedStyle.padding;
            div.style.margin = computedStyle.margin;
            div.style.border = computedStyle.border;
            div.style.fontSize = computedStyle.fontSize;
            div.style.fontFamily = computedStyle.fontFamily;
            div.style.lineHeight = computedStyle.lineHeight;
            div.style.color = computedStyle.color;
            div.style.backgroundColor = computedStyle.backgroundColor === 'rgba(0, 0, 0, 0)' || computedStyle.backgroundColor === 'transparent' ? 'white' : computedStyle.backgroundColor;
            div.style.display = 'flex';
            div.style.alignItems = computedStyle.alignItems === 'normal' ? 'center' : computedStyle.alignItems;
            div.style.boxSizing = 'border-box';
            input.parentNode?.replaceChild(div, input);
        });

        const clonedTextareas = Array.from(documentClone.querySelectorAll('textarea')) as HTMLTextAreaElement[];
        clonedTextareas.forEach((textarea) => {
            const div = documentClone.createElement('div');
            div.textContent = textarea.value;
            div.style.whiteSpace = 'pre-wrap';
            const computedStyle = window.getComputedStyle(textarea);
            div.style.cssText = textarea.style.cssText;
            div.style.width = computedStyle.width;
            div.style.minHeight = computedStyle.height;
            div.style.height = textarea.scrollHeight > parseFloat(computedStyle.height) ? `${textarea.scrollHeight}px` : computedStyle.height;
            div.style.padding = computedStyle.padding;
            div.style.margin = computedStyle.margin;
            div.style.border = computedStyle.border;
            div.style.fontSize = computedStyle.fontSize;
            div.style.fontFamily = computedStyle.fontFamily;
            div.style.lineHeight = computedStyle.lineHeight;
            div.style.color = computedStyle.color;
            div.style.backgroundColor = computedStyle.backgroundColor === 'rgba(0, 0, 0, 0)' || computedStyle.backgroundColor === 'transparent' ? 'white' : computedStyle.backgroundColor;
            div.style.boxSizing = 'border-box';
            textarea.parentNode?.replaceChild(div, textarea);
        });

        const clonedCheckboxes = Array.from(documentClone.querySelectorAll('input[type="checkbox"]')) as HTMLInputElement[];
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
        
        // Hide signature analysis buttons for PDF
        const signatureButtons = Array.from(documentClone.querySelectorAll('button')) as HTMLButtonElement[];
        signatureButtons.forEach(button => {
            if(button.textContent?.includes('Analizar') || button.textContent?.includes('Limpiar')){
                 button.style.display = 'none';
            }
        });
      };

      const headerCanvas = await html2canvas(headerElement, {
        scale: 2, useCORS: true, allowTaint: false, backgroundColor: '#ffffff', logging: false,
        onclone: onCloneDocumentSetup
      });
      const headerImgData = headerCanvas.toDataURL('image/png', 1.0);

      const pdf = new jsPDF('p', 'mm', 'legal');
      const pdfPageWidth = pdf.internal.pageSize.getWidth();
      const pdfPageHeight = pdf.internal.pageSize.getHeight();

      const headerImgProps = pdf.getImageProperties(headerImgData);
      const headerPdfRenderHeight = (headerImgProps.height * pdfPageWidth) / headerImgProps.width;

      const fullCardCanvas = await html2canvas(formCardElement, {
        scale: 2, useCORS: true, allowTaint: false, backgroundColor: '#ffffff', logging: false,
        onclone: onCloneDocumentSetup
      });
      const fullCardImgProps = pdf.getImageProperties(fullCardCanvas);

      const headerHeightInFullCardCanvas_px = (headerPdfRenderHeight / pdfPageWidth) * fullCardImgProps.width;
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

        pdf.addImage(headerImgData, 'PNG', 0, 0, pdfPageWidth, headerPdfRenderHeight, undefined, 'FAST');

        const mainContentRenderStartYonPdfPage = headerPdfRenderHeight;
        const availableHeightForContentOnPdfPage = pdfPageHeight - mainContentRenderStartYonPdfPage - BOTTOM_MARGIN_MM;

        if (availableHeightForContentOnPdfPage <= 0) {
          console.warn("Not enough space for content after header and margins on page", pageCount);
          break;
        }

        const remainingContentToRender_pdfUnits = totalContentHeightInPdfUnits - renderedContentHeightInPdfUnits;
        const sliceHeightForThisPage_pdfUnits = Math.min(
          availableHeightForContentOnPdfPage,
          remainingContentToRender_pdfUnits
        );

        const sliceHeightForThisPage_px = (sliceHeightForThisPage_pdfUnits / totalContentHeightInPdfUnits) * contentHeightInFullCardCanvas_px;
        const alreadyRenderedContentPortion_px = (renderedContentHeightInPdfUnits / totalContentHeightInPdfUnits) * contentHeightInFullCardCanvas_px;
        const srcY_px = contentStartYInFullCardCanvas_px + alreadyRenderedContentPortion_px;
        
        if (sliceHeightForThisPage_px <= 0) break;

        const tempSliceCanvas = document.createElement('canvas');
        tempSliceCanvas.width = fullCardImgProps.width;
        tempSliceCanvas.height = Math.max(1, sliceHeightForThisPage_px);
        const sliceCtx = tempSliceCanvas.getContext('2d');

        if (sliceCtx) {
          sliceCtx.drawImage(
            fullCardCanvas,
            0, srcY_px,
            fullCardImgProps.width, sliceHeightForThisPage_px,
            0, 0,
            fullCardImgProps.width, sliceHeightForThisPage_px
          );
          const pageSliceImgData = tempSliceCanvas.toDataURL('image/png', 1.0);
          pdf.addImage(
            pageSliceImgData, 'PNG',
            0, mainContentRenderStartYonPdfPage,
            pdfPageWidth, sliceHeightForThisPage_pdfUnits,
            undefined, 'FAST'
          );
          renderedContentHeightInPdfUnits += sliceHeightForThisPage_pdfUnits;
        } else {
            console.error("Failed to get context for temporary slice canvas");
            break;
        }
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
        description: error instanceof Error ? error.message : "No se pudo generar el PDF. Revise la consola.",
        variant: "destructive",
      });
    } finally {
        originalTextareaHeights.forEach(({el, height}) => { el.style.height = height; });
        setIsDownloadingPdf(false);
    }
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
      <EntregaRetiroForm initialData={acta} readOnly={true} />
    </div>
  );
}

