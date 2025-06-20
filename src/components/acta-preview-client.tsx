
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
                // Ensure visibility of the form and its parents in the clone
                let parent: HTMLElement | null = clonedFormElement;
                while(parent && parent !== documentClone.body) {
                    parent.style.overflow = 'visible';
                    parent = parent.parentElement;
                }
                if (documentClone.body) {
                    documentClone.body.style.overflow = 'visible';
                }
                clonedFormElement.style.overflow = 'visible';

                // Replace text inputs and textareas with styled divs containing their values
                const clonedTextInputsAndTextareas = clonedFormElement.querySelectorAll('input:not([type="checkbox"]):not([type="radio"]), textarea');
                clonedTextInputsAndTextareas.forEach(clonedElUntyped => {
                    const clonedEl = clonedElUntyped as HTMLInputElement | HTMLTextAreaElement;
                    const originalEl = document.getElementById(clonedEl.id) as HTMLInputElement | HTMLTextAreaElement | null;
                    
                    if (originalEl) {
                        const value = originalEl.value;
                        const replacementDiv = documentClone.createElement('div');
                        replacementDiv.textContent = value || ''; // Ensure textContent is at least an empty string

                        // Apply styles to make the div look like the input/textarea
                        const computedStyle = window.getComputedStyle(originalEl);
                        
                        replacementDiv.style.width = computedStyle.width;
                        replacementDiv.style.height = computedStyle.height; // Use height, or min-height if textareas expand
                        replacementDiv.style.minHeight = computedStyle.minHeight; 
                        replacementDiv.style.padding = computedStyle.padding;
                        replacementDiv.style.margin = computedStyle.margin;
                        replacementDiv.style.border = computedStyle.borderWidth ? computedStyle.border : '1px solid #ccc';
                        replacementDiv.style.fontSize = computedStyle.fontSize || '12px';
                        replacementDiv.style.fontFamily = computedStyle.fontFamily || 'Arial, Helvetica, sans-serif';
                        replacementDiv.style.color = 'black'; // Explicitly set text color to black
                        replacementDiv.style.backgroundColor = 'white'; // Explicitly set background
                        replacementDiv.style.display = 'flex'; // Helps with vertical alignment of text
                        replacementDiv.style.alignItems = 'center'; // Vertical alignment
                        replacementDiv.style.boxSizing = 'border-box'; // Crucial for width/padding calculations
                        replacementDiv.style.lineHeight = computedStyle.lineHeight || 'normal';
                        replacementDiv.style.borderRadius = computedStyle.borderRadius;
                        
                        if (clonedEl.tagName === 'TEXTAREA') {
                            replacementDiv.style.whiteSpace = 'pre-wrap'; // Preserve newlines and spaces
                            replacementDiv.style.wordBreak = 'break-word'; // Break long words
                            replacementDiv.style.alignItems = 'flex-start'; // Align text to top for textareas
                             // For textareas, ensure height accommodates content
                            replacementDiv.style.height = 'auto'; // Reset height
                            replacementDiv.textContent = value; // Recalculate scrollHeight with actual value
                            const scrollHeight = replacementDiv.scrollHeight; // This part is tricky as div is not in live DOM for scrollHeight
                            replacementDiv.style.height = `${Math.max(parseFloat(computedStyle.minHeight) || 30, scrollHeight)}px`;
                            // Fallback if scrollHeight calculation is difficult in cloned, detached element
                            if (value && value.split('\n').length > 1) { // Basic check for multi-line
                                replacementDiv.style.height = `${Math.max(parseFloat(computedStyle.minHeight) || 30, value.split('\n').length * (parseFloat(computedStyle.lineHeight) || 16))}px`;
                            }

                        } else { // Inputs
                           replacementDiv.style.overflow = 'hidden'; // Mimic input overflow
                           replacementDiv.style.textOverflow = 'clip'; // Mimic input text overflow
                        }
                        
                        if (clonedEl.parentNode) {
                            clonedEl.parentNode.replaceChild(replacementDiv, clonedEl);
                        }
                    }
                });

                // Handle checkboxes (existing strategy, ensure visibility)
                const clonedCheckboxes = clonedFormElement.querySelectorAll('input[type="checkbox"]');
                clonedCheckboxes.forEach(clonedCheckboxUntyped => {
                    const clonedCheckbox = clonedCheckboxUntyped as HTMLInputElement;
                    const originalCheckbox = document.getElementById(clonedCheckbox.id) as HTMLInputElement | null;
                    if (originalCheckbox) {
                        clonedCheckbox.checked = originalCheckbox.checked;
                        clonedCheckbox.style.opacity = '1';
                        clonedCheckbox.style.visibility = 'visible';
                        clonedCheckbox.style.border = '1px solid #333'; // Ensure border for print visibility
                        
                        if (originalCheckbox.checked) {
                            clonedCheckbox.setAttribute('checked', 'checked');
                            // Simple visual cue for checked state (optional, as browser might render it)
                            clonedCheckbox.style.backgroundColor = '#333'; 
                        } else {
                            clonedCheckbox.removeAttribute('checked');
                            clonedCheckbox.style.backgroundColor = 'white';
                        }
                    }
                });
                
                // Specific handling for 'componentes-section' to avoid page breaks if possible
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
    


    