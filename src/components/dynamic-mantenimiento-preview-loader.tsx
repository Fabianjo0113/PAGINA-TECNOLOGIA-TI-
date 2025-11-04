
"use client";

import { useState } from 'react';
import type { ActaData } from '@/lib/schema';
import { Button } from '@/components/ui/button';
import { Download, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import type { UserOptions } from 'jspdf-autotable';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { hardwareSoftwareTasksList, conectividadTasksList, capacitacionTasksList, evidenciasTasksList } from '@/lib/schema';

// Extend the jspdf-autotable types
interface jsPDFWithAutoTable extends jsPDF {
  autoTable: (options: any) => jsPDFWithAutoTable;
  lastAutoTable: { finalY: number };
}

const fetchImageAsBase64 = async (url: string): Promise<string | null> => {
    if (!url) return null;
    try {
        if (url.startsWith('data:image')) {
            return url;
        }
        const proxyUrl = `https://images.weserv.nl/?url=${encodeURIComponent(url.trim())}&output=png`;
        const response = await fetch(proxyUrl);
        if (!response.ok) {
            console.error(`Failed to fetch image from ${url} via proxy. Status: ${response.statusText}`);
            return null;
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

const drawTaskTable = (doc: jsPDFWithAutoTable, title: string, tasks: string[], data: Record<string, { aplica?: boolean; noAplica?: boolean }> | undefined, startY: number) => {
    const head = [[{ content: title, colSpan: 3, styles: { fillColor: [31, 41, 55], textColor: 255, fontStyle: 'bold', halign: 'center', fontSize: 9 } }]];
    const body = tasks.map(task => {
        const taskKey = task.replace(/[^a-zA-Z0-9_]/g, '_').toUpperCase();
        const taskData = data?.[taskKey];
        return [task, taskData?.aplica ? 'X' : '', taskData?.noAplica ? 'X' : ''];
    });

    doc.autoTable({
        startY: startY,
        head: head,
        body: [],
        theme: 'grid',
        styles: {cellPadding: 0.5, lineWidth: 0.1, lineColor: [0,0,0]},
        headStyles: { fontStyle: 'bold' }
    });

    doc.autoTable({
        startY: doc.lastAutoTable.finalY,
        head: [['Descripción', 'APLICA', 'NO APLICA']],
        theme: 'grid',
        body: body,
        headStyles: { fontStyle: 'bold', fillColor: [229, 231, 235], textColor: 0, fontSize: 8, halign: 'center' },
        styles: { fontSize: 8, cellPadding: 1, lineWidth: 0.1, lineColor: 0 },
        columnStyles: {
            0: { cellWidth: 'auto' },
            1: { halign: 'center', cellWidth: 20, fontStyle: 'bold' },
            2: { halign: 'center', cellWidth: 20, fontStyle: 'bold' },
        }
    });

    return doc.lastAutoTable.finalY;
};

export default function DynamicMantenimientoPreviewLoader({ acta }: { acta: ActaData }) {
    const [isDownloading, setIsDownloading] = useState(false);
    const { toast } = useToast();

    const handleDownload = async () => {
        setIsDownloading(true);
        toast({ title: 'Generando PDF...', description: 'Por favor, espera un momento.' });

        const doc = new jsPDF({ orientation: 'p', unit: 'mm', format: 'letter' }) as jsPDFWithAutoTable;
        const margin = 15;
        const pageWidth = doc.internal.pageSize.getWidth();
        const pageHeight = doc.internal.pageSize.getHeight();
        let y = margin;
        
        const [headerImgBase64, footerImgBase64] = await Promise.all([
          fetchImageAsBase64("https://i.ibb.co/JWCVcrS8/ECABEZADO.png"),
          fetchImageAsBase64("https://i.ibb.co/DP1q5CPw/PIE-DE-PAGINA-1.png")
        ]);

        const addHeaderAndFooter = () => {
            if (headerImgBase64) {
                const imgProps = doc.getImageProperties(headerImgBase64);
                const w = pageWidth; 
                const h = (imgProps.height * w) / imgProps.width;
                doc.addImage(headerImgBase64, 'PNG', 0, 0, w, h);
            }
             if (footerImgBase64) {
                const footerProps = doc.getImageProperties(footerImgBase64);
                const w = pageWidth;
                const h = (footerProps.height * w) / footerProps.width;
                doc.addImage(footerImgBase64, 'PNG', 0, pageHeight - h, w, h);
            }
        };
        
        addHeaderAndFooter();
        y = 35; // Start content below the header image

        doc.setFontSize(10);
        doc.setFont(undefined, 'bold');
        doc.text('FOR-TIC-02 FORMATO CHECKLIST DE MANTENIMIENTOS PREVENTIVOS', pageWidth / 2, y, { align: 'center' });
        y += 10;

        doc.setFontSize(9);
        doc.setFont(undefined, 'normal');
        const fechaMantenimiento = acta.fechaMantenimiento ? format(new Date(acta.fechaMantenimiento as string), "PPP", { locale: es }) : 'N/A';
        doc.text(`Fecha Mant.: ${fechaMantenimiento}`, margin, y);
        doc.text(`Consecutivo: ${acta.consecutivo || 'N/A'}`, pageWidth - margin, y, { align: 'right' });
        y += 10;

        (doc as any).autoTable({
            startY: y,
            head: [[{ content: 'Información del Usuario', styles: { fillColor: [220, 220, 220] } }]],
            body: [
                ['Nombre:', acta.nombreUsuario || ''],
                ['Cédula:', acta.cedula || ''],
                ['Cargo:', acta.cargo || ''],
                ['Sede:', acta.sede || ''],
            ],
            theme: 'grid',
            styles: { fontSize: 9, cellPadding: 1.5, lineWidth: 0.1, lineColor: [180, 180, 180] },
            headStyles: { fontStyle: 'bold', fontSize: 10, fillColor: [229, 231, 235], textColor: [0, 0, 0] },
            columnStyles: { 0: { fontStyle: 'bold', cellWidth: 30 } },
            margin: { left: margin, right: margin }
        });
        y = (doc as any).lastAutoTable.finalY + 5;

        (doc as any).autoTable({
            startY: y,
            head: [['Equipos']],
            body: [
                [['Tipo', 'Modelo', 'Serial', 'Placa']],
                ...(acta.equipos || []).map(e => [e.tipo, e.modelo, e.serial, e.placa]),
            ],
            theme: 'grid',
            styles: { fontSize: 9, cellPadding: 1.5, lineWidth: 0.1, lineColor: [180, 180, 180] },
            headStyles: { fontStyle: 'bold', fontSize: 10, fillColor: [229, 231, 235], textColor: [0, 0, 0] },
            didParseCell: (data: any) => {
                if(data.row.index === 0 && data.section === 'body') {
                    data.cell.styles.fontStyle = 'bold';
                    data.cell.styles.fillColor = [243, 244, 246];
                }
            },
            margin: { left: margin, right: margin }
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
