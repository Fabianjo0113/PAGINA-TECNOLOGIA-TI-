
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
                    resolve(); // Resolve even on error to not block Promise.all indefinitely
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
                resolve(); // Resolve on error
            };
            
            const timeoutId = setTimeout(() => {
                if (!eventHandlersAttached) return;
                console.warn(`waitForImagesToLoad: Image timed out (browser timeout): ${img.src}`);
                cleanup();
                resolve(); // Resolve on timeout
            }, timeoutDuration);

            img.addEventListener('load', handleLoad);
            img.addEventListener('error', handleError);
            eventHandlersAttached = true;

            // Double check completion status after attaching listeners, in case it completed synchronously
            if (img.complete) {
                cleanup(); // Important to cleanup to avoid multiple resolves if events fire later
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
        // This catch block should ideally not be reached if individual promises always resolve.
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
    
    // Ensure textareas show all their content
    const textareas = Array.from(formCardElement.querySelectorAll('textarea'));
    const originalTextareaHeights: {el: HTMLTextAreaElement, height: string}[] = [];
    textareas.forEach(ta => {
        originalTextareaHeights.push({el: ta, height: ta.style.height});
        ta.style.height = 'auto'; // Reset height
        ta.style.height = `${ta.scrollHeight}px`; // Set to scroll height
    });

    try {
      console.log("handleDownloadPdf: Waiting for images to load (browser attempt)...");
      await waitForImagesToLoad(formCardElement);
      console.log("handleDownloadPdf: Browser image loading attempts finished. Starting html2canvas...");
      
      const canvas = await html2canvas(formCardElement, {
        scale: 2, // Improves quality
        useCORS: true, // Attempt to load cross-origin images
        allowTaint: false, // Explicitly false, which is default with useCORS: true
        backgroundColor: '#ffffff', // Ensure a white background for the canvas
        logging: true, // Enable html2canvas logging for debugging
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
            const originalSrc = img.getAttribute('src'); // Get original src before NextJS optimization
            console.log(`handleDownloadPdf: onclone - Cloned Image ${index} src: ${originalSrc ? originalSrc.substring(0, 100) + '...' : 'empty'}`);
            // With unoptimized={true}, img.src should be the direct URL.
            // Setting crossOrigin for external images is crucial for html2canvas with useCORS.
            if (originalSrc && (originalSrc.startsWith('http://') || originalSrc.startsWith('https://'))) {
                img.crossOrigin = 'anonymous'; // Explicitly set for external images
                console.log(`handleDownloadPdf: onclone - Explicitly set crossOrigin="anonymous" for ${originalSrc.substring(0,60)}`);
            }
            img.style.setProperty('display', 'block', 'important'); 
            img.style.setProperty('visibility', 'visible', 'important');
          });

          // Replace input fields with divs containing their values
          const inputSelectors = 'input[type="text"], input[type="email"], input[type="number"], input[type="date"], input:not([type="checkbox"]):not([type="radio"])';
          const textInputFields = Array.from(clonedFormElement.querySelectorAll(inputSelectors)) as HTMLInputElement[];
          
          textInputFields.forEach((input) => {
            const div = documentClone.createElement('div');
            div.textContent = input.value;
            const computedStyle = window.getComputedStyle(input); // Get style from original document context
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
            div.style.display = 'flex'; // Helps with vertical alignment of text if needed
            div.style.alignItems = 'center'; // Center text vertically like in an input
            input.parentNode?.replaceChild(div, input);
          });

          // Replace textareas with divs
          const clonedTextareas = Array.from(clonedFormElement.querySelectorAll('textarea')) as HTMLTextAreaElement[];
          clonedTextareas.forEach((textarea) => {
            const div = documentClone.createElement('div');
            div.textContent = textarea.value; // Use textContent to preserve line breaks from value
            div.style.whiteSpace = 'pre-wrap'; // Preserve line breaks and spaces
            const computedStyle = window.getComputedStyle(textarea);
            div.style.width = computedStyle.width;
            div.style.minHeight = computedStyle.height; // Use minHeight for initial size
            div.style.height = textarea.scrollHeight > parseFloat(computedStyle.height) ? `${textarea.scrollHeight}px` : computedStyle.height; // Expand to content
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
          
          // Handle checkboxes (visual representation can be tricky with html2canvas)
          const clonedCheckboxes = Array.from(clonedFormElement.querySelectorAll('input[type="checkbox"]')) as HTMLInputElement[];
          clonedCheckboxes.forEach((checkbox) => {
            if (checkbox.checked) {
              checkbox.setAttribute('checked', 'checked'); // Ensure attribute reflects state
              // Optional: Add explicit styling for checked state if html2canvas struggles
              checkbox.style.setProperty('appearance', 'none', 'important');
              checkbox.style.setProperty('-webkit-appearance', 'none', 'important');
              checkbox.style.setProperty('width', '10px', 'important');
              checkbox.style.setProperty('height', '10px', 'important');
              checkbox.style.setProperty('border', '1px solid #333', 'important');
              checkbox.style.setProperty('background-color', '#333', 'important'); // Dark fill for checked
            } else {
              checkbox.removeAttribute('checked');
            }
          });
          
          // Ensure background colors are explicitly set for elements that rely on CSS variables or complex rules
           const header = clonedFormElement.querySelector('.bg-gray-100') as HTMLElement; // CardHeader
           if (header) {
               header.style.backgroundColor = 'hsl(0, 0%, 94%)'; // Equivalent of var(--background) or light gray
               header.style.setProperty('-webkit-print-color-adjust', 'exact');
               header.style.setProperty('print-color-adjust', 'exact');
           }
           const sectionTitles = Array.from(clonedFormElement.querySelectorAll('.bg-gray-200, .bg-gray-300')) as HTMLElement[];
           sectionTitles.forEach(st => {
               st.style.backgroundColor = st.classList.contains('bg-gray-300') ? '#D1D5DB' : '#E5E7EB'; // Specific gray values
               st.style.setProperty('-webkit-print-color-adjust', 'exact');
               st.style.setProperty('print-color-adjust', 'exact');
           });
           const footerText = clonedFormElement.querySelector('.text-blue-700') as HTMLElement;
           if(footerText) {
             footerText.style.color = '#1D4ED8'; // Specific blue color
           }
           console.log("handleDownloadPdf: html2canvas onclone finished.");
        },
      });
      console.log("handleDownloadPdf: html2canvas processing finished successfully. Canvas created.");
  
      const imgData = canvas.toDataURL('image/png', 1.0); // Use PNG, quality 1.0 for best results
      const pdf = new jsPDF('p', 'mm', 'a4'); // Portrait, mm, A4 size
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = pdf.internal.pageSize.getHeight();
      
      const imgProps = pdf.getImageProperties(imgData);
      const imgWidth = pdfWidth; // Fit image to PDF page width
      const imgHeight = (imgProps.height * imgWidth) / imgProps.width;
  
      let currentPosition = 0;
      let pageCount = 0;
  
      while (currentPosition < imgHeight) {
        if (pageCount > 0) {
          pdf.addPage();
        }
        // Add image to PDF: image data, format, x, y, width, height, alias, compression, rotation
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
        description: error instanceof Error ? error.message : "No se pudo generar el PDF. Revise la consola para más detalles.",
        variant: "destructive",
      });
    } finally {
        console.log("handleDownloadPdf: Process finished, running finally block.");
        // Restore original textarea heights
        originalTextareaHeights.forEach(({el, height}) => {
            el.style.height = height; 
        });
        setIsDownloadingPdf(false);
    }
  };

  // Convert Firebase Timestamp to Date if necessary for initialData
  const initialDataWithDateConversion = {
    ...acta,
    // fechaCreacion: acta.fechaCreacion instanceof Timestamp ? acta.fechaCreacion.toDate() : acta.fechaCreacion,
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
            {/* Email functionality removed as per previous requests */}
          </div>
        </div>
      </div>
      {/* The ActaForm is directly rendered here. The ID "acta-form-card" is inside ActaForm. */}
      <ActaForm initialData={initialDataWithDateConversion} readOnly={true} />
    </div>
  );
}
