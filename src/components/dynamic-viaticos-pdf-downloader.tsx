
"use client";

import { useState } from 'react';
import type { ViaticosData } from '@/lib/schema';
import { Button } from '@/components/ui/button';
import { Download, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface DynamicViaticosPDFDownloaderProps {
  viatico: ViaticosData & { id: string };
}

export default function DynamicViaticosPDFDownloader({ viatico }: DynamicViaticosPDFDownloaderProps) {
    const [isDownloading, setIsDownloading] = useState(false);
    const { toast } = useToast();

    const handleDownload = async () => {
        setIsDownloading(true);
        toast({ title: 'Generando PDF...', description: 'Por favor, espera. Esto puede tardar.' });

        const { default: html2pdf } = await import('html2pdf.js');

        const element = document.querySelector('.printable-area');

        if (!element) {
            toast({
                title: 'Error de Contenido',
                description: 'No se pudo encontrar el contenido para generar el PDF.',
                variant: 'destructive',
            });
            setIsDownloading(false);
            return;
        }

        const safeConsecutivo = viatico.consecutivo ? viatico.consecutivo.replace(/[^a-zA-Z0-9-_]/g, '_') : 'viatico';
        const opt = {
            margin:       [5, 5, 5, 5], // top, right, bottom, left in mm
            filename:     `viatico-${safeConsecutivo}.pdf`,
            image:        { type: 'jpeg', quality: 0.98 },
            html2canvas:  { scale: 2, useCORS: true, logging: false },
            jsPDF:        { unit: 'mm', format: 'a4', orientation: 'landscape' }
        };

        html2pdf().from(element).set(opt).save().then(() => {
            setIsDownloading(false);
            toast({ title: 'PDF Generado', description: 'El viático se ha descargado correctamente.' });
        }).catch((err: any) => {
            setIsDownloading(false);
            toast({ title: 'Error', description: 'No se pudo generar el PDF.', variant: 'destructive' });
            console.error(err);
        });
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
