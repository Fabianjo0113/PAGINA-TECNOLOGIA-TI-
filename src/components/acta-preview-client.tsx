
"use client";

import type { ActaData } from '@/lib/schema';
import { ActaForm } from '@/components/acta-form';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Download, Loader2 } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { useToast } from "@/hooks/use-toast";


interface ActaPreviewClientProps {
  acta: ActaData & { id: string };
}

export default function ActaPreviewClient({ acta }: ActaPreviewClientProps) {
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);
  const { toast } = useToast();

  const autoGrowSpecificTextarea = (element: HTMLTextAreaElement | null) => {
    if (element) {
      element.style.overflowY = 'hidden'; 
      element.style.height = 'auto'; 
      let newHeight = element.scrollHeight;
      element.style.height = `${Math.max(30, newHeight)}px`; 
      element.style.overflowY = 'visible'; 
      element.style.visibility = 'visible';
    }
  };

  const handleDownloadPdf = async () => {
    const formElement = document.getElementById('acta-form-card');
    if (!formElement) {
      console.error('Elemento del formulario (acta-form-card) no encontrado para la generación de PDF.');
      toast({
        title: "Error de PDF",
        description: "No se pudo encontrar el contenido del acta para generar el PDF.",
        variant: "destructive",
      });
      return;
    }

    setIsDownloadingPdf(true);
    
    // Brief pause to allow any pending DOM updates, especially for textarea auto-growth.
    await new Promise(resolve => setTimeout(resolve, 500)); 

    const originalBodyBackgroundColor = document.body.style.backgroundColor;
    document.body.style.backgroundColor = 'white'; 

    try {
      const canvas = await html2canvas(formElement, {
        scale: 2, 
        useCORS: true, 
        logging: false, 
        backgroundColor: '#ffffff', 
        scrollY: -window.scrollY, 
        windowWidth: formElement.scrollWidth,
        windowHeight: formElement.scrollHeight,
        onclone: (documentClone) => {
            const clonedFormElement = documentClone.getElementById('acta-form-card');
            if (clonedFormElement) {
                // Ensure parent elements of the cloned form are visible and not clipping
                let parent: HTMLElement | null = clonedFormElement;
                while(parent) {
                    parent.style.overflow = 'visible';
                    if(parent.parentElement === documentClone.body) break;
                    parent = parent.parentElement;
                }
                clonedFormElement.style.overflow = 'visible';

                // Handle regular inputs and textareas
                const clonedInputsAndTextareas = clonedFormElement.querySelectorAll('input:not([type="checkbox"]):not([type="radio"]), textarea');
                clonedInputsAndTextareas.forEach(clonedElUntyped => {
                    const clonedEl = clonedElUntyped as HTMLInputElement | HTMLTextAreaElement;
                    const originalEl = document.getElementById(clonedEl.id) as HTMLInputElement | HTMLTextAreaElement | null;
                    if (originalEl) {
                        clonedEl.disabled = false; 
                        clonedEl.style.opacity = '1'; // Force opacity
                        clonedEl.style.color = 'black'; // Force text color

                        if (clonedEl.tagName === 'TEXTAREA') {
                            clonedEl.value = originalEl.value;
                            clonedEl.textContent = originalEl.value;
                            autoGrowSpecificTextarea(clonedEl as HTMLTextAreaElement);
                        } else if (clonedEl.tagName === 'INPUT') {
                            clonedEl.value = originalEl.value;
                            clonedEl.setAttribute('value', originalEl.value);
                        }
                        // console.log(`onclone (input/textarea): Synced ${clonedEl.id}. Original value: "${originalEl.value}", Cloned value: "${clonedEl.value}", Cloned attribute value: "${clonedEl.getAttribute('value')}"`);
                    } else {
                        // console.warn(`onclone (input/textarea): Original element for ID '${clonedEl.id}' not found.`);
                    }
                });

                // Handle checkboxes
                const clonedCheckboxes = clonedFormElement.querySelectorAll('input[type="checkbox"]');
                clonedCheckboxes.forEach(clonedCheckboxUntyped => {
                    const clonedCheckbox = clonedCheckboxUntyped as HTMLInputElement;
                    const originalCheckbox = document.getElementById(clonedCheckbox.id) as HTMLInputElement | null;
                    if (originalCheckbox) {
                        clonedCheckbox.disabled = false; 
                        clonedCheckbox.style.opacity = '1'; // Ensure checkbox itself is opaque
                        clonedCheckbox.checked = originalCheckbox.checked;
                        if (originalCheckbox.checked) {
                            clonedCheckbox.setAttribute('checked', 'checked');
                        } else {
                            clonedCheckbox.removeAttribute('checked');
                        }
                        // console.log(`onclone (checkbox): Synced ${clonedCheckbox.id}. Original checked: ${originalCheckbox.checked}, Cloned checked: ${clonedCheckbox.checked}, Cloned attribute: ${clonedCheckbox.hasAttribute('checked')}`);
                    } else {
                        // console.warn(`onclone (checkbox): Original checkbox for ID '${clonedCheckbox.id}' not found.`);
                    }
                });
                
                const clonedComponentesSection = documentClone.getElementById('componentes-section');
                if (clonedComponentesSection) {
                    clonedComponentesSection.style.display = 'inline-block'; 
                    clonedComponentesSection.style.width = '100%'; 
                    clonedComponentesSection.style.overflow = 'visible'; 
                }
            } else {
                 // console.error("onclone: Cloned form element 'acta-form-card' not found in document clone.");
            }
        }
      });

      document.body.style.backgroundColor = originalBodyBackgroundColor;

      const imgData = canvas.toDataURL('image/png');
      
      const pdf = new jsPDF({
        orientation: 'p', 
        unit: 'mm',
        format: 'letter', 
      });

      const pdfPageWidth = pdf.internal.pageSize.getWidth();
      const pdfPageHeight = pdf.internal.pageSize.getHeight();
      
      const canvasActualWidth = canvas.width;
      const canvasActualHeight = canvas.height;
      
      const canvasAspectRatio = canvasActualWidth / canvasActualHeight;

      const margin = 10; // 1 cm margin
      
      const imageWidthInPdf = pdfPageWidth - (2 * margin);
      const totalImageHeightInPdf = imageWidthInPdf / canvasAspectRatio;

      // Calculate available height for content on one PDF page
      const pageContentHeight = pdfPageHeight - (2 * margin);

      // Calculate number of pages needed
      let numPages = Math.ceil(totalImageHeightInPdf / pageContentHeight);
      if (numPages <= 0) { // Ensure at least one page
        numPages = 1; 
      }
      
      // Add image to PDF, splitting across pages if necessary
      for (let i = 0; i < numPages; i++) {
        if (i > 0) {
          pdf.addPage();
        }
        // Calculate the y position of the current part of the image on the PDF page
        // This is negative because we're "pulling" the tall image upwards for each new page
        const yPositionOfImageOnPdfPage = margin - (i * pageContentHeight);
        
        pdf.addImage(
          imgData,
          'PNG',
          margin,                 // x position on PDF page
          yPositionOfImageOnPdfPage, // y position on PDF page (adjusted for current page)
          imageWidthInPdf,        // width of image on PDF page
          totalImageHeightInPdf   // total height of the *entire* image
        );
      }
      
      pdf.save(`acta-${acta.consecutivo || acta.id}.pdf`);

      toast({
        title: "PDF Generado",
        description: `El acta ${acta.consecutivo || acta.id} se está descargando.`,
      });

    } catch (error) {
      console.error('Error al generar PDF:', error);
      toast({
        title: "Error al generar PDF",
        description: error instanceof Error ? error.message : "Ocurrió un error inesperado.",
        variant: "destructive",
      });
    } finally {
      setIsDownloadingPdf(false);
    }
  };

  const initialDataWithDateConversion = {
    ...acta,
    // Convert Timestamp to Date for date fields if necessary,
    // assuming ActaForm expects Date objects for any date inputs.
    // fechaCreacion is already a Date object from getActa.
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
      {/* ActaForm is rendered in readOnly mode, using initialData */}
      <ActaForm initialData={initialDataWithDateConversion} readOnly={true} />
    </div>
  );
}
    

