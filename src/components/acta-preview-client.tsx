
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
      
      // Temporarily modify styles for accurate scrollHeight calculation
      element.style.height = 'auto'; // Allow it to shrink or grow
      element.style.overflowY = 'hidden'; // Prevent scrollbars from affecting scrollHeight

      let newHeight = element.scrollHeight;
      
      // Restore original styles before setting the new height
      element.style.height = originalStyleHeight;
      element.style.overflowY = originalOverflowY;

      // Set the new height, ensuring a minimum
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
    const elementsToRestore: Array<{element: HTMLElement, originalDisabled?: boolean, originalChecked?: boolean}> = [];

    try {
      // Temporarily modify form elements for html2canvas
      const interactiveElements = formElement.querySelectorAll('input, textarea, select, button');
      interactiveElements.forEach(el => {
        const element = el as HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement | HTMLButtonElement;
        elementsToRestore.push({ element, originalDisabled: element.disabled });
        element.disabled = false;

        // For checkboxes, ensure their visual state reflects 'checked' attribute for html2canvas
        if (element.tagName === 'INPUT' && (element as HTMLInputElement).type === 'checkbox') {
            const checkbox = element as HTMLInputElement;
            elementsToRestore[elementsToRestore.length-1].originalChecked = checkbox.checked; // Store current state if needed
            // html2canvas should pick up the visual state from ::before/::after or SVG if used by ShadCN
            // but if not, this could be a point of check. For now, just disabling is the main goal.
        }
      });
      
      const textareas = formElement.querySelectorAll('textarea');
      textareas.forEach(textarea => {
        autoGrowSpecificTextarea(textarea as HTMLTextAreaElement);
      });

      // Allow DOM to update with enabled fields and resized textareas
      await new Promise(resolve => setTimeout(resolve, 500)); 

      const originalBodyBackgroundColor = document.body.style.backgroundColor;
      document.body.style.backgroundColor = 'white'; // Ensure body bg is white for capture

      const canvas = await html2canvas(formElement, {
        scale: 2, 
        useCORS: true, 
        logging: false, 
        backgroundColor: '#ffffff', 
        scrollY: -window.scrollY, 
        windowWidth: formElement.scrollWidth,
        windowHeight: formElement.scrollHeight,
        onclone: (documentClone) => {
            // This onclone callback is powerful. We can make final adjustments to the cloned document
            // html2canvas uses before rendering it. This is often better than direct DOM manipulation.
            const clonedFormElement = documentClone.getElementById('acta-form-card');
            if (clonedFormElement) {
                const clonedInputs = clonedFormElement.querySelectorAll('input, textarea, select');
                clonedInputs.forEach(clonedEl => {
                    const originalEl = document.getElementById(clonedEl.id) as HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement | null;
                    if (originalEl) {
                        if ((clonedEl as HTMLInputElement | HTMLTextAreaElement).value !== undefined) {
                            (clonedEl as HTMLInputElement | HTMLTextAreaElement).value = originalEl.value;
                        }
                        if ((clonedEl as HTMLInputElement).checked !== undefined && (originalEl as HTMLInputElement).type === 'checkbox') {
                            (clonedEl as HTMLInputElement).checked = (originalEl as HTMLInputElement).checked;
                        }
                        // For select, ensure selected option is reflected
                        if (clonedEl.tagName === 'SELECT' && originalEl.tagName === 'SELECT') {
                           (clonedEl as HTMLSelectElement).value = (originalEl as HTMLSelectElement).value;
                        }
                    }
                });
                const clonedTextareas = clonedFormElement.querySelectorAll('textarea');
                clonedTextareas.forEach(clonedTextarea => {
                    const originalTextarea = document.getElementById(clonedTextarea.id) as HTMLTextAreaElement | null;
                    if(originalTextarea){
                        // Re-apply auto-grow to the cloned textarea to ensure its height is based on its value
                        clonedTextarea.style.height = 'auto';
                        clonedTextarea.style.height = `${Math.max(30, clonedTextarea.scrollHeight)}px`;
                    }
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

      const margin = 10; // 10mm = 1cm
      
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
      elementsToRestore.forEach(({element, originalDisabled, originalChecked}) => {
        if (originalDisabled !== undefined) {
          (element as HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement | HTMLButtonElement).disabled = originalDisabled;
        }
        if (originalChecked !== undefined && element.tagName === 'INPUT' && (element as HTMLInputElement).type === 'checkbox') {
           // (element as HTMLInputElement).checked = originalChecked; // Restore if needed, but usually not necessary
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

