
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

        element.style.visibility = 'hidden';
        element.style.display = ''; // Ensure display is not 'none'
        element.style.height = 'auto'; 
        element.style.overflowY = 'hidden'; // Prevent scrollbars from affecting scrollHeight

        let newHeight = element.scrollHeight;
        
        element.style.height = `${Math.max(30, newHeight)}px`;
        
        element.style.visibility = originalVisibility;
        element.style.display = originalDisplay;
        element.style.overflowY = 'visible'; // Or 'hidden' depending on desired final state for print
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
    
    // Ensure all textareas in the live form are expanded before cloning
    // This is less critical now with onclone handling, but good for consistency
    const textareasInOriginalForm = formElement.querySelectorAll('textarea');
    textareasInOriginalForm.forEach(ta => autoGrowSpecificTextarea(ta as HTMLTextAreaElement));
    
    // Give browser time to apply auto-growth if any visual change is expected prior to clone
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
                // Make sure no parent element is unexpectedly clipping content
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
                        clonedEl.disabled = false; 
                        clonedEl.style.visibility = 'visible';
                        clonedEl.style.opacity = '1'; 
                        clonedEl.style.setProperty('color', 'black', 'important');
                        clonedEl.style.backgroundColor = 'white';
                        clonedEl.style.border = '1px solid #cccccc';
                        clonedEl.style.setProperty('-webkit-text-fill-color', 'black', 'important');


                        if (clonedEl.tagName === 'TEXTAREA') {
                            clonedEl.value = originalEl.value;
                            clonedEl.textContent = originalEl.value; 
                            (clonedEl as HTMLTextAreaElement).placeholder = '';
                            autoGrowSpecificTextarea(clonedEl as HTMLTextAreaElement);
                        } else if (clonedEl.tagName === 'INPUT') {
                            clonedEl.value = originalEl.value;
                            clonedEl.setAttribute('value', originalEl.value); 
                            (clonedEl as HTMLInputElement).placeholder = ''; 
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
    

