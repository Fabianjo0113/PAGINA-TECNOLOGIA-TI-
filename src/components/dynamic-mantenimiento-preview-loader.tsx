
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
import { hardwareSoftwareTasksList, conectividadTasksList, capacitacionTasksList, evidenciasTasksList } from '@/lib/schema';

// Extend the jsPDF interface to include autoTable
interface jsPDFWithAutoTable extends jsPDF {
  autoTable: (options: UserOptions) => jsPDF;
}

const fetchImageAsBase64 = async (url: string): Promise<string | null> => {
    if (!url) return null;
    try {
        if (url.startsWith('data:image')) return url;
        
        const proxyUrl = `https://images.weserv.nl/?url=${encodeURIComponent(url)}`;
        const response = await fetch(proxyUrl);
        if (!response.ok) {
             console.error(`Proxy fetch failed for ${url}. Status: ${response.status} ${response.statusText}`);
             return null;
        }
         const proxyBlob = await response.blob();
         return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onloadend = () => typeof reader.result === 'string' ? resolve(reader.result) : reject(new Error("Failed to read blob."));
            reader.onerror = reject;
            reader.readAsDataURL(proxyBlob);
        });
    } catch (error) {
        console.error("Error fetching or converting image:", error);
        return null;
    }
};

const formatDatePart = (date: any, part: 'year' | 'month' | 'day') => {
    if (!date) return ' ';
    try {
        const dateObj = typeof date === 'string' || date instanceof Date ? new Date(date) : date.toDate();
        if (isNaN(dateObj.getTime())) return ' ';
        if (part === 'year') return format(dateObj, 'yyyy');
        if (part === 'month') return format(dateObj, 'MM');
        if (part === 'day') return format(dateObj, 'dd');
    } catch {
        return ' ';
    }
    return ' ';
};

