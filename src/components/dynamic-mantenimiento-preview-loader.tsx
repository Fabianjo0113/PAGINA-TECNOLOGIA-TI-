
"use client";

import { useState } from 'react';
import type { ActaData } from '@/lib/schema';
import { Button } from '@/components/ui/button';
import { Download, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { renderToStaticMarkup } from 'react-dom/server';
import { MantenimientoPreview } from './acta/mantenimiento-preview';
import { generatePdfFromHtml } from '@/lib/actions/downloads';
import { saveAs } from 'file-saver';

export default function DynamicMantenimientoPreviewLoader({ acta }: { acta: ActaData }) {
    const [isDownloading, setIsDownloading] = useState(false);
    const { toast } = useToast();

    const handleDownload = async () => {
        setIsDownloading(true);
        toast({ title: 'Generando PDF...', description: 'Por favor, espera. Esto puede tardar.' });

        try {
            // Render React component to a static HTML string
            const htmlContent = renderToStaticMarkup(<MantenimientoPreview acta={acta} />);

            // Call the server action to generate the PDF
            const result = await generatePdfFromHtml(htmlContent, `acta-${acta.consecutivo || 'doc'}.pdf`);

            if (result.success && result.pdfData) {
                 // Convert base64 to a Blob and save it
                const byteCharacters = atob(result.pdfData);
                const byteNumbers = new Array(byteCharacters.length);
                for (let i = 0; i < byteCharacters.length; i++) {
                    byteNumbers[i] = byteCharacters.charCodeAt(i);
                }
                const byteArray = new Uint8Array(byteNumbers);
                const blob = new Blob([byteArray], { type: 'application/pdf' });

                saveAs(blob, `acta-${acta.consecutivo || 'doc'}.pdf`);

                toast({ title: 'PDF Generado', description: 'El acta se ha descargado correctamente.' });
            } else {
                throw new Error(result.error || "La generación del PDF falló en el servidor.");
            }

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
