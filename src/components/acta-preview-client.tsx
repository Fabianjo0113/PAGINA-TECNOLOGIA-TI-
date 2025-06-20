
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
      // Temporarily set overflow to hidden to accurately calculate scrollHeight
      const originalOverflowY = element.style.overflowY;
      element.style.overflowY = 'hidden';
      element.style.height = 'auto'; // Reset height to allow scrollHeight to be accurate
      
      let newHeight = element.scrollHeight;
      
      // Restore original overflow style
      element.style.overflowY = originalOverflowY;
      // Set the height. Use a minimum height if desired.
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
    
    // Ensure textareas are grown before capture
    const textareasInForm = formElement.querySelectorAll('textarea');
    textareasInForm.forEach(textarea => {
      autoGrowSpecificTextarea(textarea as HTMLTextAreaElement);
    });

    // Short delay to allow DOM to update after textarea resizing
    await new Promise(resolve => setTimeout(resolve, 500)); 

    const originalBodyBackgroundColor = document.body.style.backgroundColor;
    document.body.style.backgroundColor = 'white'; // Ensure canvas background is white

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
                // console.log("Processing cloned form element for PDF generation.");

                // Handle standard inputs (text, number, date, etc.) and textareas
                const clonedInputsAndTextareas = clonedFormElement.querySelectorAll('input:not([type="checkbox"]):not([type="radio"]), textarea');
                clonedInputsAndTextareas.forEach(clonedElUntyped => {
                    const clonedEl = clonedElUntyped as HTMLInputElement | HTMLTextAreaElement;
                    const originalEl = document.getElementById(clonedEl.id) as HTMLInputElement | HTMLTextAreaElement | null;
                    // console.log(`Processing cloned element ID: ${clonedEl.id}, Type: ${clonedEl.tagName}`);
                    if (originalEl) {
                        // console.log(`Found original element for ${clonedEl.id}. Original value: '${originalEl.value}', Cloned initial value: '${clonedEl.value}'`);
                        clonedEl.value = originalEl.value;
                        // console.log(`Set cloned ${clonedEl.id} value to: '${clonedEl.value}'`);
                        if (clonedEl.tagName === 'TEXTAREA') {
                           autoGrowSpecificTextarea(clonedEl as HTMLTextAreaElement);
                        }
                    } else {
                        // console.warn(`Original element not found for cloned ID: ${clonedEl.id}`);
                    }
                });

                // Handle checkboxes
                const clonedCheckboxes = clonedFormElement.querySelectorAll('input[type="checkbox"]');
                clonedCheckboxes.forEach(clonedCheckboxUntyped => {
                    const clonedCheckbox = clonedCheckboxUntyped as HTMLInputElement;
                    const originalCheckbox = document.getElementById(clonedCheckbox.id) as HTMLInputElement | null;
                    // console.log(`Processing cloned checkbox ID: ${clonedCheckbox.id}`);
                    if (originalCheckbox) {
                        // console.log(`Found original checkbox for ${clonedCheckbox.id}. Original checked: ${originalCheckbox.checked}, Cloned initial checked: ${clonedCheckbox.checked}`);
                        clonedCheckbox.checked = originalCheckbox.checked;
                        // console.log(`Set cloned ${clonedCheckbox.id} checked state to: ${clonedCheckbox.checked}`);
                    } else {
                        // console.warn(`Original checkbox not found for cloned ID: ${clonedCheckbox.id}`);
                    }
                });
                
                // Handle radio buttons (if any are added in the future)
                const clonedRadios = clonedFormElement.querySelectorAll('input[type="radio"]');
                clonedRadios.forEach(clonedRadioUntyped => {
                    const clonedRadio = clonedRadioUntyped as HTMLInputElement;
                    const originalRadio = document.getElementById(clonedRadio.id) as HTMLInputElement | null;
                     // console.log(`Processing cloned radio ID: ${clonedRadio.id}`);
                    if (originalRadio) {
                        // console.log(`Found original radio for ${clonedRadio.id}. Original checked: ${originalRadio.checked}, Cloned initial checked: ${clonedRadio.checked}`);
                        clonedRadio.checked = originalRadio.checked;
                        // console.log(`Set cloned ${clonedRadio.id} checked state to: ${clonedRadio.checked}`);
                    } else {
                        // console.warn(`Original radio not found for cloned ID: ${clonedRadio.id}`);
                    }
                });

                // Handle select elements (if any are added in the future)
                const clonedSelects = clonedFormElement.querySelectorAll('select');
                clonedSelects.forEach(clonedSelectUntyped => {
                     const clonedSelect = clonedSelectUntyped as HTMLSelectElement;
                    const originalSelect = document.getElementById(clonedSelect.id) as HTMLSelectElement | null;
                    // console.log(`Processing cloned select ID: ${clonedSelect.id}`);
                    if (originalSelect) {
                        // console.log(`Found original select for ${clonedSelect.id}. Original value: '${originalSelect.value}', Cloned initial value: '${clonedSelect.value}'`);
                        clonedSelect.value = originalSelect.value;
                        // console.log(`Set cloned ${clonedSelect.id} value to: '${clonedSelect.value}'`);
                    } else {
                        // console.warn(`Original select not found for cloned ID: ${clonedSelect.id}`);
                    }
                });
            } else {
                // console.error("Cloned form element 'acta-form-card' not found in documentClone.");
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
      
      // console.log(`PDF Generation: pdfPageWidth=${pdfPageWidth.toFixed(2)}, pdfPageHeight=${pdfPageHeight.toFixed(2)}`);
      // console.log(`PDF Generation: canvasActualWidth=${canvasActualWidth}, canvasActualHeight=${canvasActualHeight}, aspectRatio=${canvasAspectRatio.toFixed(2)}`);
      // console.log(`PDF Generation: margin=${margin}, imageWidthInPdf=${imageWidthInPdf.toFixed(2)}, totalImageHeightInPdf=${totalImageHeightInPdf.toFixed(2)}`);
      // console.log(`PDF Generation: pageContentHeight=${pageContentHeight.toFixed(2)}, numPages=${numPages}`);

      for (let i = 0; i < numPages; i++) {
        if (i > 0) {
          pdf.addPage();
        }
        const yPositionOfImageOnPdfPage = margin - (i * pageContentHeight);
        
        // console.log(`PDF Generation: Adding page ${i+1}, yPositionOfImageOnPdfPage=${yPositionOfImageOnPdfPage.toFixed(2)}`);
        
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

