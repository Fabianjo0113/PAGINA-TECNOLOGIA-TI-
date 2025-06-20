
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
      // Forzar que el fondo del html/body sea blanco temporalmente para html2canvas
      const originalBodyBackgroundColor = document.body.style.backgroundColor;
      document.body.style.backgroundColor = 'white';

      const canvas = await html2canvas(formElement, {
        scale: 2, // Improves resolution
        useCORS: true, 
        logging: false, 
        backgroundColor: '#ffffff', // Ensure a white background for the canvas
        scrollY: -window.scrollY, 
        windowWidth: formElement.scrollWidth,
        windowHeight: formElement.scrollHeight,
      });

      // Restaurar el color de fondo original del body
      document.body.style.backgroundColor = originalBodyBackgroundColor;

      const imgData = canvas.toDataURL('image/png');
      
      const pdf = new jsPDF({
        orientation: 'p', // portrait
        unit: 'mm',
        format: 'letter', // US Letter size (215.9mm x 279.4mm)
      });

      const pdfPageWidth = pdf.internal.pageSize.getWidth();
      const pdfPageHeight = pdf.internal.pageSize.getHeight();
      
      const canvasActualWidth = canvas.width;
      const canvasActualHeight = canvas.height;
      
      const canvasAspectRatio = canvasActualWidth / canvasActualHeight;

      const margin = 10; // 10mm (1cm) margin on all sides
      
      // Ancho disponible para el contenido dentro de los márgenes
      const imageWidthInPdf = pdfPageWidth - (2 * margin);
      // Alto total que la imagen ocuparía en el PDF si se renderiza con imageWidthInPdf
      const totalImageHeightInPdf = imageWidthInPdf / canvasAspectRatio;

      // Alto disponible para el contenido en una página, dentro de los márgenes
      const pageContentHeight = pdfPageHeight - (2 * margin);

      let numPages = Math.ceil(totalImageHeightInPdf / pageContentHeight);
      if (numPages <= 0) { // Corregido: antes era numPages === 0
        numPages = 1; 
      }
      
      for (let i = 0; i < numPages; i++) {
        if (i > 0) {
          pdf.addPage();
        }
        // yPositionOfImageOnPdfPage es la posición Y del "viewport" de la imagen grande.
        // En la primera página (i=0), es 'margin'.
        // En las siguientes, la imagen se "desplaza hacia arriba" para mostrar la siguiente sección.
        const yPositionOfImageOnPdfPage = margin - (i * pageContentHeight);
        
        pdf.addImage(
          imgData,
          'PNG',
          margin,                 // X position (respetando margen izquierdo)
          yPositionOfImageOnPdfPage, // Y position (ajustada para la "rebanada" actual de la imagen)
          imageWidthInPdf,        // Ancho de la imagen en el PDF (escalado para caber con márgenes)
          totalImageHeightInPdf   // Alto total de la imagen escalada (puede abarcar múltiples páginas)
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
