
"use client";

import { useState } from 'react';
import type { ActaData } from '@/lib/schema';
import { Button } from '@/components/ui/button';
import { Download, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

export default function DynamicMantenimientoPreviewLoader({ acta }: { acta: ActaData & { id: string } }) {
    const [isDownloading, setIsDownloading] = useState(false);
    const { toast } = useToast();

    const handleDownload = async () => {
        setIsDownloading(true);
        toast({ title: 'Generando PDF...', description: 'Por favor, espera. Esto puede tardar.' });

        const { default: html2pdf } = await import('html2pdf.js');

        const element = document.getElementById(`acta-preview-${acta.id}`);
        if (!element) {
            toast({
                title: 'Error de Contenido',
                description: 'No se pudo encontrar el contenido del acta para generar el PDF.',
                variant: 'destructive',
            });
            setIsDownloading(false);
            return;
        }

        const safeConsecutivo = acta.consecutivo ? acta.consecutivo.replace(/[^a-zA-Z0-9-_]/g, '_') : 'acta';
        
        const opt = {
          margin:       0,
          filename:     `acta-mantenimiento-${safeConsecutivo}.pdf`,
          image:        { type: 'jpeg', quality: 0.98 },
          html2canvas:  { scale: 2, useCORS: true, logging: false },
          jsPDF:        { unit: 'mm', format: 'a4', orientation: 'portrait' }
        };

        html2pdf().from(element).set(opt).save().then(() => {
            setIsDownloading(false);
            toast({ title: 'PDF Generado', description: 'El acta se ha descargado correctamente.' });
        }).catch((err: any) => {
            setIsDownloading(false);
            toast({ title: 'Error', description: 'No se pudo generar el PDF.', variant: 'destructive' });
            console.error(err);
        });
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
