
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
import { hardwareSoftwareTasksList, conectividadTasksList, capacitacionTasksList, evidenciasTasksList } from '@/lib/schema';

// Extend the autotable types
interface jsPDFWithAutoTable extends jsPDF {
  autoTable: (options: any) => jsPDF;
  lastAutoTable: { finalY: number };
}


const fetchImageAsBase64 = async (url: string): Promise<string | null> => {
    if (!url) return null;
    try {
        if (url.startsWith('data:image')) {
            return url;
        }
        // Use a CORS proxy for external images if necessary, but try direct first.
        const response = await fetch(url);
        if (!response.ok) {
            console.error(`CORS-unabled fetch failed for image: ${url}. Status: ${response.statusText}`);
            // Fallback to a CORS proxy if direct fetch fails
            const proxyUrl = `https://images.weserv.nl/?url=${encodeURIComponent(url)}`;
            const proxyResponse = await fetch(proxyUrl);
             if (!proxyResponse.ok) {
                throw new Error(`Failed to fetch image via proxy: ${proxyResponse.statusText}`);
            }
            const blob = await proxyResponse.blob();
            return new Promise((resolve, reject) => {
                const reader = new FileReader();
                reader.onloadend = () => {
                    if (typeof reader.result === 'string') resolve(reader.result);
                    else reject(new Error("Failed to read file as Base64."));
                };
                reader.onerror = reject;
                reader.readAsDataURL(blob);
            });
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
    const head = [['Descripción', 'APLICA', 'NO APLICA']];
    const body = tasks.map(task => {
        const taskKey = task.replace(/[^a-zA-Z0-9_]/g, '_').toUpperCase();
        const taskData = data?.[taskKey];
        return [task, taskData?.aplica ? 'X' : '', taskData?.noAplica ? 'X' : ''];
    });

    doc.autoTable({
        startY: startY,
        head: [[{ content: title, colSpan: 3, styles: { fillColor: [31, 41, 55], textColor: 255, fontStyle: 'bold', halign: 'center' } }]],
        body: [],
        theme: 'grid',
        headStyles: { fontStyle: 'bold' }
    });

    doc.autoTable({
        startY: doc.lastAutoTable.finalY,
        head: head,
        body: body,
        theme: 'grid',
        headStyles: { fontStyle: 'bold', fillColor: [243, 244, 246] },
        columnStyles: {
            1: { halign: 'center', cellWidth: 20 },
            2: { halign: 'center', cellWidth: 20 },
        }
    });

    return doc.lastAutoTable.finalY;
};

export default function DynamicActaPreviewLoader({ acta }: { acta: ActaData }) {
    const [isDownloading, setIsDownloading] = useState(false);
    const { toast } = useToast();

    const handleDownload = async () => {
        setIsDownloading(true);
        toast({ title: 'Generando PDF...', description: 'Por favor, espera un momento.' });

        const doc = new jsPDF() as jsPDFWithAutoTable;
        const margin = 10;
        const pageHeight = doc.internal.pageSize.getHeight();
        let y = margin;
        let currentPage = 1;

        const addHeaderAndFooter = async (isFirstPage: boolean) => {
            const headerImg = await fetchImageAsBase64("https://i.ibb.co/3y0KP3t4/ECABEZADO-1.png");
            if (headerImg) {
                const imgProps = doc.getImageProperties(headerImg);
                const pdfWidth = doc.internal.pageSize.getWidth();
                const imgWidth = pdfWidth - margin * 2;
                const imgHeight = (imgProps.height * imgWidth) / imgProps.width;
                doc.addImage(headerImg, 'PNG', margin, margin, imgWidth, imgHeight);
                if(isFirstPage) y = margin + imgHeight + 5;
            }
            
            const footerImg = await fetchImageAsBase64("https://i.ibb.co/DP1q5CPw/PIE-DE-PAGINA-1.png");
            if (footerImg) {
                const imgProps = doc.getImageProperties(footerImg);
                const pdfWidth = doc.internal.pageSize.getWidth();
                const imgWidth = pdfWidth;
                const imgHeight = (imgProps.height * imgWidth) / imgProps.width;
                doc.addImage(footerImg, 'PNG', 0, pageHeight - imgHeight, imgWidth, imgHeight);
            }
        };
        
        await addHeaderAndFooter(true);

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

        (doc as any).autoTable({
            startY: y,
            head: [[{ content: 'Información del Usuario', colSpan: 2, styles: { fillColor: [220, 220, 220] } }]],
            body: [['Nombre:', acta.nombreUsuario || ''], ['Cédula:', acta.cedula || ''], ['Cargo:', acta.cargo || ''], ['Sede:', acta.sede || '']],
            theme: 'grid', headStyles: { fontStyle: 'bold' }
        });
        y = (doc as any).lastAutoTable.finalY + 5;

        (doc as any).autoTable({
            startY: y,
            head: [[{ content: 'Equipos', colSpan: 4, styles: { fillColor: [220, 220, 220] } }]],
            body: [['Tipo', 'Modelo', 'Serial', 'Placa'], ...(acta.equipos || []).map(e => [e.tipo, e.modelo, e.serial, e.placa])],
            theme: 'grid', headStyles: { fontStyle: 'bold' }
        });
        y = (doc as any).lastAutoTable.finalY + 5;
        
        y = drawTaskTable(doc, 'HARDWARE - SOFTWARE', hardwareSoftwareTasksList, acta.hardwareSoftwareTasks, y);
        y = drawTaskTable(doc, 'CONECTIVIDAD - DATACENTER', conectividadTasksList, acta.conectividadTasks, y + 5);
        y = drawTaskTable(doc, 'CAPACITACION Y ORIENTACION', capacitacionTasksList, acta.capacitacionTasks, y + 5);
        
        // Check if a new page is needed
        if (y + 60 > pageHeight) { // 60 is an arbitrary value for the next sections
            doc.addPage();
            currentPage++;
            await addHeaderAndFooter(false);
            y = margin + 30; // Reset y position for new page
        }
        
        y = drawTaskTable(doc, 'EVIDENCIAS', evidenciasTasksList, acta.evidenciasTasks, y + 5);

        (doc as any).autoTable({
            startY: y + 5,
            head: [[{ content: "OBSERVACIONES", styles: { fillColor: [31, 41, 55], textColor: 255, fontStyle: 'bold' } }]],
            body: [[{ content: acta.observaciones || '', styles: { minCellHeight: 30 } }]],
            theme: 'grid',
        });
        y = (doc as any).lastAutoTable.finalY + 10;
        
        const firmaRecibiBase64 = await fetchImageAsBase64(acta.firmaRecibiFirma || '');
        const firmaEntregaBase64 = await fetchImageAsBase64(acta.firmaEntregaFirma || '');
        
        const signatureTableBody = [
            [
                { content: firmaRecibiBase64 ? { image: firmaRecibiBase64, width: 60, height: 20 } : '', styles: { minCellHeight: 25, halign: 'center' } },
                { content: firmaEntregaBase64 ? { image: firmaEntregaBase64, width: 60, height: 20 } : '', styles: { minCellHeight: 25, halign: 'center' } }
            ],
            [
                { content: `________________________\n${acta.firmaRecibiNombre || 'Recibí a Conformidad'}`, styles: { halign: 'center' } },
                { content: `________________________\n${acta.firmaEntregaNombre || 'Entregué a Conformidad'}`, styles: { halign: 'center' } }
            ]
        ];

        (doc as any).autoTable({
            startY: y,
            body: signatureTableBody,
            theme: 'plain',
            styles: { cellPadding: 2, halign: 'center' }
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
