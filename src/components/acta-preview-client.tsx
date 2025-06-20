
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
            if (!img.src || img.src.startsWith('data:')) { // Data URIs or empty src are considered "loaded" or not needing network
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
                    resolve(); // Resolve to not block, html2canvas will deal with it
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
                // console.log(`waitForImagesToLoad: Image loaded successfully: ${img.src}`);
                cleanup();
                resolve();
            };

            const handleError = () => {
                if (!eventHandlersAttached) return;
                // console.warn(`waitForImagesToLoad: Image failed to load (error event): ${img.src}`);
                cleanup();
                resolve(); // Resolve on error to not block the entire process
            };
            
            const timeoutId = setTimeout(() => {
                if (!eventHandlersAttached) return;
                 // console.warn(`waitForImagesToLoad: Image timed out: ${img.src}`);
                cleanup();
                resolve(); // Resolve on timeout
            }, timeoutDuration);

            img.addEventListener('load', handleLoad);
            img.addEventListener('error', handleError);
            eventHandlersAttached = true;

            // Double check completion state after attaching listeners, in case it completed
            // synchronously between the initial check and listener attachment.
            if (img.complete) {
                cleanup(); // remove listeners just attached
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
        console.log(`waitForImagesToLoad: Awaiting ${imagePromises.length} image promises...`);
        await Promise.all(imagePromises);
        console.log("waitForImagesToLoad: All image promises settled.");
    } catch (error) {
        // This catch block should ideally not be reached if individual promises always resolve.
        console.error("waitForImagesToLoad: Error in Promise.all (this is unexpected if promises always resolve):", error);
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
        ta.style.height = 'auto'; // Reset height
        ta.style.height = `${ta.scrollHeight}px`; // Set to scrollHeight
    });

    try {
      console.log("handleDownloadPdf: Waiting for images to load...");
      await waitForImagesToLoad(formCardElement);
      console.log("handleDownloadPdf: Images loaded or timed out. Starting html2canvas...");
      
      const canvas = await html2canvas(formCardElement, {
        scale: 2, 
        useCORS: true, 
        allowTaint: false, // Default, but explicit. Important if useCORS is true.
        backgroundColor: '#ffffff', 
        logging: true, // Keep for html2canvas internal logs
        onclone: (documentClone) => {
          console.log("handleDownloadPdf: html2canvas onclone started.");
          const clonedFormElement = documentClone.getElementById('acta-form-card');
          if (!clonedFormElement) {
            console.error("handleDownloadPdf: Cloned formCardElement not found in onclone.");
            return;
          }

          const inputSelectors = 'input[type="text"], input[type="email"], input[type="number"], input[type="date"], input:not([type="checkbox"]):not([type="radio"])';
          const textInputFields = Array.from(clonedFormElement.querySelectorAll(inputSelectors)) as HTMLInputElement[];
          
          textInputFields.forEach((input) => {
            const div = documentClone.createElement('div');
            div.textContent = input.value;
            const computedStyle = window.getComputedStyle(input);
            div.style.width = computedStyle.width;
            div.style.height = computedStyle.height; // Use computed height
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
            div.style.display = 'flex'; // Use flex to align text like input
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
            // Use scrollHeight for potentially multi-line content, ensuring minHeight respects original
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
              // More explicit styling for checked state for html2canvas
              checkbox.style.setProperty('appearance', 'none', 'important');
              checkbox.style.setProperty('-webkit-appearance', 'none', 'important');
              checkbox.style.setProperty('width', '10px', 'important');
              checkbox.style.setProperty('height', '10px', 'important');
              checkbox.style.setProperty('border', '1px solid #333', 'important');
              checkbox.style.setProperty('background-color', '#333', 'important'); // Dark fill
              // Add a pseudo-element for the checkmark might be needed if the above isn't enough
            } else {
              checkbox.removeAttribute('checked');
            }
          });
          
          // Ensure specific background colors are applied for printing
          const header = clonedFormElement.querySelector('.card-header') as HTMLElement;
          if (header) {
              header.style.backgroundColor = 'hsl(var(--background))'; // Use CSS var or a fallback like #F0F0F0
              header.style.setProperty('-webkit-print-color-adjust', 'exact');
              header.style.setProperty('print-color-adjust', 'exact');
          }
          const sectionTitles = Array.from(clonedFormElement.querySelectorAll('.bg-gray-200')) as HTMLElement[];
          sectionTitles.forEach(st => {
              st.style.backgroundColor = '#E5E7EB'; // Specific gray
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
      console.log("handleDownloadPdf: html2canvas processing finished. Generating PDF...");
  
      const imgData = canvas.toDataURL('image/png', 1.0); // Use full quality PNG
      const pdf = new jsPDF('p', 'mm', 'a4'); // Portrait, mm, A4
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = pdf.internal.pageSize.getHeight();
      
      const imgProps = pdf.getImageProperties(imgData);
      const imgWidth = pdfWidth; 
      const imgHeight = (imgProps.height * imgWidth) / imgProps.width;
  
      let currentPosition = 0;
      let pageCount = 0;
  
      while (currentPosition < imgHeight) {
        if (pageCount > 0) {
          pdf.addPage();
        }
        pdf.addImage(imgData, 'PNG', 0, -currentPosition, imgWidth, imgHeight, undefined, 'FAST');
        currentPosition += pdfHeight;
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
        description: error instanceof Error ? error.message : "No se pudo generar el PDF.",
        variant: "destructive",
      });
    } finally {
        console.log("handleDownloadPdf: Process finished, running finally block.");
        originalTextareaHeights.forEach(({el, height}) => {
            el.style.height = height; // Restore original heights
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

