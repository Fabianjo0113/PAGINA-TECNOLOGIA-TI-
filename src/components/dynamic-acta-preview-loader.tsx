"use client";

import { useState } from 'react';
import type { ActaData } from '@/lib/schema';
import { Button } from '@/components/ui/button';
import { Download, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

export default function DynamicActaPreviewLoader({ acta }: { acta: ActaData }) {
    const [isDownloading, setIsDownloading] = useState(false);
    const { toast } = useToast();

    const handleDownload = async () => {
        setIsDownloading(true);
        toast({ title: 'Generando PDF...', description: 'Por favor, espera un momento. Esto puede tardar.' });

        const page1 = document.getElementById('acta-page-1');
        const page2 = document.getElementById('acta-page-2');

        if (!page1 || !page2) {
            toast({
                title: 'Error',
                description: 'No se pudo encontrar el contenido del acta para generar el PDF.',
                variant: 'destructive',
            });
            setIsDownloading(false);
            return;
        }

        try {
            const pdf = new jsPDF('p', 'mm', 'a4');
            const pageWidth = pdf.internal.pageSize.getWidth();
            const pageHeight = pdf.internal.pageSize.getHeight();
            
            // --- Process Page 1 ---
            const canvas1 = await html2canvas(page1, { scale: 2 });
            const imgData1 = canvas1.toDataURL('image/png');
            const imgProps1 = pdf.getImageProperties(imgData1);
            const pdfWidth1 = pageWidth;
            const pdfHeight1 = (imgProps1.height * pdfWidth1) / imgProps1.width;
            pdf.addImage(imgData1, 'PNG', 0, 0, pdfWidth1, pdfHeight1);

            // --- Process Page 2 ---
            pdf.addPage();
            const canvas2 = await html2canvas(page2, { scale: 2 });
            const imgData2 = canvas2.toDataURL('image/png');
            const imgProps2 = pdf.getImageProperties(imgData2);
            const pdfWidth2 = pageWidth;
            const pdfHeight2 = (imgProps2.height * pdfWidth2) / imgProps2.width;
            pdf.addImage(imgData2, 'PNG', 0, 0, pdfWidth2, pdfHeight2);
            
            const safeConsecutivo = acta.consecutivo ? acta.consecutivo.replace(/[^a-zA-Z0-9-_]/g, '_') : 'acta';
            pdf.save(`acta-${safeConsecutivo}.pdf`);
            
            toast({ title: 'PDF Generado', description: 'El acta se ha descargado correctamente.' });

        } catch (error) {
            console.error("Error generating PDF:", error);
            toast({ title: 'Error', description: 'No se pudo generar el PDF.', variant: 'destructive' });
        } finally {
            setIsDownloading(false);
        }
    };

    return (
        <Button onClick={handleDownload} disabled={isDownloading}>
            {isDownloading ? (
                <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Descargando...
                </>
            ) : (
                <>
                    <Download className="mr-2 h-4 w-4" />
                    Descargar PDF
                </>
            )}
        </Button>
    );
}