export default function DynamicMantenimientoPreviewLoader({ acta }: { acta: ActaData }) {
    const [isDownloading, setIsDownloading] = useState(false);
    const { toast } = useToast();

    const handleDownload = async () => {
        setIsDownloading(true);
        toast({ title: 'Generando PDF...', description: 'Por favor, espera.' });

        try {
            const doc = new jsPDF() as jsPDFWithAutoTable;
            const margin = 10;
            const pageWidth = doc.internal.pageSize.getWidth();
            let yPos = 10; // Start position
            
            const [headerImgBase64, footerImgBase64, firmaRecibiBase64, firmaEntregaBase64] = await Promise.all([
                fetchImageAsBase64("https://i.ibb.co/JWCVcrS8/ECABEZADO.png"),
                fetchImageAsBase64("https://i.ibb.co/4w1zvJKL/pie-de-pagina.png"),
                fetchImageAsBase64(acta.firmaRecibiFirma || ''),
                fetchImageAsBase64(acta.firmaEntregaFirma || ''),
            ]);
            
            const addHeaderAndFooter = () => {
                if (headerImgBase64) {
                    const imgProps = doc.getImageProperties(headerImgBase64);
                    const imgWidth = pageWidth;
                    const imgHeight = (imgProps.height * imgWidth) / imgProps.width;
                    doc.addImage(headerImgBase64, 'PNG', 0, 0, imgWidth, imgHeight);
                }
                if (footerImgBase64) {
                    const footerProps = doc.getImageProperties(footerImgBase64);
                    const footerWidth = pageWidth;
                    const footerHeight = (footerProps.height * footerWidth) / footerProps.width;
                    doc.addImage(footerImgBase64, 'PNG', 0, doc.internal.pageSize.getHeight() - footerHeight, footerWidth, footerHeight);
                }
            };
            
            const checkAndAddPageStuff = (currentY: number) => {
                const pageHeight = doc.internal.pageSize.getHeight();
                if (currentY > pageHeight - 30) { // Check if space is enough before adding content
                    doc.addPage();
                    addHeaderAndFooter();
                    return 40; // New Y position for new page
                }
                return currentY;
            };

            // --- PAGE 1 ---
            addHeaderAndFooter();
            yPos = 40;

            doc.setFontSize(10);
            doc.setFont(undefined, 'bold');
            doc.text('FOR-TIC-02 FORMATO CHECKLIST DE MANTENIMIENTOS PREVENTIVOS', pageWidth / 2, yPos, { align: 'center' });
            yPos += 5;

            // Date and User Info Tables
            doc.autoTable({
                startY: yPos,
                body: [
                    [{ content: `Nombre de Usuario:`, styles: { fontStyle: 'bold' } }, { content: acta.nombreUsuario || '' }, { content: `Cedula:`, styles: { fontStyle: 'bold' } }, { content: acta.cedula || '' }],
                    [{ content: `Cargo:`, styles: { fontStyle: 'bold' } }, { content: acta.cargo || '' }, { content: `Nivel:`, styles: { fontStyle: 'bold' } }, { content: acta.nivel || '' }],
                    [{ content: `Sede:`, styles: { fontStyle: 'bold' } }, { content: acta.sede || '' }, { content: `Piso:`, styles: { fontStyle: 'bold' } }, { content: acta.piso || '' }],
                    [{ content: `Teléfono:`, styles: { fontStyle: 'bold' } }, { content: acta.tel || '', colSpan: 3 }],
                ],
                tableWidth: (pageWidth - margin * 2) * 0.7,
                margin: { left: margin + (pageWidth - margin * 2) * 0.3 },
                theme: 'grid', styles: { fontSize: 8, cellPadding: 1, lineWidth: 0.1, lineColor: 0 },
            });
            doc.autoTable({
                startY: yPos,
                body: [
                    [{ content: 'FECHA', styles: { fontStyle: 'bold', halign: 'center' }, rowSpan: 2 }, { content: 'AÑO' }, { content: 'MES' }, { content: 'DIA' }],
                    [formatDatePart(acta.fechaMantenimiento, 'year'), formatDatePart(acta.fechaMantenimiento, 'month'), formatDatePart(acta.fechaMantenimiento, 'day')],
                    [{ content: `Semestre:`, styles: { fontStyle: 'bold' } }, { content: acta.semestre || '', colSpan: 3 }],
                ],
                tableWidth: (pageWidth - margin * 2) * 0.28,
                margin: { left: margin },
                theme: 'grid', styles: { fontSize: 8, cellPadding: 1, lineWidth: 0.1, lineColor: 0, halign: 'center' },
            });
            yPos = (doc as any).lastAutoTable.finalY + 5;
            
            // Equipment Table Body Construction
            const equiposBody: any[][] = [];
            const requiredEquipmentTypes = ['ESCRITORIO', 'MONITOR', 'IMPRESORA'];

            requiredEquipmentTypes.forEach(tipo => {
                const equipo = (acta.equipos || []).find(e => e.tipo?.toUpperCase() === tipo);
                equiposBody.push([
                    { content: `${tipo}:`, styles: { fontStyle: 'bold', fillColor: [243, 244, 246] } },
                    `Modelo: ${equipo?.modelo || ''}`,
                    `Serial: ${equipo?.serial || ''}`,
                    `Placa: ${equipo?.placa || ''}`,
                ]);
            });

            // Componentes
            const componentesText = Object.entries(acta.componentes || {})
                .map(([key, value]) => `${key} ${value ? '[X]' : '[ ]'}`)
                .join('   ');
            equiposBody.push([
                { content: 'Componentes', styles: { fontStyle: 'bold', fillColor: [243, 244, 246] } },
                { content: componentesText, colSpan: 3 }
            ]);

            // Novedad Encontrada
            equiposBody.push([
                { content: 'NOVEDAD ENCONTRADA:', styles: { fontStyle: 'bold', fillColor: [243, 244, 246] } },
                { content: acta.novedadEncontrada || '', colSpan: 3, styles: { minCellHeight: 20 } }
            ]);
            
            doc.autoTable({
                startY: yPos,
                head: [[{ content: 'Datos del Equipo y dispositivos', colSpan: 4, styles: { fillColor: [29, 41, 57], textColor: 255, fontStyle: 'bold', halign: 'center' } }]],
                body: equiposBody,
                theme: 'grid', styles: { fontSize: 8, cellPadding: 1, lineWidth: 0.1, lineColor: 0 },
                margin: { left: margin, right: margin },
                didParseCell: (data) => {
                  if (data.section === 'body' && data.column.index === 0) {
                      data.cell.styles.fontStyle = 'bold';
                      data.cell.styles.fillColor = '#F3F4F6';
                  }
                },
                columnStyles: {
                    0: { cellWidth: 35 },
                }
            });
            yPos = (doc as any).lastAutoTable.finalY;
            
            const generateTaskTable = (title: string, tasks: string[], data: any) => {
                let finalY = (doc as any).lastAutoTable.finalY || yPos;
                finalY = checkAndAddPageStuff(finalY);
                finalY += 2;


                doc.autoTable({
                    startY: finalY,
                    head: [[{ content: title, styles: { fillColor: [29, 41, 57], textColor: 255, fontStyle: 'bold', halign: 'center' } }]],
                    margin: { left: margin, right: margin },
                    styles: { fontSize: 8 },
                });
                
                doc.autoTable({
                    head: [['Descripción', 'APLICA', 'NO APLICA']],
                    body: tasks.map(task => {
                        const taskKey = task.replace(/[^a-zA-Z0-9_]/g, '_').toUpperCase();
                        const taskData = data?.[taskKey];
                        return [task, taskData?.aplica ? 'X' : '', taskData?.noAplica ? 'X' : ''];
                    }),
                    startY: (doc as any).lastAutoTable.finalY,
                    theme: 'grid',
                    headStyles: { fillColor: [243, 244, 246], textColor: 0, fontStyle: 'bold', lineWidth: 0.1, lineColor: 0 },
                    styles: { fontSize: 8, cellPadding: 1, lineWidth: 0.1, lineColor: 0 },
                    columnStyles: { 1: { cellWidth: 20, halign: 'center' }, 2: { cellWidth: 20, halign: 'center' } },
                    margin: { left: margin, right: margin },
                    pageBreak: 'auto',
                });
                yPos = (doc as any).lastAutoTable.finalY;
            };

            generateTaskTable('HARDWARE - SOFTWARE', hardwareSoftwareTasksList, acta.hardwareSoftwareTasks);
            
            generateTaskTable('CONECTIVIDAD - DATACENTER', conectividadTasksList, acta.conectividadTasks);

            // Check if we need to start a new page
            yPos = checkAndAddPageStuff(yPos);
            
            generateTaskTable('CAPACITACION Y ORIENTACION', capacitacionTasksList, acta.capacitacionTasks);
            yPos = (doc as any).lastAutoTable.finalY;
            yPos = checkAndAddPageStuff(yPos);

            generateTaskTable('EVIDENCIAS', evidenciasTasksList, acta.evidenciasTasks);
            yPos = (doc as any).lastAutoTable.finalY;
            yPos = checkAndAddPageStuff(yPos);


            // Observations
            doc.autoTable({
                startY: yPos + 2,
                head: [[{ content: 'OBSERVACIONES', styles: { fillColor: [29, 41, 57], textColor: 255, fontStyle: 'bold', halign: 'center' } }]],
                body: [[{ content: acta.observaciones || '', styles: { minCellHeight: 40, valign: 'top' } }]],
                theme: 'grid', styles: { fontSize: 8 },
                margin: { left: margin, right: margin }
            });
            yPos = (doc as any).lastAutoTable.finalY;
            
            // Signatures
            const firmaRecibiHeight = firmaRecibiBase64 ? (doc.getImageProperties(firmaRecibiBase64).height * 40) / doc.getImageProperties(firmaRecibiBase64).width : 0;
            const firmaEntregaHeight = firmaEntregaBase64 ? (doc.getImageProperties(firmaEntregaBase64).height * 40) / doc.getImageProperties(firmaEntregaBase64).width : 0;

            yPos = checkAndAddPageStuff(yPos + 10);

            doc.autoTable({
                startY: yPos,
                body: [
                    [
                        { content: firmaRecibiBase64 ? { image: firmaRecibiBase64, width: 40, height: firmaRecibiHeight } : 'Firma no disponible', styles: { minCellHeight: 30, halign: 'center', valign: 'middle' } },
                        { content: firmaEntregaBase64 ? { image: firmaEntregaBase64, width: 40, height: firmaEntregaHeight } : 'Firma no disponible', styles: { minCellHeight: 30, halign: 'center', valign: 'middle' } },
                    ],
                    [
                        { content: `${acta.firmaRecibiNombre || ''}\nRecibí a conformidad`, styles: { fontStyle: 'bold', halign: 'center', cellPadding: { top: 2 } } },
                        { content: `${acta.firmaEntregaNombre || ''}\nEntregué a conformidad`, styles: { fontStyle: 'bold', halign: 'center', cellPadding: { top: 2 } } },
                    ],
                ],
                theme: 'grid',
                styles: { fontSize: 8, lineWidth: 0.1, lineColor: 0 },
                margin: { left: margin, right: margin },
            });


            const safeConsecutivo = acta.consecutivo ? acta.consecutivo.replace(/[^a-zA-Z0-9-_]/g, '_') : 'acta';
            doc.save(`acta-${safeConsecutivo}.pdf`);
            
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

    