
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
        const originalVisibility = element.style.visibility;
        const originalDisplay = element.style.display;

        // Ensure element is visible and display is not 'none' for scrollHeight calculation
        element.style.visibility = 'hidden'; // Keep it hidden to avoid flicker
        element.style.display = ''; // Remove 'none' if present

        element.style.height = 'auto'; // Reset height to recalculate
        element.style.overflowY = 'hidden'; // Prevent scrollbars from affecting scrollHeight

        let newHeight = element.scrollHeight;
        
        // Apply the new height, ensuring a minimum height if desired (e.g., 30px)
        element.style.height = `${Math.max(30, newHeight)}px`; // Example min-height
        
        // Restore original properties
        element.style.visibility = originalVisibility;
        element.style.display = originalDisplay;
        element.style.overflowY = 'visible'; // Or 'hidden' or original value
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
    
    const textareasInOriginalForm = formElement.querySelectorAll('textarea');
    textareasInOriginalForm.forEach(ta => autoGrowSpecificTextarea(ta as HTMLTextAreaElement));
    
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
                let parent: HTMLElement | null = clonedFormElement;
                while(parent && parent !== documentClone.body) {
                    parent.style.overflow = 'visible';
                    parent = parent.parentElement;
                }
                if (documentClone.body) {
                    documentClone.body.style.overflow = 'visible';
                }
                clonedFormElement.style.overflow = 'visible';

                // Handle regular inputs and textareas
                const clonedInputsAndTextareas = clonedFormElement.querySelectorAll('input:not([type="checkbox"]):not([type="radio"]), textarea');
                clonedInputsAndTextareas.forEach(clonedElUntyped => {
                    const clonedEl = clonedElUntyped as HTMLInputElement | HTMLTextAreaElement;
                    const originalEl = document.getElementById(clonedEl.id) as HTMLInputElement | HTMLTextAreaElement | null;
                    
                    if (originalEl) {
                        clonedEl.disabled = false; // Ensure not disabled for rendering
                        clonedEl.style.visibility = 'visible';
                        clonedEl.style.opacity = '1';
                        clonedEl.style.setProperty('color', 'black', 'important');
                        clonedEl.style.setProperty('-webkit-text-fill-color', 'black', 'important'); // For WebKit
                        clonedEl.style.backgroundColor = 'white'; // Ensure background doesn't hide text
                        clonedEl.style.border = '1px solid #cccccc'; // Ensure border is visible
                        clonedEl.style.fontFamily = 'Arial, Helvetica, sans-serif'; // Use a generic font
                        clonedEl.style.fontSize = '12px'; // Use an explicit font size, text-xs is 12px

                        if (clonedEl.tagName === 'TEXTAREA') {
                            const originalTextarea = originalEl as HTMLTextAreaElement;
                            clonedEl.value = originalTextarea.value;
                            clonedEl.textContent = originalTextarea.value; // Important for textareas
                            (clonedEl as HTMLTextAreaElement).placeholder = ''; // Clear placeholder

                            // Auto-grow logic for cloned textarea
                            clonedEl.style.overflowY = 'hidden'; // Temporarily for scrollHeight calc
                            clonedEl.style.height = 'auto';
                            clonedEl.style.height = `${Math.max(30, clonedEl.scrollHeight)}px`;
                            clonedEl.style.overflowY = 'visible';

                        } else if (clonedEl.tagName === 'INPUT') {
                            const originalInput = originalEl as HTMLInputElement;
                            clonedEl.value = originalInput.value;
                            clonedEl.setAttribute('value', originalInput.value); // Set attribute too
                            (clonedEl as HTMLInputElement).placeholder = ''; // Clear placeholder
                        }
                    }
                });

                // Handle checkboxes
                const clonedCheckboxes = clonedFormElement.querySelectorAll('input[type="checkbox"]');
                clonedCheckboxes.forEach(clonedCheckboxUntyped => {
                    const clonedCheckbox = clonedCheckboxUntyped as HTMLInputElement;
                    const originalCheckbox = document.getElementById(clonedCheckbox.id) as HTMLInputElement | null;
                    if (originalCheckbox) {
                        clonedCheckbox.disabled = false; 
                        clonedCheckbox.style.visibility = 'visible';
                        clonedCheckbox.style.opacity = '1';
                        clonedCheckbox.checked = originalCheckbox.checked;
                        if (originalCheckbox.checked) {
                            clonedCheckbox.setAttribute('checked', 'checked');
                        } else {
                            clonedCheckbox.removeAttribute('checked');
                        }
                    }
                });
                
                const clonedComponentesSection = documentClone.getElementById('componentes-section');
                if (clonedComponentesSection) {
                    clonedComponentesSection.style.display = 'inline-block'; 
                    clonedComponentesSection.style.width = '100%'; 
                    clonedComponentesSection.style.overflow = 'visible'; 
                }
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

      const pageContentHeight = pdfPageHeight - (2 * margin);
      let numPages = Math.ceil(totalImageHeightInPdf / pageContentHeight);
      if (numPages <= 0) { 
        numPages = 1; 
      }
      
      for (let i = 0; i < numPages; i++) {
        if (i > 0) {
          pdf.addPage();
        }
        const yPositionOfImageOnPdfPage = margin - (i * pageContentHeight);
        
        pdf.addImage(
          imgData,
          'PNG',
          margin,                 
          yPositionOfImageOnPdfPage, 
          imageWidthInPdf,        
          totalImageHeightInPdf   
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
      <ActaForm initialData={initialDataWithDateConversion} readOnly={true} />
    </div>
  );
}
    
