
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
    console.log("waitForImagesToLoad: Starting image loading check...");
    const images = Array.from(element.getElementsByTagName('img'));
    
    if (images.length === 0) {
        console.log("waitForImagesToLoad: No images found to load.");
        return Promise.resolve();
    }

    const imagePromises = images.map(img => {
        return new Promise<void>((resolve) => {
            if (!img.src || img.src.startsWith('data:')) { 
                console.log(`waitForImagesToLoad: Skipping non-network or data URI image: ${img.src ? img.src.substring(0,60) : 'empty_src'}`);
                resolve();
                return;
            }

            if (img.complete) { 
                if (img.naturalHeight !== 0 && img.naturalWidth !== 0) {
                    console.log(`waitForImagesToLoad: Image already complete and loaded: ${img.src}`);
                    resolve();
                } else {
                    console.warn(`waitForImagesToLoad: Image already complete but potentially failed (zero/error size): ${img.src}`);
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
                console.log(`waitForImagesToLoad: Image loaded successfully (browser event): ${img.src}`);
                cleanup();
                resolve();
            };

            const handleError = () => {
                if (!eventHandlersAttached) return;
                console.warn(`waitForImagesToLoad: Image failed to load (browser error event): ${img.src}`);
                cleanup();
                resolve(); 
            };
            
            const timeoutId = setTimeout(() => {
                if (!eventHandlersAttached) return;
                console.warn(`waitForImagesToLoad: Image timed out (browser timeout): ${img.src}`);
                cleanup();
                resolve(); 
            }, timeoutDuration);

            img.addEventListener('load', handleLoad);
            img.addEventListener('error', handleError);
            eventHandlersAttached = true;

            // Double check completeness after attaching listeners, in case it completed synchronously
            if (img.complete) {
                cleanup(); 
                if (img.naturalHeight !== 0 && img.naturalWidth !== 0) {
                    console.log(`waitForImagesToLoad: Image completed sync after listener attach (loaded): ${img.src}`);
                    resolve();
                } else {
                    console.warn(`waitForImagesToLoad: Image completed sync after listener attach (failed): ${img.src}`);
                    resolve();
                }
            }
        });
    });

    try {
        console.log(`waitForImagesToLoad: Awaiting ${imagePromises.length} image promises...`);
        await Promise.all(imagePromises);
        console.log("waitForImagesToLoad: All image promises settled (loaded, errored, or timed out by browser).");
    } catch (error) {
        console.error("waitForImagesToLoad: Error in Promise.all (this is unexpected as promises should always resolve):", error);
    }
  }, []);
  
  const handleDownloadPdf = async () => {
    console.log("handleDownloadPdf: Process started.");
    const formCardElement = document.getElementById('acta-form-card');

    if (!formCardElement) {
      toast({
        title: "Error",
        description: "No se encontró el formulario para generar el PDF.",
        variant: "destructive",
      });
      console.error("handleDownloadPdf: formCardElement not found.");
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
      console.log("handleDownloadPdf: Waiting for images to load (browser attempt)...");
      await waitForImagesToLoad(formCardElement);
      console.log("handleDownloadPdf: Browser image loading attempts finished. Starting html2canvas...");
      
      const canvas = await html2canvas(formCardElement, {
        scale: 2, 
        useCORS: true, 
        allowTaint: false, 
        backgroundColor: '#ffffff', 
        logging: true, 
        onclone: (documentClone) => {
          console.log("handleDownloadPdf: html2canvas onclone started.");
          const clonedFormElement = documentClone.getElementById('acta-form-card');
          if (!clonedFormElement) {
            console.error("handleDownloadPdf: Cloned formCardElement not found in onclone.");
            return;
          }

          const clonedImages = Array.from(clonedFormElement.getElementsByTagName('img'));
          console.log(`handleDownloadPdf: onclone - Found ${clonedImages.length} images in cloned document.`);
          clonedImages.forEach((img, index) => {
            const originalSrc = img.getAttribute('src'); 
            console.log(`handleDownloadPdf: onclone - Cloned Image ${index} src: ${originalSrc ? originalSrc.substring(0, 100) + '...' : 'empty'}`);
            if (originalSrc && (originalSrc.startsWith('http://') || originalSrc.startsWith('https://'))) {
                img.crossOrigin = 'anonymous'; 
                console.log(`handleDownloadPdf: onclone - Explicitly set crossOrigin="anonymous" for ${originalSrc.substring(0,60)}`);
            }
            img.style.setProperty('display', 'block', 'important'); 
            img.style.setProperty('visibility', 'visible', 'important');
          });

          const inputSelectors = 'input[type="text"], input[type="email"], input[type="number"], input[type="date"], input:not([type="checkbox"]):not([type="radio"])';
          const textInputFields = Array.from(clonedFormElement.querySelectorAll(inputSelectors)) as HTMLInputElement[];
          
          textInputFields.forEach((input) => {
            const div = documentClone.createElement('div');
            div.textContent = input.value;
            const computedStyle = window.getComputedStyle(input); 
            div.style.width = computedStyle.width;
            div.style.height = computedStyle.height; 
            div.style.padding = computedStyle.padding;
            div.style.border = computedStyle.border;
            div.style.borderColor = computedStyle.borderColor;
            div.style.borderWidth = computedStyle.borderWidth;
            div.style.borderStyle = computedStyle.borderStyle;
            div.style.fontSize = computedStyle.fontSize;
            div.style.fontFamily = computedStyle.fontFamily;
            div.style.lineHeight = computedStyle.lineHeight;
            div.style.color = computedStyle.color;
            div.style.backgroundColor = computedStyle.backgroundColor === 'rgba(0, 0, 0, 0)' || computedStyle.backgroundColor === 'transparent' ? 'white' : computedStyle.backgroundColor;
            div.style.display = 'flex'; 
            div.style.alignItems = 'center'; 
            input.parentNode?.replaceChild(div, input);
          });

          const clonedTextareas = Array.from(clonedFormElement.querySelectorAll('textarea')) as HTMLTextAreaElement[];
          clonedTextareas.forEach((textarea) => {
            const div = documentClone.createElement('div');
            div.textContent = textarea.value; 
            div.style.whiteSpace = 'pre-wrap'; 
            const computedStyle = window.getComputedStyle(textarea);
            div.style.width = computedStyle.width;
            div.style.minHeight = computedStyle.height; 
            div.style.height = textarea.scrollHeight > parseFloat(computedStyle.height) ? `${textarea.scrollHeight}px` : computedStyle.height; 
            div.style.padding = computedStyle.padding;
            div.style.border = computedStyle.border;
            div.style.borderColor = computedStyle.borderColor;
            div.style.borderWidth = computedStyle.borderWidth;
            div.style.borderStyle = computedStyle.borderStyle;
            div.style.fontSize = computedStyle.fontSize;
            div.style.fontFamily = computedStyle.fontFamily;
            div.style.lineHeight = computedStyle.lineHeight;
            div.style.color = computedStyle.color;
            div.style.backgroundColor = computedStyle.backgroundColor === 'rgba(0, 0, 0, 0)' || computedStyle.backgroundColor === 'transparent' ? 'white' : computedStyle.backgroundColor;
            textarea.parentNode?.replaceChild(div, textarea);
          });
          
          const clonedCheckboxes = Array.from(clonedFormElement.querySelectorAll('input[type="checkbox"]')) as HTMLInputElement[];
          clonedCheckboxes.forEach((checkbox) => {
            if (checkbox.checked) {
              checkbox.setAttribute('checked', 'checked'); 
              // Basic styling for checked state for html2canvas to pick up
              checkbox.style.setProperty('appearance', 'none', 'important');
              checkbox.style.setProperty('-webkit-appearance', 'none', 'important');
              checkbox.style.setProperty('width', '10px', 'important');
              checkbox.style.setProperty('height', '10px', 'important');
              checkbox.style.setProperty('border', '1px solid #333', 'important');
              checkbox.style.setProperty('background-color', '#333', 'important'); // Dark fill for checked
            } else {
              checkbox.removeAttribute('checked');
              // Potentially add styles for unchecked state if needed by html2canvas
            }
          });
          
           // Ensure background colors are explicitly set for elements that might be transparent
           // or use CSS variables that html2canvas might not fully resolve.
           const header = clonedFormElement.querySelector('.bg-gray-100') as HTMLElement; 
           if (header) {
               header.style.backgroundColor = 'hsl(0, 0%, 94%)'; 
               header.style.setProperty('-webkit-print-color-adjust', 'exact');
               header.style.setProperty('print-color-adjust', 'exact');
           }
           const sectionTitles = Array.from(clonedFormElement.querySelectorAll('.bg-gray-200, .bg-gray-300')) as HTMLElement[];
           sectionTitles.forEach(st => {
               st.style.backgroundColor = st.classList.contains('bg-gray-300') ? '#D1D5DB' : '#E5E7EB'; 
               st.style.setProperty('-webkit-print-color-adjust', 'exact');
               st.style.setProperty('print-color-adjust', 'exact');
           });
           const footerText = clonedFormElement.querySelector('.text-blue-700') as HTMLElement;
           if(footerText) {
             footerText.style.color = '#1D4ED8'; 
           }
           console.log("handleDownloadPdf: html2canvas onclone finished.");
        },
      });
      console.log("handleDownloadPdf: html2canvas processing finished successfully. Canvas created.");
  
      const imgData = canvas.toDataURL('image/png', 1.0); 
      const pdf = new jsPDF('p', 'mm', 'legal'); // Changed 'a4' to 'legal'
      const pdfPageWidth = pdf.internal.pageSize.getWidth();
      const pdfPageHeight = pdf.internal.pageSize.getHeight();
      
      const imgProps = pdf.getImageProperties(imgData);
      const canvasScaledWidth = pdfPageWidth; 
      const canvasScaledHeight = (imgProps.height * canvasScaledWidth) / imgProps.width;
      
      const BOTTOM_MARGIN_MM = 20; // 2 cm bottom margin
      const usablePageHeight = pdfPageHeight - BOTTOM_MARGIN_MM;

      let currentPosition = 0; // Tracks the Y-offset of the canvas portion being added
      let pageCount = 0;
  
      while (currentPosition < canvasScaledHeight) {
        if (pageCount > 0) {
          pdf.addPage();
        }
        // Calculate the height of the segment to add, ensuring it doesn't exceed usablePageHeight
        // and doesn't go beyond the canvasScaledHeight
        const segmentHeight = Math.min(usablePageHeight, canvasScaledHeight - currentPosition);
        
        // Add the image segment to the PDF page
        // The y-coordinate in addImage for the source canvas is `currentPosition / (canvasScaledWidth / imgProps.width)`
        // because addImage expects source coordinates relative to the original image pixels, not the scaled dimensions.
        // However, jsPDF's addImage also handles scaling, so we can give it the full canvas and let it clip.
        // A simpler way: just draw the whole canvas image and adjust the Y position on the PDF.
        pdf.addImage(imgData, 'PNG', 0, -currentPosition, canvasScaledWidth, canvasScaledHeight, undefined, 'FAST');
        
        currentPosition += usablePageHeight; 
        pageCount++;
      }
      
      const safeConsecutivo = acta.consecutivo ? acta.consecutivo.replace(/[^a-zA-Z0-9-_]/g, '_') : acta.id;
      pdf.save(`acta-${safeConsecutivo}.pdf`);
      console.log("handleDownloadPdf: PDF saved.");
  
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
        console.log("handleDownloadPdf: Process finished, running finally block.");
        originalTextareaHeights.forEach(({el, height}) => {
            el.style.height = height; // Restore original textarea heights
        });
        setIsDownloadingPdf(false);
    }
  };

  const initialDataWithDateConversion = {
    ...acta,
    // Ensure any date fields from acta are correctly formatted or converted if necessary for ActaForm
    // For example, if fechaCreacion is a string and ActaForm expects a Date:
    // fechaCreacion: acta.fechaCreacion ? new Date(acta.fechaCreacion) : undefined,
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
      {/* 
        The ActaForm component is rendered here. It contains the element with id="acta-form-card".
      */}
      <ActaForm initialData={initialDataWithDateConversion} readOnly={true} />
    </div>
  );
}

