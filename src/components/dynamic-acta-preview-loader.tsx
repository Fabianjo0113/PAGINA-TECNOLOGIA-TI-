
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
            const processPage = async (pageElement: HTMLElement) => {
                const canvas = await html2canvas(pageElement, {
                    scale: 3, // Aumentar la escala para mayor resolución
                    useCORS: true,
                    logging: false,
                });
                const imgData = canvas.toDataURL('image/jpeg', 0.9); // Usar JPEG para mejor compresión
                const pdfWidth = pdf.internal.pageSize.getWidth();
                const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
                
                // Evitar añadir una página extra si es la primera
                if (pdf.internal.pages.length > 1) {
                  pdf.addPage();
                }
                pdf.addImage(imgData, 'JPEG', 0, 0, pdfWidth, pdfHeight);
            };

            await processPage(page1);
            pdf.addPage();
            await processPage(page2);

            // Eliminar la página en blanco que se genera al inicio o entre secciones
            if (pdf.internal.pages.length > 2) {
               pdf.deletePage(2);
            }
            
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

