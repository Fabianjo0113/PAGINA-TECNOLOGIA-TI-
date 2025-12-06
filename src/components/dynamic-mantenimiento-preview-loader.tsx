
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
            const doc = new jsPDF('p', 'mm', 'a4') as jsPDFWithAutoTable;
            const margin = 10;
            const pageWidth = doc.internal.pageSize.getWidth();
            let yPos = 0; 
            
            const [headerImgBase64, footerImgBase64, firmaRecibiBase64, firmaEntregaBase64] = await Promise.all([
                fetchImageAsBase64("https://i.ibb.co/JWCVcrS8/ECABEZADO.png"),
                fetchImageAsBase64("https://i.ibb.co/4w1zvJKL/pie-de-pagina.png"),
                fetchImageAsBase64(acta.firmaRecibiFirma || ''),
                fetchImageAsBase64(acta.firmaEntregaFirma || ''),
            ]);
            
             const addHeaderAndFooter = (docInstance: jsPDF) => {
                 if (headerImgBase64) {
                    const imgProps = docInstance.getImageProperties(headerImgBase64);
                    const imgWidth = pageWidth;
                    const imgHeight = (imgProps.height * imgWidth) / imgProps.width;
                    docInstance.addImage(headerImgBase64, 'PNG', 0, 0, imgWidth, imgHeight);
                    return imgHeight;
                }
                return 20;
            };

            const drawFooter = (docInstance: jsPDF) => {
                if (footerImgBase64) {
                    const footerProps = docInstance.getImageProperties(footerImgBase64);
                    const footerWidth = pageWidth;
                    const footerHeight = (footerProps.height * footerWidth) / footerProps.width;
                    docInstance.addImage(footerImgBase64, 'PNG', 0, docInstance.internal.pageSize.getHeight() - footerHeight, footerWidth, footerHeight);
                }
            };
            
            const checkAndAddPageStuff = (docInstance: jsPDFWithAutoTable, currentY: number) => {
              const pageHeight = docInstance.internal.pageSize.getHeight();
              if (currentY > pageHeight - 30) {
                drawFooter(docInstance);
                docInstance.addPage();
                const newHeaderHeight = addHeaderAndFooter(docInstance);
                return newHeaderHeight + 2;
              }
              return currentY;
            };

            // ---- PAGE 1 ----
            let headerHeight = addHeaderAndFooter(doc);
            yPos = headerHeight + 2; 

            doc.setFontSize(10);
            doc.setFont(undefined, 'bold');
            doc.text('FOR-TIC-02 FORMATO CHECKLIST DE MANTENIMIENTOS PREVENTIVOS', pageWidth / 2, yPos, { align: 'center' });
            yPos += 5;

            // User Info and Date Tables (side by side)
            const dateTableWidth = (pageWidth - margin * 2) * 0.3;
            const userInfoTableWidth = (pageWidth - margin * 2) * 0.7;
            
            doc.autoTable({
                startY: yPos,
                body: [
                    [{ content: 'FECHA', styles: { fontStyle: 'bold', halign: 'center' }, rowSpan: 2 }, 'AÑO', 'MES', 'DIA'],
                    [formatDatePart(acta.fechaMantenimiento, 'year'), formatDatePart(acta.fechaMantenimiento, 'month'), formatDatePart(acta.fechaMantenimiento, 'day')],
                    [{ content: `Semestre:`, styles: { fontStyle: 'bold' } }, { content: acta.semestre || '', colSpan: 3 }],
                ],
                tableWidth: dateTableWidth,
                margin: { left: margin },
                theme: 'grid', styles: { fontSize: 8, cellPadding: 1, lineWidth: 0.1, lineColor: 0, halign: 'center' },
            });

            doc.autoTable({
                startY: yPos,
                body: [
                    [{ content: `Nombre de Usuario:`, styles: { fontStyle: 'bold' } }, { content: acta.nombreUsuario || '' }, { content: `Cedula:`, styles: { fontStyle: 'bold' } }, { content: acta.cedula || '' }],
                    [{ content: `Cargo:`, styles: { fontStyle: 'bold' } }, { content: acta.cargo || '' }, { content: `Nivel:`, styles: { fontStyle: 'bold' } }, { content: acta.nivel || '' }],
                    [{ content: `Sede:`, styles: { fontStyle: 'bold' } }, { content: acta.sede || '' }, { content: `Piso:`, styles: { fontStyle: 'bold' } }, { content: acta.piso || '' }],
                    [{ content: `Teléfono:`, styles: { fontStyle: 'bold' } }, { content: acta.tel || '', colSpan: 3 }],
                ],
                tableWidth: userInfoTableWidth,
                margin: { left: margin + dateTableWidth + 2 },
                theme: 'grid', styles: { fontSize: 8, cellPadding: 1, lineWidth: 0.1, lineColor: 0 },
            });

            yPos = (doc as any).lastAutoTable.finalY + 3;
            
            // Equipment Data Table
            const equiposMap = new Map((acta.equipos || []).map(e => [e.tipo?.toUpperCase(), e]));
            const requiredEquipmentTypes = ['ESCRITORIO', 'MONITOR', 'IMPRESORA'];
            const equiposBody: any[][] = [];

            requiredEquipmentTypes.forEach(tipo => {
                const equipo = equiposMap.get(tipo);
                equiposBody.push([
                    { content: `${tipo}:`, styles: { fontStyle: 'bold', fillColor: [243, 244, 246] } },
                    `Modelo: ${equipo?.modelo || ''}`,
                    `Serial: ${equipo?.serial || ''}`,
                    `Placa: ${equipo?.placa || ''}`,
                ]);
            });

            const componentesText = Object.entries(acta.componentes || {})
                .map(([key, value]) => `${key} ${value ? '[X]' : '[ ]'}`)
                .join('   ');
            equiposBody.push([
                { content: 'Componentes', styles: { fontStyle: 'bold', fillColor: [243, 244, 246] } },
                { content: componentesText, colSpan: 3 }
            ]);

            equiposBody.push([
                { content: 'NOVEDAD ENCONTRADA:', styles: { fontStyle: 'bold', fillColor: [243, 244, 246], valign: 'top' } },
                { content: acta.novedadEncontrada || '', colSpan: 3, styles: { minCellHeight: 20 } }
            ]);

            doc.autoTable({
                startY: yPos,
                head: [[{ content: 'Datos del Equipo y dispositivos', colSpan: 4, styles: { fillColor: [31, 41, 55], textColor: 255, fontStyle: 'bold', halign: 'center' } }]],
                body: equiposBody,
                theme: 'grid', styles: { fontSize: 8, cellPadding: 1, lineWidth: 0.1, lineColor: 0 },
                margin: { left: margin, right: margin },
                didParseCell: (data) => { if (data.section === 'body' && data.column.index === 0) { data.cell.styles.fillColor = '#F3F4F6'; } },
                columnStyles: { 0: { cellWidth: 35 } }
            });
            yPos = (doc as any).lastAutoTable.finalY;

            // Task Tables
            const generateTaskTable = (title: string, tasks: string[], data: any) => {
                const body = tasks.map(task => {
                    const taskKey = task.replace(/[^a-zA-Z0-9_]/g, '_').toUpperCase();
                    const taskData = data?.[taskKey];
                    return [task, taskData?.aplica ? 'X' : '', taskData?.noAplica ? 'X' : ''];
                });
                doc.autoTable({
                    startY: yPos + 2,
                    head: [[
                        { content: title, styles: { fillColor: [31, 41, 55], textColor: 255, fontStyle: 'bold', halign: 'center' } },
                        { content: 'APLICA', styles: { fillColor: [243, 244, 246], textColor: 0, fontStyle: 'bold', halign: 'center' } },
                        { content: 'NO APLICA', styles: { fillColor: [243, 244, 246], textColor: 0, fontStyle: 'bold', halign: 'center' } },
                    ]],
                    body: body,
                    theme: 'grid',
                    styles: { fontSize: 8, cellPadding: 1, lineWidth: 0.1, lineColor: 0 },
                    columnStyles: { 1: { cellWidth: 20, halign: 'center' }, 2: { cellWidth: 20, halign: 'center' } },
                    margin: { left: margin, right: margin },
                    pageBreak: 'auto',
                    didDrawPage: (data) => {
                        // Redraw header and footer on new pages
                        if (data.pageNumber > 1) {
                            addHeaderAndFooter(doc);
                        }
                        drawFooter(doc);
                    }
                });
                yPos = (doc as any).lastAutoTable.finalY;
            };

            generateTaskTable('HARDWARE - SOFTWARE', hardwareSoftwareTasksList, acta.hardwareSoftwareTasks);
            yPos = checkAndAddPageStuff(doc, yPos);
            generateTaskTable('CONECTIVIDAD - DATACENTER', conectividadTasksList, acta.conectividadTasks);
            yPos = checkAndAddPageStuff(doc, yPos);
            generateTaskTable('CAPACITACION Y ORIENTACION', capacitacionTasksList, acta.capacitacionTasks);
            drawFooter(doc);

            // ---- PAGE 2 ----
            doc.addPage();
            headerHeight = addHeaderAndFooter(doc);
            yPos = headerHeight + 2;

            generateTaskTable('EVIDENCIAS', evidenciasTasksList, acta.evidenciasTasks);

            // Observations
            doc.autoTable({
                startY: yPos + 2,
                head: [[{ content: 'OBSERVACIONES', styles: { fillColor: [31, 41, 55], textColor: 255, fontStyle: 'bold', halign: 'center' } }]],
                body: [[{ content: acta.observaciones || '', styles: { minCellHeight: 40, valign: 'top' } }]],
                theme: 'grid', styles: { fontSize: 8 }, margin: { left: margin, right: margin }
            });
            yPos = (doc as any).lastAutoTable.finalY;
            
            // Signatures
            const signatureTableY = yPos + 5;
            doc.autoTable({
                startY: signatureTableY,
                body: [
                    [{ content: '', styles: { minCellHeight: 30 } }, { content: '', styles: { minCellHeight: 30 } }],
                    [{ content: `${acta.firmaRecibiNombre || ''}\nRecibí a conformidad`, styles: { fontStyle: 'bold', halign: 'center' } }, { content: `${acta.firmaEntregaNombre || ''}\nEntregué a conformidad`, styles: { fontStyle: 'bold', halign: 'center' } }],
                ],
                theme: 'grid',
                styles: { fontSize: 8, lineWidth: 0.1, lineColor: 0, cellPadding: 2 },
                margin: { left: margin, right: margin },
                didDrawCell: (data) => {
                    if (data.row.index === 0) { // Only for the first row (the signature box)
                        const firmaBase64 = data.column.index === 0 ? firmaRecibiBase64 : firmaEntregaBase64;
                        if (firmaBase64) {
                            try {
                                const imgProps = doc.getImageProperties(firmaBase64);
                                const imgHeight = 20;
                                const imgWidth = (imgProps.width * imgHeight) / imgProps.height;
                                const x = data.cell.x + (data.cell.width - imgWidth) / 2;
                                const y = data.cell.y + (data.cell.height - imgHeight) / 2 - 5;
                                doc.addImage(firmaBase64, 'PNG', x, y, imgWidth, imgHeight);
                            } catch (e) {
                                console.error(`Error adding signature image:`, e);
                            }
                        }
                    }
                },
            });
            drawFooter(doc);
            
            // --- SAVE ---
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
