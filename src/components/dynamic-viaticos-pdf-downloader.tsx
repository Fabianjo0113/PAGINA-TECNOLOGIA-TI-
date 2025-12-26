

"use client";

import { useState } from 'react';
import type { ViaticosData } from '@/lib/schema';
import { Button } from '@/components/ui/button';
import { Download, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { renderToStaticMarkup } from 'react-dom/server';
import { ViaticosPreview } from './viaticos-preview';
import { generatePdfFromHtml } from '@/lib/actions/downloads';
import { saveAs } from 'file-saver';

interface DynamicViaticosPDFDownloaderProps {
  viatico: ViaticosData & { id: string };
}

export default function DynamicViaticosPDFDownloader({ viatico }: DynamicViaticosPDFDownloaderProps) {
    const [isDownloading, setIsDownloading] = useState(false);
    const { toast } = useToast();

    const handleDownload = async () => {
        setIsDownloading(true);
        toast({ title: 'Generando PDF...', description: 'Por favor, espera.' });
        
        try {
            const htmlContent = renderToStaticMarkup(<ViaticosPreview data={viatico} />);
            const result = await generatePdfFromHtml(htmlContent, `viatico-${viatico.consecutivo || 'doc'}.pdf`, 'landscape');

             if (result.success && result.pdfData) {
                const byteCharacters = atob(result.pdfData);
                const byteNumbers = new Array(byteCharacters.length);
                for (let i = 0; i < byteCharacters.length; i++) {
                    byteNumbers[i] = byteCharacters.charCodeAt(i);
                }
                const byteArray = new Uint8Array(byteNumbers);
                const blob = new Blob([byteArray], { type: 'application/pdf' });

                saveAs(blob, `viatico-${viatico.consecutivo || 'doc'}.pdf`);
                toast({ title: "PDF Generado", description: "El viático se ha descargado." });
            } else {
                throw new Error(result.error || "La generación del PDF falló en el servidor.");
            }

        } catch (error) {
            console.error("Error generating PDF:", error);
            toast({ title: "Error", description: "No se pudo generar el PDF. " + (error instanceof Error ? error.message : ''), variant: "destructive" });
        } finally {
            setIsDownloading(false);
        }
    };
    
    return (
        <Button onClick={handleDownload} disabled={isDownloading} variant="outline">
            {isDownloading ? (
                <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Descargando...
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
