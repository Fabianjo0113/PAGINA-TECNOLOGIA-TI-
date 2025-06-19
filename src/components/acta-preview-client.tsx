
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
    try {
      const canvas = await html2canvas(formElement, {
        scale: 2, // Improves resolution
        useCORS: true, 
        logging: false, 
        backgroundColor: '#ffffff', // Ensure a white background for the canvas
        scrollY: -window.scrollY, // Capture the entire element even if scrolled
        windowWidth: formElement.scrollWidth,
        windowHeight: formElement.scrollHeight,
      });

      const imgData = canvas.toDataURL('image/png');
      
      const pdf = new jsPDF({
        orientation: 'p', // portrait
        unit: 'mm',
        format: 'letter', // US Letter size
      });

      const pdfPageWidth = pdf.internal.pageSize.getWidth();
      const pdfPageHeight = pdf.internal.pageSize.getHeight();
      
      const canvasActualWidth = canvas.width;
      const canvasActualHeight = canvas.height;
      
      const canvasAspectRatio = canvasActualWidth / canvasActualHeight;

      const margin = 10; // 10mm margin on all sides
      
      // Calculate the width of the image on the PDF page, fitting within horizontal margins
      const imageWidthInPdf = pdfPageWidth - (2 * margin);
      // Calculate the total height the image would take up in the PDF if rendered at this width
      const totalImageHeightInPdf = imageWidthInPdf / canvasAspectRatio;

      // Effective content height per PDF page (total height minus top/bottom margins)
      const pageContentHeight = pdfPageHeight - (2 * margin);

      // Calculate how many PDF pages are needed
      let numPages = Math.ceil(totalImageHeightInPdf / pageContentHeight);
      if (numPages === 0) {
        numPages = 1; // Ensure at least one page
      }

      for (let i = 0; i < numPages; i++) {
        if (i > 0) {
          pdf.addPage();
        }
        // Calculate the Y offset for the image on this specific PDF page.
        // For page 0 (first page), yOffset is 'margin'.
        // For subsequent pages, the image is "pulled up" by multiples of pageContentHeight.
        // This makes jsPDF render a different vertical "slice" of the tall image on each page.
        const yPositionOfImageOnPdfPage = margin - (i * pageContentHeight);
        
        pdf.addImage(
          imgData,                // The full image data URL
          'PNG',
          margin,                 // X position on PDF page (respecting left margin)
          yPositionOfImageOnPdfPage, // Y position on PDF page (adjusted for current "slice")
          imageWidthInPdf,        // Width of the image on the PDF (scaled)
          totalImageHeightInPdf   // Total scaled height of the entire image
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
      {/* 
        The ActaForm is rendered here. We gave its inner Card the id "acta-form-card".
        We target this ID with html2canvas.
      */}
      <ActaForm initialData={initialDataWithDateConversion} readOnly={true} />
    </div>
  );
}
