
"use client";

import { useState } from 'react';
import type { ActaData } from '@/lib/schema';
import { Button } from '@/components/ui/button';
import { Download, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

export default function DynamicMantenimientoPreviewLoader({ acta }: { acta: ActaData }) {
    const [isDownloading, setIsDownloading] = useState(false);
    const { toast } = useToast();

    const handleDownload = async () => {
        setIsDownloading(true);
        toast({ title: 'Generando PDF...', description: 'Por favor, espera. Esto puede tardar.' });

        const page1 = document.getElementById('acta-page-1');
        const page2 = document.getElementById('acta-page-2');

        if (!page1 || !page2) {
            toast({
                title: 'Error de Contenido',
                description: 'No se pudo encontrar el contenido del acta para generar el PDF. Asegúrate de que la vista previa esté visible.',
                variant: 'destructive',
            });
            setIsDownloading(false);
            return;
        }

        try {
            const pdf = new jsPDF('p', 'mm', 'a4');
            const pdfWidth = pdf.internal.pageSize.getWidth();
            const pdfHeight = pdf.internal.pageSize.getHeight();

            const processPage = async (element: HTMLElement) => {
                const canvas = await html2canvas(element, {
                    scale: 3,
                    useCORS: true,
                    logging: false,
                    windowWidth: element.scrollWidth,
                    windowHeight: element.scrollHeight,
                });
                
                const imgData = canvas.toDataURL('image/jpeg', 0.98);
                const imgProps = pdf.getImageProperties(imgData);
                const imgHeight = (imgProps.height * pdfWidth) / imgProps.width;
                
                // If content is larger than one page, it will be split. 
                // For this layout, we assume each "page" div fits on one PDF page.
                if (imgHeight > pdfHeight) {
                    console.warn("Contenido de la página es más alto que la página del PDF. Puede ser cortado.");
                }

                return imgData;
            };
            
            // Process pages sequentially
            const imgData1 = await processPage(page1);
            pdf.addImage(imgData1, 'JPEG', 0, 0, pdfWidth, pdfHeight);
            
            const imgData2 = await processPage(page2);
            pdf.addPage();
            pdf.addImage(imgData2, 'JPEG', 0, 0, pdfWidth, pdfHeight);
            
            const safeConsecutivo = acta.consecutivo ? acta.consecutivo.replace(/[^a-zA-Z0-9-_]/g, '_') : 'acta';
            pdf.save(`acta-${safeConsecutivo}.pdf`);
            
            toast({ title: 'PDF Generado', description: 'El acta se ha descargado correctamente.' });

        } catch (error) {
            console.error("Error generating PDF:", error);
            toast({ title: 'Error', description: 'No se pudo generar el PDF. ' + (error instanceof Error ? error.message : ''), variant: 'destructive' });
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
