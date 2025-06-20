
"use client";

import type { ActaData } from '@/lib/schema';
import { ActaForm } from '@/components/acta-form';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Download, Loader2 } from 'lucide-react';
import Link from 'next/link';
import { useState, useCallback } from 'react'; // Removed useRef
import { useToast } from "@/hooks/use-toast";
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';

interface ActaPreviewClientProps {
  acta: ActaData & { id: string };
}

export default function ActaPreviewClient({ acta }: ActaPreviewClientProps) {
  const { toast } = useToast();
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);
  // const formRef = useRef<HTMLDivElement>(null); // Removed formRef

  const waitForImagesToLoad = useCallback(async (element: HTMLElement): Promise<void> => {
    const images = Array.from(element.getElementsByTagName('img'));
    const imagePromises = images.map(img => {
      if (img.complete && img.naturalHeight !== 0) {
        return Promise.resolve();
      }
      return new Promise<void>((resolve) => {
        const handleLoad = () => {
          img.removeEventListener('load', handleLoad);
          img.removeEventListener('error', handleError);
          resolve();
        };
        const handleError = () => {
          console.warn(`Image failed to load (or was already processed): ${img.src}. PDF generation will continue.`);
          img.removeEventListener('load', handleLoad);
          img.removeEventListener('error', handleError);
          resolve(); 
        };
        img.addEventListener('load', handleLoad);
        img.addEventListener('error', handleError);
        // If image is already loaded (e.g. from cache) but load event was missed
        if (img.complete && img.naturalHeight !== 0) {
            handleLoad();
        }
      });
    });
  
    try {
        await Promise.all(imagePromises);
    } catch (e) {
        console.warn("Error during Promise.all for image loading, but continuing PDF generation:", e);
    }
  }, []);
  
  const handleDownloadPdf = async () => {
    const formCardElement = document.getElementById('acta-form-card'); // Changed to document.getElementById

    if (!formCardElement) {
      toast({
        title: "Error",
        description: "No se encontró el formulario para generar el PDF.",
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
      await waitForImagesToLoad(formCardElement);
      const canvas = await html2canvas(formCardElement, {
        scale: 2, 
        useCORS: true, 
        allowTaint: true, 
        backgroundColor: '#ffffff', 
        logging: true,
        onclone: (documentClone) => {
          const clonedFormElement = documentClone.getElementById('acta-form-card');
          if (!clonedFormElement) return;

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
            } else {
              checkbox.removeAttribute('checked');
            }
            // Add a visible mark for checked state if default rendering is poor
            if (checkbox.checked) {
                const checkmark = documentClone.createElement('span');
                checkmark.innerHTML = '&#10003;'; // Checkmark character
                checkmark.style.position = 'absolute';
                // Adjust style to position checkmark correctly over the checkbox area
                // This is a basic approach and might need refinement based on actual checkbox style
                const boxRect = checkbox.getBoundingClientRect();
                checkmark.style.left = `${checkbox.offsetLeft + boxRect.width / 4}px`;
                checkmark.style.top = `${checkbox.offsetTop + boxRect.height / 4}px`;
                checkmark.style.fontSize = '10px'; // smaller font for checkmark
                checkbox.parentNode?.appendChild(checkmark);
            }
          });
          
          const header = clonedFormElement.querySelector('.card-header') as HTMLElement;
          if (header) {
              header.style.backgroundColor = 'hsl(var(--background))'; 
              header.style.setProperty('-webkit-print-color-adjust', 'exact');
              header.style.setProperty('print-color-adjust', 'exact');
          }
          const sectionTitles = Array.from(clonedFormElement.querySelectorAll('.bg-gray-200')) as HTMLElement[];
          sectionTitles.forEach(st => {
              st.style.backgroundColor = '#E5E7EB'; 
              st.style.setProperty('-webkit-print-color-adjust', 'exact');
              st.style.setProperty('print-color-adjust', 'exact');
          });
           const footerText = clonedFormElement.querySelector('.text-blue-700') as HTMLElement;
           if(footerText) {
             footerText.style.color = '#1D4ED8'; 
           }
        },
      });
  
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('p', 'mm', 'a4');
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
  
      toast({
        title: "PDF Generado",
        description: `El PDF para el acta ${acta.consecutivo || acta.id} se ha descargado.`,
      });
    } catch (error) {
      console.error('Error al generar PDF con html2canvas:', error);
      toast({
        title: "Error de Generación de PDF",
        description: error instanceof Error ? error.message : "No se pudo generar el PDF.",
        variant: "destructive",
      });
    } finally {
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
    <div className="acta-preview-container"> {/* Removed ref={formRef} */}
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
