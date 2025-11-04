
"use client";

import { useState } from 'react';
import type { ActaData } from '@/lib/schema';
import { Button } from '@/components/ui/button';
import { Download, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

const fetchImageAsBase64 = async (url: string): Promise<string | null> => {
    if (!url) return null;
    try {
        if (url.startsWith('data:image')) {
            return url;
        }
        // Use a CORS proxy for external images if necessary, but try direct first.
        const response = await fetch(url);
        if (!response.ok) {
            throw new Error(`Failed to fetch image: ${response.statusText}`);
        }
        const blob = await response.blob();
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onloadend = () => {
                if (typeof reader.result === 'string') {
                    resolve(reader.result);
                } else {
                    reject(new Error("Failed to read file as Base64."));
                }
            };
            reader.onerror = reject;
            reader.readAsDataURL(blob);
        });
    } catch (error) {
        console.error("Error fetching or converting image:", error);
        return null;
    }
};

export default function DynamicActaPreviewLoader({ acta }: { acta: ActaData }) {
    const [isDownloading, setIsDownloading] = useState(false);
    const { toast } = useToast();

    const handleDownload = async () => {
        setIsDownloading(true);
        toast({ title: 'Generando PDF...', description: 'Por favor, espera un momento.' });

        const doc = new jsPDF();
        const margin = 10;
        let y = margin;

        const addHeaderAndFooter = async () => {
            // Header
            const headerImg = await fetchImageAsBase64("https://i.ibb.co/3y0KP3t4/ECABEZADO-1.png");
            if (headerImg) {
                const imgProps = doc.getImageProperties(headerImg);
                const pdfWidth = doc.internal.pageSize.getWidth();
                const imgWidth = pdfWidth - margin * 2;
                const imgHeight = (imgProps.height * imgWidth) / imgProps.width;
                doc.addImage(headerImg, 'PNG', margin, margin, imgWidth, imgHeight);
                y = margin + imgHeight + 5;
            }
        };

        await addHeaderAndFooter();

        // Title and Date
        doc.setFontSize(10);
        doc.setFont(undefined, 'bold');
        doc.text('FOR-TIC-02 FORMATO CHECKLIST DE MANTENIMIENTOS PREVENTIVOS', doc.internal.pageSize.getWidth() / 2, y, { align: 'center' });
        y += 10;

        (doc as any).autoTable({
            startY: y,
            body: [[
                { content: `Fecha Mant.: ${acta.fechaMantenimiento ? format(new Date(acta.fechaMantenimiento as string), 'PPP', { locale: es }) : 'N/A'}`, styles: { halign: 'left' } },
                { content: `Consecutivo: ${acta.consecutivo || 'N/A'}`, styles: { halign: 'right' } }
            ]],
            theme: 'plain',
            styles: { fontSize: 9 }
        });
        y = (doc as any).lastAutoTable.finalY + 5;

        // User Info
        (doc as any).autoTable({
            startY: y,
            head: [[{ content: 'Información del Usuario', colSpan: 2, styles: { fillColor: [220, 220, 220] } }]],
            body: [
                ['Nombre:', acta.nombreUsuario || ''],
                ['Cédula:', acta.cedula || ''],
                ['Cargo:', acta.cargo || ''],
                ['Sede:', acta.sede || ''],
            ],
            theme: 'grid',
            headStyles: { fontStyle: 'bold' }
        });
        y = (doc as any).lastAutoTable.finalY + 10;

        // Equipos
        (doc as any).autoTable({
            startY: y,
            head: [[{ content: 'Equipos', colSpan: 4, styles: { fillColor: [220, 220, 220] } }]],
            body: [
                ['Tipo', 'Modelo', 'Serial', 'Placa'],
                ...(acta.equipos || []).map(e => [e.tipo, e.modelo, e.serial, e.placa])
            ],
            theme: 'grid',
            headStyles: { fontStyle: 'bold' }
        });
        y = (doc as any).lastAutoTable.finalY + 10;
        
        // Signatures
        const firmaRecibiBase64 = await fetchImageAsBase64(acta.firmaRecibiFirma || '');
        const firmaEntregaBase64 = await fetchImageAsBase64(acta.firmaEntregaFirma || '');
        
        if (firmaRecibiBase64) {
            doc.addImage(firmaRecibiBase64, 'PNG', margin, y, 60, 30);
        }
         if (firmaEntregaBase64) {
            doc.addImage(firmaEntregaBase64, 'PNG', doc.internal.pageSize.getWidth() / 2, y, 60, 30);
        }
        y += 35;
        
        (doc as any).autoTable({
            startY: y,
            body: [[
                { content: `________________________\n${acta.firmaRecibiNombre || 'Recibí a Conformidad'}`, styles: { halign: 'center' } },
                { content: `________________________\n${acta.firmaEntregaNombre || 'Entregué a Conformidad'}`, styles: { halign: 'center' } }
            ]],
            theme: 'plain'
        });


        doc.save(`acta-${acta.consecutivo || 'preview'}.pdf`);

        setIsDownloading(false);
        toast({ title: 'PDF Generado', description: 'El acta se ha descargado correctamente.' });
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

