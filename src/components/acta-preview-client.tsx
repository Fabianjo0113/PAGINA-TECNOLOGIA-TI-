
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
      const originalStyleHeight = element.style.height;
      const originalOverflowY = element.style.overflowY;
      
      element.style.height = 'auto'; 
      element.style.overflowY = 'hidden'; 

      let newHeight = element.scrollHeight;
      
      element.style.height = originalStyleHeight;
      element.style.overflowY = originalOverflowY;

      element.style.height = `${Math.max(30, newHeight)}px`;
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
    
    // Store original disabled states
    const elementsToRestore: Array<{element: HTMLElement, originalDisabled?: boolean}> = [];
    const interactiveElements = formElement.querySelectorAll('input, textarea, select, button');
    interactiveElements.forEach(el => {
      const element = el as HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement | HTMLButtonElement;
      elementsToRestore.push({ element, originalDisabled: element.disabled });
      // Temporarily enable elements for html2canvas to capture values, especially from disabled fields
      // This is less critical now with the onclone approach, but doesn't hurt.
      element.disabled = false; 
    });
    
    // Ensure textareas are grown before capture
    const textareasInForm = formElement.querySelectorAll('textarea');
    textareasInForm.forEach(textarea => {
      autoGrowSpecificTextarea(textarea as HTMLTextAreaElement);
    });

    await new Promise(resolve => setTimeout(resolve, 500)); // Increased delay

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
                // Handle standard inputs and textareas
                const clonedInputsAndTextareas = clonedFormElement.querySelectorAll('input:not([type="checkbox"]):not([type="radio"]), textarea');
                clonedInputsAndTextareas.forEach(clonedEl => {
                    const originalEl = document.getElementById(clonedEl.id) as HTMLInputElement | HTMLTextAreaElement | null;
                    if (originalEl) {
                        (clonedEl as HTMLInputElement | HTMLTextAreaElement).value = originalEl.value;
                    }
                });

                // Handle checkboxes
                const clonedCheckboxes = clonedFormElement.querySelectorAll('input[type="checkbox"]');
                clonedCheckboxes.forEach(clonedCheckbox => {
                    const originalCheckbox = document.getElementById(clonedCheckbox.id) as HTMLInputElement | null;
                    if (originalCheckbox) {
                        (clonedCheckbox as HTMLInputElement).checked = originalCheckbox.checked;
                    }
                });
                
                // Handle radio buttons (if any, though not explicitly in current form)
                const clonedRadios = clonedFormElement.querySelectorAll('input[type="radio"]');
                clonedRadios.forEach(clonedRadio => {
                    const originalRadio = document.getElementById(clonedRadio.id) as HTMLInputElement | null;
                    if (originalRadio) {
                        (clonedRadio as HTMLInputElement).checked = originalRadio.checked;
                    }
                });

                // Handle select elements (if any)
                const clonedSelects = clonedFormElement.querySelectorAll('select');
                clonedSelects.forEach(clonedSelect => {
                    const originalSelect = document.getElementById(clonedSelect.id) as HTMLSelectElement | null;
                    if (originalSelect) {
                        (clonedSelect as HTMLSelectElement).value = originalSelect.value;
                    }
                });
                
                // Re-apply auto-grow to cloned textareas to ensure their height is based on their value
                const clonedTextareas = clonedFormElement.querySelectorAll('textarea');
                clonedTextareas.forEach(clonedTextarea => {
                    autoGrowSpecificTextarea(clonedTextarea as HTMLTextAreaElement);
                });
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

      const margin = 10; 
      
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
      // Restore original disabled state of form elements
      elementsToRestore.forEach(({element, originalDisabled}) => {
        if (originalDisabled !== undefined) {
          (element as HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement | HTMLButtonElement).disabled = originalDisabled;
        }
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
