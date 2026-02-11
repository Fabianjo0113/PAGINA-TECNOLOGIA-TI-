
"use client";

import dynamic from 'next/dynamic';
import type { RemisionData } from '@/lib/schema';
import RemisionesLoading from '@/app/remisiones/loading';
import { Button } from '@/components/ui/button';
import { Download, Loader2 } from 'lucide-react';
import { useState } from 'react';
import { useToast } from '@/hooks/use-toast';

interface DynamicRemisionPreviewLoaderProps {
  remision: RemisionData & { id: string };
}

const RemisionPreviewClientDynamic = dynamic(() => import('@/components/remision-preview'), {
  ssr: false,
  loading: () => <RemisionesLoading />,
});

export default function DynamicRemisionPreviewLoader({ remision }: DynamicRemisionPreviewLoaderProps) {
  const [isDownloading, setIsDownloading] = useState(false);
  const { toast } = useToast();

  const handleDownload = async () => {
    setIsDownloading(true);
    toast({ title: 'Generando PDF...', description: 'Por favor, espera.' });
    
    const { default: html2pdf } = await import('html2pdf.js');

    const element = document.getElementById(`remision-preview-${remision.id}`);
    if (!element) {
        toast({ title: 'Error', description: 'No se pudo encontrar el contenido para generar el PDF.', variant: 'destructive'});
        setIsDownloading(false);
        return;
    }

    const safeConsecutivo = remision.consecutivo ? remision.consecutivo.replace(/[^a-zA-Z0-9-_]/g, '_') : remision.id;
    const opt = {
      margin:       0.5,
      filename:     `remision-${safeConsecutivo}.pdf`,
      image:        { type: 'jpeg', quality: 0.98 },
      html2canvas:  { scale: 2, useCORS: true },
      jsPDF:        { unit: 'in', format: 'letter', orientation: 'portrait' }
    };

    html2pdf().from(element).set(opt).save().then(() => {
        setIsDownloading(false);
        toast({ title: 'PDF Generado', description: 'La remisión se ha descargado correctamente.'});
    }).catch((err: any) => {
        setIsDownloading(false);
        toast({ title: 'Error', description: 'No se pudo generar el PDF.', variant: 'destructive'});
        console.error(err);
    });
  };

  return (
    <>
      <Button onClick={handleDownload} disabled={isDownloading}>
        {isDownloading ? (
            <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Descargando...</>
        ) : (
            <><Download className="mr-2 h-4 w-4" /> Descargar PDF</>
        )}
      </Button>
      <div id={`remision-preview-${remision.id}`} className="print-only">
        <RemisionPreview data={remision} />
      </div>
    </>
  );
}
