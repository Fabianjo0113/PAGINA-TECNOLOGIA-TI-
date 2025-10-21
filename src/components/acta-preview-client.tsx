
"use client";

import type { ActaData } from '@/lib/schema';
import { Button } from '@/components/ui/button';
import { Download, Loader2 } from 'lucide-react';
import { useState } from 'react';
import { useToast } from "@/hooks/use-toast";
import { ActaPreview } from './acta-preview';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';

interface ActaPreviewClientProps {
  acta: ActaData & { id: string };
}

export default function ActaPreviewClient({ acta: serializableActa }: ActaPreviewClientProps) {
  const { toast } = useToast();
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);

  // The dates are already ISO strings from the server action, so new Date() will parse them correctly.
  const acta: ActaData & { id: string } = {
    ...serializableActa,
    fechaCreacion: serializableActa.fechaCreacion ? new Date(serializableActa.fechaCreacion) : undefined,
    fechaMantenimiento: serializableActa.fechaMantenimiento ? new Date(serializableActa.fechaMantenimiento) : undefined,
  };

  const handleDownloadPdf = async () => {
    setIsDownloadingPdf(true);
    toast({ title: "Generando PDF...", description: "Esto puede tardar un momento." });

    const element = document.getElementById('acta-preview-content');
    if (element) {
        try {
            const canvas = await html2canvas(element, {
                scale: 2, 
                useCORS: true,
                backgroundColor: '#ffffff', // Explicitly set a white background
                logging: true,
            });
            const imgData = canvas.toDataURL('image/png');
            
            const pdf = new jsPDF({
                orientation: 'p',
                unit: 'px',
                format: 'letter'
            });

            const pdfWidth = pdf.internal.pageSize.getWidth();
            const pdfHeight = pdf.internal.pageSize.getHeight();
            const canvasWidth = canvas.width;
            const canvasHeight = canvas.height;
            const ratio = canvasWidth / canvasHeight;
            let widthInPdf = pdfWidth; 
            let heightInPdf = widthInPdf / ratio;

            if (heightInPdf > pdfHeight) {
                heightInPdf = pdfHeight;
                widthInPdf = heightInPdf * ratio;
            }
            
            const x = (pdfWidth - widthInPdf) / 2;
            const y = (pdfHeight - heightInPdf) / 2;

            pdf.addImage(imgData, 'PNG', x, y, widthInPdf, heightInPdf);

            const safeConsecutivo = acta.consecutivo ? acta.consecutivo.replace(/[^a-zA-Z0-9-_]/g, '_') : acta.id;
            pdf.save(`acta-${safeConsecutivo}.pdf`);
            toast({ title: "PDF Generado", description: "El archivo PDF se ha descargado." });

        } catch (error) {
            console.error("Error generating PDF with html2canvas:", error);
            toast({ title: "Error", description: "No se pudo generar el PDF. " + (error instanceof Error ? error.message : ''), variant: "destructive" });
        }
    } else {
        toast({ title: "Error", description: "No se encontró el contenido para generar el PDF.", variant: "destructive" });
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
