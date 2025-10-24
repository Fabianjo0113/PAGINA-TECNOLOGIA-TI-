
"use client";

import type { ActaData } from '@/lib/schema';
import { Button } from '@/components/ui/button';
import { Download, Loader2 } from 'lucide-react';
import { useState } from 'react';
import { useToast } from "@/hooks/use-toast";
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { ActaPreview } from './acta-preview';

interface ActaPreviewClientProps {
  acta: ActaData & { id: string };
}

export default function ActaPreviewClient({ acta: serializableActa }: ActaPreviewClientProps) {
  const { toast } = useToast();
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);

  // The dates are received as ISO strings. We convert them to Date objects for consistent handling.
  const acta: ActaData = {
    ...serializableActa,
    fechaCreacion: serializableActa.fechaCreacion ? new Date(serializableActa.fechaCreacion) : undefined,
    fechaMantenimiento: serializableActa.fechaMantenimiento ? new Date(serializableActa.fechaMantenimiento) : undefined,
  };

  const handleDownloadPdf = async () => {
    setIsDownloadingPdf(true);
    toast({ title: "Generando PDF...", description: "Esto puede tardar un momento." });

    try {
      const input = document.getElementById('acta-preview-content');
      if (!input) {
        throw new Error("No se pudo encontrar el contenido del acta para generar el PDF.");
      }

      // Hide the download button during capture
      const downloadButton = document.querySelector('.print-hide button');
      if(downloadButton) (downloadButton as HTMLElement).style.visibility = 'hidden';

      const canvas = await html2canvas(input, {
        scale: 2, // Improve resolution
        useCORS: true,
        logging: false,
      });

      // Show the download button again
      if(downloadButton) (downloadButton as HTMLElement).style.visibility = 'visible';

      const imgData = canvas.toDataURL('image/png');
      
      const pdf = new jsPDF({
        orientation: 'p',
        unit: 'mm',
        format: 'a4',
      });

      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = pdf.internal.pageSize.getHeight();
      const canvasWidth = canvas.width;
      const canvasHeight = canvas.height;
      const ratio = canvasWidth / canvasHeight;
      
      let imgWidth = pdfWidth;
      let imgHeight = imgWidth / ratio;
      
      // If image is too tall, fit to height instead
      if (imgHeight > pdfHeight) {
          imgHeight = pdfHeight;
          imgWidth = imgHeight * ratio;
      }
      
      pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);

      const safeConsecutivo = acta.consecutivo ? acta.consecutivo.replace(/[^a-zA-Z0-9-_]/g, '_') : acta.id;
      pdf.save(`acta-${safeConsecutivo}.pdf`);

      toast({ title: "PDF Generado", description: "El archivo PDF se ha descargado." });

    } catch (error) {
      console.error("Error generating PDF:", error);
      toast({ title: "Error", description: "No se pudo generar el PDF. " + (error instanceof Error ? error.message : ''), variant: "destructive" });
    }

    setIsDownloadingPdf(false);
  };

  return (
    <div className="acta-preview-container space-y-4">
        <div className="flex justify-end print-hide">
            <Button onClick={handleDownloadPdf} disabled={isDownloadingPdf}>
                {isDownloadingPdf ? (
                    <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Descargando...</>
                ) : (
                    <><Download className="mr-2 h-4 w-4" /> Descargar PDF</>
                )}
            </Button>
        </div>
      <div id="acta-preview-content">
        <ActaPreview acta={acta} />
      </div>
    </div>
  );
}
