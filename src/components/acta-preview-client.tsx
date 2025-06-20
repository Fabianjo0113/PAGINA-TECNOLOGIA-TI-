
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
      // Forzar que el textarea sea visible y con overflow para calcular bien scrollHeight
      const originalHeight = element.style.height;
      const originalOverflow = element.style.overflowY;
      
      element.style.height = 'auto'; // Reset height to recalculate scrollHeight
      element.style.overflowY = 'hidden'; // Avoid scrollbars influencing scrollHeight

      // Mínima altura para asegurar que no colapse si está vacío pero tiene padding/border
      const minHeight = Math.max(30, element.scrollHeight); 
      element.style.height = `${minHeight}px`;
      
      // Restaurar overflowY si era importante, aunque para captura usualmente no lo es
      // element.style.overflowY = originalOverflow; 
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
    try {
      // Explicitly resize textareas within the form before capture
      const textareas = formElement.querySelectorAll('textarea');
      textareas.forEach(textarea => {
        autoGrowSpecificTextarea(textarea as HTMLTextAreaElement);
      });

      // Allow a brief moment for DOM to update with new textarea heights
      // This helps ensure html2canvas captures the fully expanded textareas
      await new Promise(resolve => setTimeout(resolve, 200)); // Increased delay slightly

      const originalBodyBackgroundColor = document.body.style.backgroundColor;
      document.body.style.backgroundColor = 'white';

      const canvas = await html2canvas(formElement, {
        scale: 2, 
        useCORS: true, 
        logging: false, 
        backgroundColor: '#ffffff', 
        scrollY: -window.scrollY, 
        windowWidth: formElement.scrollWidth,
        windowHeight: formElement.scrollHeight, 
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
