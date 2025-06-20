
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

  const autoGrowSpecificTextarea = (textarea: HTMLTextAreaElement, documentCloneContext: Document) => {
      // Temporarily append to the clone's body to calculate scrollHeight if not already part of it
      let wasDetached = false;
      if (!textarea.parentNode) {
          documentCloneContext.body.appendChild(textarea);
          wasDetached = true;
      }
      textarea.style.height = 'auto';
      textarea.style.overflow = 'hidden'; // Ensure overflow is hidden to calculate scrollHeight correctly
      textarea.style.minHeight = '30px'; // Consistent with print styles
      
      // Calculate scrollHeight. Content might need to be explicitly set if not already done.
      const scrollHeight = textarea.scrollHeight;
      textarea.style.height = `${scrollHeight}px`;
      
      if (wasDetached) {
          textarea.remove(); // Clean up if it was temporarily appended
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
    
    // Ensure all original textareas are expanded before cloning
    const originalTextareas = formElement.querySelectorAll('textarea');
    originalTextareas.forEach(ta => {
        ta.style.height = 'auto';
        ta.style.height = `${ta.scrollHeight}px`;
        ta.style.overflow = 'hidden'; // Important for html2canvas
    });
    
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

                const clonedInputsAndTextareas = clonedFormElement.querySelectorAll('input:not([type="checkbox"]):not([type="radio"]), textarea');
                clonedInputsAndTextareas.forEach(clonedElUntyped => {
                    const clonedEl = clonedElUntyped as HTMLInputElement | HTMLTextAreaElement;
                    const originalEl = document.getElementById(clonedEl.id) as HTMLInputElement | HTMLTextAreaElement | null;
                    
                    if (originalEl) {
                        const value = originalEl.value;
                        const replacementDiv = documentClone.createElement('div');
                        replacementDiv.textContent = value || ''; 
                        
                        const computedStyle = window.getComputedStyle(originalEl);
                        replacementDiv.style.width = computedStyle.width;
                        replacementDiv.style.minHeight = computedStyle.minHeight;
                        replacementDiv.style.padding = computedStyle.padding;
                        replacementDiv.style.margin = computedStyle.margin;
                        replacementDiv.style.border = computedStyle.borderWidth && parseFloat(computedStyle.borderWidth) > 0 ? computedStyle.border : '1px solid #ccc';
                        replacementDiv.style.fontSize = '8pt'; 
                        replacementDiv.style.fontFamily = 'Arial, Helvetica, sans-serif'; 
                        replacementDiv.style.color = 'black'; 
                        replacementDiv.style.backgroundColor = 'white'; 
                        replacementDiv.style.setProperty('color', 'black', 'important');
                        replacementDiv.style.setProperty('-webkit-text-fill-color', 'black', 'important');
                        replacementDiv.style.opacity = '1';
                        replacementDiv.style.visibility = 'visible';

                        replacementDiv.style.display = 'flex'; 
                        replacementDiv.style.alignItems = 'center'; 
                        replacementDiv.style.boxSizing = 'border-box'; 
                        replacementDiv.style.lineHeight = '1.2';
                        replacementDiv.style.borderRadius = computedStyle.borderRadius;

                        if (clonedEl.tagName === 'TEXTAREA') {
                            replacementDiv.style.whiteSpace = 'pre-wrap'; 
                            replacementDiv.style.wordBreak = 'break-word'; 
                            replacementDiv.style.alignItems = 'flex-start'; 
                            autoGrowSpecificTextarea(clonedEl as HTMLTextAreaElement, documentClone);
                            replacementDiv.style.height = clonedEl.style.height; // Use the auto-grown height
                        } else { 
                           replacementDiv.style.overflow = 'hidden';
                           replacementDiv.style.textOverflow = 'clip'; 
                           replacementDiv.style.height = computedStyle.height;
                        }
                        
                        if (clonedEl.parentNode) {
                            clonedEl.parentNode.replaceChild(replacementDiv, clonedEl);
                        }
                    }
                });

                const clonedCheckboxes = clonedFormElement.querySelectorAll('input[type="checkbox"]');
                clonedCheckboxes.forEach(clonedCheckboxUntyped => {
                    const clonedCheckbox = clonedCheckboxUntyped as HTMLInputElement;
                    const originalCheckbox = document.getElementById(clonedCheckbox.id) as HTMLInputElement | null;
                    if (originalCheckbox) {
                        clonedCheckbox.checked = originalCheckbox.checked;
                        clonedCheckbox.style.opacity = '1';
                        clonedCheckbox.style.visibility = 'visible';
                        clonedCheckbox.style.border = '1px solid #333'; 
                        
                        if (originalCheckbox.checked) {
                            clonedCheckbox.setAttribute('checked', 'checked');
                            clonedCheckbox.style.backgroundColor = '#333'; 
                        } else {
                            clonedCheckbox.removeAttribute('checked');
                            clonedCheckbox.style.backgroundColor = 'white';
                        }
                    }
                });
                
                const clonedComponentesSection = documentClone.getElementById('componentes-section');
                if (clonedComponentesSection) {
                    clonedComponentesSection.style.display = 'block'; // Changed to block for natural flow
                    clonedComponentesSection.style.width = '100%'; 
                    clonedComponentesSection.style.overflow = 'visible'; 
                }

                // Explicitly style the "Componentes" title in the clone
                const clonedComponentesTitle = documentClone.getElementById('componentes-title') as HTMLElement | null;
                if (clonedComponentesTitle) {
                    clonedComponentesTitle.style.display = 'block';
                    clonedComponentesTitle.style.color = 'black';
                    clonedComponentesTitle.style.setProperty('color', 'black', 'important');
                    clonedComponentesTitle.style.setProperty('-webkit-text-fill-color', 'black', 'important');
                    clonedComponentesTitle.style.opacity = '1';
                    clonedComponentesTitle.style.visibility = 'visible';
                    clonedComponentesTitle.style.backgroundColor = '#E5E7EB'; // bg-gray-200
                    clonedComponentesTitle.style.fontSize = '10pt'; 
                    clonedComponentesTitle.style.fontWeight = '600'; // semibold
                    clonedComponentesTitle.style.textAlign = 'center';
                    clonedComponentesTitle.style.padding = '6px'; // p-1.5
                    clonedComponentesTitle.style.marginBottom = '8px'; // mb-2
                    clonedComponentesTitle.style.borderRadius = '0.125rem'; // rounded-sm
                } else {
                    // console.warn('Cloned Componentes title (id="componentes-title") not found.');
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
    


    
