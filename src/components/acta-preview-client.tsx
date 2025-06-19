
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
      // Temporarily ensure all sections are expanded for html2canvas, if applicable
      // This part is highly dependent on how collapsible sections might be implemented.
      // For now, assuming content is visible.

      const canvas = await html2canvas(formElement, {
        scale: 2, // Improves resolution
        useCORS: true, // For external images, if any
        logging: false, // Set to true for debugging html2canvas issues
        // Ensure background is captured, important for PDF appearance
        backgroundColor: '#ffffff', // Explicitly set background, or null to try to inherit
        scrollY: -window.scrollY, // Capture the entire element even if scrolled
        windowWidth: formElement.scrollWidth,
        windowHeight: formElement.scrollHeight,
      });

      const imgData = canvas.toDataURL('image/png');
      
      // A4 dimensions in mm: 210 x 297
      const pdf = new jsPDF({
        orientation: 'p', // portrait
        unit: 'mm',
        format: 'a4',
      });

      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = pdf.internal.pageSize.getHeight();
      
      const canvasWidth = canvas.width;
      const canvasHeight = canvas.height;
      
      const canvasAspectRatio = canvasWidth / canvasHeight;
      const pdfAspectRatio = pdfWidth / pdfHeight;

      let renderableWidth, renderableHeight;

      // Fit image to PDF page dimensions, maintaining aspect ratio
      if (canvasAspectRatio > pdfAspectRatio) { // Canvas is wider relative to its height than PDF page
        renderableWidth = pdfWidth;
        renderableHeight = pdfWidth / canvasAspectRatio;
      } else { // Canvas is taller or same aspect ratio
        renderableHeight = pdfHeight;
        renderableWidth = pdfHeight * canvasAspectRatio;
      }
      
      // Center the image on the PDF page
      const xOffset = (pdfWidth - renderableWidth) / 2;
      const yOffset = (pdfHeight - renderableHeight) / 2;

      pdf.addImage(imgData, 'PNG', xOffset > 0 ? xOffset : 0, yOffset > 0 ? yOffset: 0, renderableWidth, renderableHeight);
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
