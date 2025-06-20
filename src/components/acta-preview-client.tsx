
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

            // Double check completion status after attaching listeners, in case it completed synchronously
            if (img.complete) {
                cleanup(); 
                if (img.naturalHeight !== 0 && img.naturalWidth !== 0) {
                    // console.log(`waitForImagesToLoad: Image completed sync after listener attach (loaded): ${img.src}`);
                    resolve();
                } else {
                    // console.warn(`waitForImagesToLoad: Image completed sync after listener attach (failed): ${img.src}`);
                    resolve(); // Resolve even if failed, to not hang Promise.all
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
        description: "No se encontró el formulario para generar el PDF. (ID: acta-form-card)",
        variant: "destructive",
      });
      // console.error("handleDownloadPdf: formCardElement not found.");
      return;
    }
    if (!headerElement) {
      toast({
        title: "Error",
        description: "No se encontró el encabezado del formulario para generar el PDF. (ID: acta-form-header)",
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
    
    // Ensure textareas are fully expanded for rendering
    const textareas = Array.from(formCardElement.querySelectorAll('textarea'));
    const originalTextareaHeights: {el: HTMLTextAreaElement, height: string}[] = [];
    textareas.forEach(ta => {
        originalTextareaHeights.push({el: ta, height: ta.style.height});
        ta.style.height = 'auto'; // Reset height to auto to calculate scrollHeight correctly
        ta.style.height = `${ta.scrollHeight}px`; // Set height to scrollHeight
    });

    try {
      // console.log("handleDownloadPdf: Waiting for images to load (browser attempt)...");
      await waitForImagesToLoad(formCardElement); 
      // console.log("handleDownloadPdf: Browser image loading attempts finished. Starting html2canvas...");
      
      const onCloneDocumentSetup = (documentClone: Document, targetElementId?: string) => {
        const elementToProcess = targetElementId ? documentClone.getElementById(targetElementId) : documentClone.body;
        if (!elementToProcess) return;

        // Ensure images from external sources are handled for CORS by html2canvas
        const clonedImages = Array.from(elementToProcess.getElementsByTagName('img'));
        clonedImages.forEach((img) => {
            const originalSrc = img.getAttribute('src');
            // console.log("onClone - image src:", originalSrc?.substring(0,100));
            if (originalSrc && (originalSrc.startsWith('http://') || originalSrc.startsWith('https://'))) {
                img.crossOrigin = 'anonymous'; // Important for CORS
                // console.log("onClone - set crossOrigin=anonymous for:", originalSrc?.substring(0,100));
            }
             // Ensure images are visible for html2canvas capture
            img.style.setProperty('display', 'block', 'important');
            img.style.setProperty('visibility', 'visible', 'important');
        });

        // Replace inputs with divs preserving styles and value
        const inputSelectors = 'input[type="text"], input[type="email"], input[type="number"], input[type="date"], input:not([type="checkbox"]):not([type="radio"])';
        const textInputFields = Array.from(elementToProcess.querySelectorAll(inputSelectors)) as HTMLInputElement[];
        textInputFields.forEach((input) => {
            const div = documentClone.createElement('div');
            div.textContent = input.value;
            const computedStyle = window.getComputedStyle(input);
            div.style.cssText = input.style.cssText; // Copy inline styles first
             // Override with computed styles for layout critical properties
            div.style.width = computedStyle.width;
            div.style.height = computedStyle.height;
            div.style.padding = computedStyle.padding;
            div.style.margin = computedStyle.margin; // Added margin
            div.style.border = computedStyle.border; // Ensure border is copied
            div.style.fontSize = computedStyle.fontSize;
            div.style.fontFamily = computedStyle.fontFamily;
            div.style.lineHeight = computedStyle.lineHeight;
            div.style.color = computedStyle.color;
            // Ensure background color is white if transparent, otherwise keep original
            div.style.backgroundColor = computedStyle.backgroundColor === 'rgba(0, 0, 0, 0)' || computedStyle.backgroundColor === 'transparent' ? 'white' : computedStyle.backgroundColor;
            div.style.display = 'flex'; // Use flex to better control text alignment
            div.style.alignItems = computedStyle.alignItems === 'normal' ? 'center' : computedStyle.alignItems; // Default to center if normal
            div.style.boxSizing = 'border-box'; // Important for consistent sizing
            input.parentNode?.replaceChild(div, input);
        });
        
        // Replace textareas with divs, ensuring full content is visible
        const clonedTextareas = Array.from(elementToProcess.querySelectorAll('textarea')) as HTMLTextAreaElement[];
        clonedTextareas.forEach((textarea) => {
            const div = documentClone.createElement('div');
            div.textContent = textarea.value; // Use textContent for multi-line
            div.style.whiteSpace = 'pre-wrap'; // Preserve line breaks and spaces
            const computedStyle = window.getComputedStyle(textarea);
            div.style.cssText = textarea.style.cssText; // Copy inline styles
            div.style.width = computedStyle.width;
            // Set height based on scrollHeight to capture all content, or min-height from computed
            div.style.minHeight = computedStyle.height; 
            div.style.height = textarea.scrollHeight > parseFloat(computedStyle.height) ? `${textarea.scrollHeight}px` : computedStyle.height;
            div.style.padding = computedStyle.padding;
            div.style.margin = computedStyle.margin; // Added margin
            div.style.border = computedStyle.border;
            div.style.fontSize = computedStyle.fontSize;
            div.style.fontFamily = computedStyle.fontFamily;
            div.style.lineHeight = computedStyle.lineHeight;
            div.style.color = computedStyle.color;
            div.style.backgroundColor = computedStyle.backgroundColor === 'rgba(0, 0, 0, 0)' || computedStyle.backgroundColor === 'transparent' ? 'white' : computedStyle.backgroundColor;
            div.style.boxSizing = 'border-box';
            textarea.parentNode?.replaceChild(div, textarea);
        });

        // Ensure checkboxes are visually distinct
        const clonedCheckboxes = Array.from(elementToProcess.querySelectorAll('input[type="checkbox"]')) as HTMLInputElement[];
        clonedCheckboxes.forEach((checkbox) => {
            checkbox.style.setProperty('appearance', 'none', 'important');
            checkbox.style.setProperty('-webkit-appearance', 'none', 'important');
            checkbox.style.setProperty('width', '10px', 'important');
            checkbox.style.setProperty('height', '10px', 'important');
            checkbox.style.setProperty('border', '1px solid #333', 'important');
            checkbox.style.setProperty('background-color', checkbox.checked ? '#333' : 'white', 'important');
            checkbox.style.setProperty('margin', '2px', 'important'); // Consistent margin
            checkbox.style.setProperty('vertical-align', 'middle', 'important');
        });
      };

      // 1. Render Header (e.g., CardHeader) separately
      // console.log("handleDownloadPdf: Rendering header canvas...");
      const headerCanvas = await html2canvas(headerElement, {
        scale: 2, useCORS: true, allowTaint: false, backgroundColor: '#ffffff', logging: false,
        onclone: (doc) => onCloneDocumentSetup(doc, 'acta-form-header')
      });
      const headerImgData = headerCanvas.toDataURL('image/png', 1.0);
      // console.log("handleDownloadPdf: Header canvas rendered.");
      
      const pdf = new jsPDF('p', 'mm', 'legal'); // Changed to 'legal' for Oficio size
      const pdfPageWidth = pdf.internal.pageSize.getWidth();
      const pdfPageHeight = pdf.internal.pageSize.getHeight();

      const headerImgProps = pdf.getImageProperties(headerImgData);
      const headerPdfRenderHeight = (headerImgProps.height * pdfPageWidth) / headerImgProps.width;

      // 2. Render the ENTIRE form card (which includes its own header visually)
      // console.log("handleDownloadPdf: Rendering full card canvas...");
      const fullCardCanvas = await html2canvas(formCardElement, { // This canvas contains the header + content
        scale: 2, useCORS: true, allowTaint: false, backgroundColor: '#ffffff', logging: false,
        onclone: (doc) => onCloneDocumentSetup(doc, 'acta-form-card')
      });
      // console.log("handleDownloadPdf: Full card canvas rendered.");
      // const mainImgData = fullCardCanvas.toDataURL('image/png', 1.0); // Not directly used for adding to PDF as whole
      const fullCardImgProps = pdf.getImageProperties(fullCardCanvas); // Get properties of the full card image
      
      // Calculate the height of the header *within the fullCardCanvas* in source pixels.
      // This is crucial for correctly offsetting the content slices.
      // We use headerImgProps.height from the separately rendered header canvas, assuming it's dimensionally equivalent
      // to the header portion within the fullCardCanvas when rendered by html2canvas at the same scale.
      const headerHeightInFullCardCanvas_px = headerImgProps.height; 

      // The Y position (in pixels on fullCardCanvas) where the actual content (below the header) begins.
      const contentStartYInFullCardCanvas_px = headerHeightInFullCardCanvas_px;
      
      // The total height of the content part of the fullCardCanvas in source pixels.
      const contentHeightInFullCardCanvas_px = fullCardImgProps.height - contentStartYInFullCardCanvas_px;

      // Convert this content height to PDF units to determine total PDF height needed for content.
      const totalContentHeightInPdfUnits = (contentHeightInFullCardCanvas_px * pdfPageWidth) / fullCardImgProps.width;
      
      const BOTTOM_MARGIN_MM = 20; // 2 cm bottom margin
      let renderedContentHeightInPdfUnits = 0; // Tracks how much of the content (from fullCardCanvas, excluding its header) has been rendered to PDF.
      let pageCount = 0;

      // console.log(`PDF Page: ${pdfPageWidth}mm x ${pdfPageHeight}mm. Header PDF Height: ${headerPdfRenderHeight}mm. Bottom Margin: ${BOTTOM_MARGIN_MM}mm`);
      // console.log(`FullCardCanvas: ${fullCardImgProps.width}px x ${fullCardImgProps.height}px`);
      // console.log(`HeaderInFullCard_px: ${headerHeightInFullCardCanvas_px}px. ContentStartInFullCard_px: ${contentStartYInFullCardCanvas_px}px. ContentHeightInFullCard_px: ${contentHeightInFullCardCanvas_px}px`);
      // console.log(`TotalContentHeightInPdfUnits: ${totalContentHeightInPdfUnits}mm`);

      while (renderedContentHeightInPdfUnits < totalContentHeightInPdfUnits) {
        pageCount++;
        if (pageCount > 1) {
          pdf.addPage();
        }
        // console.log(`Processing PDF Page ${pageCount}`);

        // Add the separately rendered header to the top of the current PDF page
        pdf.addImage(headerImgData, 'PNG', 0, 0, pdfPageWidth, headerPdfRenderHeight, undefined, 'FAST');
        // console.log(`Page ${pageCount}: Added header image. Height: ${headerPdfRenderHeight}mm`);

        const mainContentRenderStartYonPdfPage = headerPdfRenderHeight; // Y where content starts on PDF page
        const availableHeightForContentOnPdfPage = pdfPageHeight - mainContentRenderStartYonPdfPage - BOTTOM_MARGIN_MM;
        // console.log(`Page ${pageCount}: Available height for content: ${availableHeightForContentOnPdfPage}mm (Total: ${pdfPageHeight} - Header: ${headerPdfRenderHeight} - Margin: ${BOTTOM_MARGIN_MM})`);

        if (availableHeightForContentOnPdfPage <= 0) {
          console.warn("Not enough space for content after header and margins on page", pageCount);
          break; 
        }

        // Determine how much of the *remaining unrendered content* from fullCardCanvas can fit on this PDF page.
        const remainingContentToRender_pdfUnits = totalContentHeightInPdfUnits - renderedContentHeightInPdfUnits;
        const sliceHeightForThisPage_pdfUnits = Math.min(
          availableHeightForContentOnPdfPage,
          remainingContentToRender_pdfUnits
        );
        
        // Convert this PDF slice height back to source canvas (fullCardCanvas's content portion) pixel height for slicing.
        const sliceHeightForThisPage_px = (sliceHeightForThisPage_pdfUnits / totalContentHeightInPdfUnits) * contentHeightInFullCardCanvas_px;
        
        // Determine the srcY for slicing from fullCardCanvas. This needs to be offset by contentStartYInFullCardCanvas_px
        // (to skip the header in fullCardCanvas) and also account for how much content has already been rendered from the content portion.
        const alreadyRenderedContentPortion_px = (renderedContentHeightInPdfUnits / totalContentHeightInPdfUnits) * contentHeightInFullCardCanvas_px;
        const srcY_px = contentStartYInFullCardCanvas_px + alreadyRenderedContentPortion_px;
        
        // console.log(`Page ${pageCount}: Slice to draw: ${sliceHeightForThisPage_pdfUnits}mm PDF units / ${sliceHeightForThisPage_px}px source units.`);
        // console.log(`Page ${pageCount}: Source Y on fullCardCanvas: ${srcY_px}px (ContentStart: ${contentStartYInFullCardCanvas_px} + AlreadyRenderedContent: ${alreadyRenderedContentPortion_px})`);


        if (sliceHeightForThisPage_px <= 0) {
            // console.log(`Page ${pageCount}: Slice height is zero or negative, breaking loop.`);
            break;
        }

        const tempSliceCanvas = document.createElement('canvas');
        tempSliceCanvas.width = fullCardImgProps.width; // Use width of fullCardCanvas
        tempSliceCanvas.height = Math.max(1, sliceHeightForThisPage_px); // Ensure height is at least 1px
        const sliceCtx = tempSliceCanvas.getContext('2d');

        if (sliceCtx) {
          sliceCtx.drawImage(
            fullCardCanvas, // Source is the full card image
            0, srcY_px, // sx, sy (sy is offset to start drawing from content part)
            fullCardImgProps.width, sliceHeightForThisPage_px, // sWidth, sHeight (slice from content part)
            0, 0, // dx, dy (on tempSliceCanvas)
            fullCardImgProps.width, sliceHeightForThisPage_px // dWidth, dHeight (on tempSliceCanvas)
          );
          const pageSliceImgData = tempSliceCanvas.toDataURL('image/png', 1.0);
          
          pdf.addImage(
            pageSliceImgData, 
            'PNG', 
            0, mainContentRenderStartYonPdfPage, // X, Y on PDF page (below header)
            pdfPageWidth, sliceHeightForThisPage_pdfUnits, // width, height on PDF page
            undefined, 
            'FAST'
          );
          // console.log(`Page ${pageCount}: Added content slice to PDF at Y=${mainContentRenderStartYonPdfPage}mm. Height: ${sliceHeightForThisPage_pdfUnits}mm`);
          renderedContentHeightInPdfUnits += sliceHeightForThisPage_pdfUnits;
          // console.log(`Page ${pageCount}: Total rendered content height (PDF units): ${renderedContentHeightInPdfUnits}mm / ${totalContentHeightInPdfUnits}mm`);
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
        // Restore original textarea heights
        originalTextareaHeights.forEach(({el, height}) => {
            el.style.height = height; 
        });
        setIsDownloadingPdf(false);
    }
  };

  const initialDataWithDateConversion = {
    ...acta,
    // Ensure date fields are correctly formatted if they come from Firestore Timestamps
    // This is typically handled by getActa, but double-check if issues persist with dates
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
        The ActaForm is rendered with readOnly={true}. 
        The `initialData` should contain all necessary data for display.
        The `id="acta-form-card"` on the Card within ActaForm is crucial for PDF generation.
        The `id="acta-form-header"` on the CardHeader within ActaForm is also crucial.
      */}
      <ActaForm initialData={initialDataWithDateConversion} readOnly={true} />
    </div>
  );
}

