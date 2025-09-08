
"use client";

import type { ActaData } from '@/lib/schema';
import { ActaForm } from '@/components/acta-form';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Download, Loader2, FileText } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { useToast } from "@/hooks/use-toast";
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import type { UserOptions } from 'jspdf-autotable';
import { format } from 'date-fns';
import { hardwareSoftwareTasksList, conectividadTasksList, capacitacionTasksList, evidenciasTasksList, ComponentesEnum, sanitizeTaskKey } from '@/lib/schema';

// Extend jsPDF with the autoTable plugin
interface jsPDFWithAutoTable extends jsPDF {
  autoTable: (options: UserOptions) => jsPDF;
}

interface ActaPreviewClientProps {
  acta: ActaData & { id: string };
}

const fetchImageAsBase64 = async (url: string): Promise<string | null> => {
    if (!url || !url.startsWith('data:image')) {
        return null;
    }
    try {
        // No need to fetch if it's already a data URL
        return url;
    } catch (error) {
        console.error("Error processing image data URL:", error);
        return null;
    }
};


export default function ActaPreviewClient({ acta }: ActaPreviewClientProps) {
  const { toast } = useToast();
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);

  const handleDownloadPdf = async () => {
    setIsDownloadingPdf(true);
    toast({ title: "Generando PDF...", description: "Esto puede tardar un momento." });

    try {
        const pdf = new jsPDF({
            orientation: 'p',
            unit: 'mm',
            format: 'letter'
        }) as jsPDFWithAutoTable;

        const margin = 10;
        const pageWidth = pdf.internal.pageSize.getWidth();
        const pageHeight = pdf.internal.pageSize.getHeight();
        
        // --- Image fetching ---
        const [headerImgBase64, footerImgBase64, firmaRecibiImg, firmaEntregaImg] = await Promise.all([
            fetchImageAsBase64("https://i.ibb.co/DZ4D1TL/ECABEZADO.png"),
            fetchImageAsBase64("https://i.ibb.co/QvCJdFVB/Presentaci-n1we.png"),
            fetchImageAsBase64(acta.firmaRecibiFirma || ''),
            fetchImageAsBase64(acta.firmaEntregaFirma || '')
        ]);
        
        const headerHeight = headerImgBase64 ? 23 : 0;
        const footerHeight = footerImgBase64 ? 15 : 0;
        const pageContentHeight = pageHeight - headerHeight - footerHeight - 15;

        // --- Page Content Drawing Logic ---
        const addPageContent = () => {
             if (headerImgBase64) {
                pdf.addImage(headerImgBase64, 'PNG', margin, 5, pageWidth - margin * 2, headerHeight);
            }
            pdf.setFontSize(8);
            pdf.text('FOR-TIC-02 FORMATO CHECKLIST DE MANTENIMIENTOS PREVENTIVOS 2', pageWidth / 2, 31, { align: 'center' });
            
            if (footerImgBase64) {
                const footerY = pageHeight - footerHeight - 5;
                pdf.addImage(footerImgBase64, 'PNG', margin, footerY, pageWidth - margin * 2, footerHeight);
            }
        };

        // --- Initial Page ---
        addPageContent();
        let y = 35;

        // --- Info Table ---
        const fechaMantenimiento = acta.fechaMantenimiento ? new Date(acta.fechaMantenimiento) : null;
        
         const fechaTableData = {
          body: [
            [{ content: 'AÑO', styles: { fontStyle: 'bold', halign: 'center', fillColor: [230,230,230] } }, { content: 'MES', styles: { fontStyle: 'bold', halign: 'center', fillColor: [230,230,230] } }, { content: 'DIA', styles: { fontStyle: 'bold', halign: 'center', fillColor: [230,230,230] } }],
            [
              fechaMantenimiento ? format(fechaMantenimiento, 'yyyy') : '',
              fechaMantenimiento ? format(fechaMantenimiento, 'MM') : '',
              fechaMantenimiento ? format(fechaMantenimiento, 'dd') : ''
            ]
          ],
          styles: { cellPadding: 0.5, halign: 'center', fontSize: 8 },
        };

        const semestreTableData = {
          body: [[{ content: `Semestre: ${acta.semestre || ''}`, styles: { cellPadding: { top: 1, bottom: 1, left: 2, right: 2 } } }]],
          styles: { fontSize: 8 },
        };
        
        const leftColumnBody = [
            [{ content: 'FECHA', rowSpan: 2, styles: { fontStyle: 'bold', fillColor: [230, 230, 230], valign: 'middle', halign: 'center' } }, { body: [fechaTableData], styles: {cellPadding: 0} }],
            [ { body: [semestreTableData], styles: {cellPadding: 0} }]
        ];

        const rightColumnBody = [
          [
            { content: 'Nombre de Usuario:', styles: { fontStyle: 'bold', fillColor: [230, 230, 230] } }, { content: acta.nombreUsuario || '', colSpan: 3 },
            { content: 'Cédula:', styles: { fontStyle: 'bold', fillColor: [230, 230, 230] } }, { content: acta.cedula || '' }
          ],
          [
            { content: 'Cargo:', styles: { fontStyle: 'bold', fillColor: [230, 230, 230] } }, { content: acta.cargo || '', colSpan: 3 },
            { content: 'Nivel:', styles: { fontStyle: 'bold', fillColor: [230, 230, 230] } }, { content: acta.nivel || '' }
          ],
          [
            { content: 'Sede:', styles: { fontStyle: 'bold', fillColor: [230, 230, 230] } }, { content: acta.sede || '', colSpan: 2 },
            { content: 'Piso:', styles: { fontStyle: 'bold', fillColor: [230, 230, 230] } }, { content: acta.piso || '' },
            { content: 'Tel:', styles: { fontStyle: 'bold', fillColor: [230, 230, 230] } }, { content: acta.tel || '' }
          ],
        ];

        pdf.autoTable({
          startY: y,
          body: [[{ body: leftColumnBody, theme: 'grid' }, { body: rightColumnBody, theme: 'grid' }]],
          theme: 'plain',
          styles: { fontSize: 8, cellPadding: 0.5, lineWidth: 0.1, lineColor: 100 },
          columnStyles: { 0: { cellWidth: 55 }, 1: { cellWidth: 131 } }
        });
        
        y = pdf.autoTable.previous.finalY + 3;
        
        // --- Equipos Table ---
        pdf.autoTable({
            startY: y,
            theme: 'grid',
            head: [[{ content: 'Datos del Equipo y dispositivos', colSpan: 4, styles: { halign: 'center', fillColor: [220,220,220], fontStyle: 'bold' }}]],
            body: acta.equipos?.map(eq => [
                { content: eq.tipo.replace(/_/g, ' ') + ':', styles: { fontStyle: 'bold' } }, 
                { content: `Modelo: ${eq.modelo || ''}` },
                { content: `Serial: ${eq.serial || ''}` },
                { content: `Placa: ${eq.placa || ''}` }
            ]) || [],
            styles: { fontSize: 8, cellPadding: 1, lineWidth: 0.1, lineColor: 100 },
        });

        y = pdf.autoTable.previous.finalY;

        // --- Componentes Table ---
        const componentesBody = [
          ComponentesEnum.map(comp => `${comp}: ${acta.componentes?.[comp] ? 'X' : ''}`),
          [{ content: `NOVEDAD ENCONTRADA: ${acta.novedadEncontrada || 'NINGUNA'}`, colSpan: ComponentesEnum.length, styles: { cellPadding: 1, minCellHeight: 10 } }]
        ];
        pdf.autoTable({
            startY: y,
            theme: 'grid',
            head: [[{ content: 'Componentes', colSpan: ComponentesEnum.length, styles: { halign: 'center', fillColor: [220,220,220], fontStyle: 'bold' } }]],
            body: componentesBody,
            styles: { fontSize: 8, cellPadding: 1, lineWidth: 0.1, lineColor: 100 },
            bodyStyles: { halign: 'center' }
        });

        y = pdf.autoTable.previous.finalY + 5;


        // --- Checklists ---
        const createTaskTable = (title: string, tasks: string[], data: any, startY: number) => {
            const body = tasks.map(task => {
                const key = sanitizeTaskKey(task);
                return [task, data[key]?.aplica ? 'X' : '', data[key]?.noAplica ? 'X' : ''];
            });
            
            const autoTableConfig: UserOptions = {
                startY: startY,
                head: [
                    [{ content: title, colSpan: 3, styles: { halign: 'center', fillColor: [220,220,220], fontStyle: 'bold' } }],
                    ['Descripción', 'APLICA', 'NO APLICA']
                ],
                body: body,
                theme: 'grid', styles: { fontSize: 8, cellPadding: 1, lineWidth: 0.1, lineColor: 100 }, columnStyles: { 1: { halign: 'center', cellWidth: 15 }, 2: { halign: 'center', cellWidth: 20 } },
                margin: { left: margin, right: margin, top: headerHeight + 15 },
                didDrawPage: addPageContent
            };
            pdf.autoTable(autoTableConfig);
            return pdf.autoTable.previous.finalY + 5;
        };

        y = createTaskTable('HARDWARE - SOFTWARE', hardwareSoftwareTasksList, acta.hardwareSoftwareTasks, y);
        y = createTaskTable('CONECTIVIDAD - DATACENTER', conectividadTasksList, acta.conectividadTasks, y);
        y = createTaskTable('CAPACITACION Y ORIENTACION', capacitacionTasksList, acta.capacitacionTasks, y);
        y = createTaskTable('EVIDENCIAS', evidenciasTasksList, acta.evidenciasTasks, y);

        // --- Observaciones & Signatures ---
        pdf.autoTable({
            startY: y,
            head: [[{ content: 'OBSERVACIONES', styles: { fillColor: [220,220,220], fontStyle: 'bold' } }]],
            body: [[{ content: acta.observaciones || 'Sin observaciones.', styles: { minCellHeight: 20, valign: 'top' } }]],
            theme: 'grid', styles: { fontSize: 8, cellPadding: 2, lineWidth: 0.1, lineColor: 100 }, margin: {left: margin, right: margin, top: headerHeight + 15 }, didDrawPage: addPageContent
        });
        y = pdf.autoTable.previous.finalY + 5;
        
        pdf.autoTable({
            startY: y,
            body: [
                [
                    { content: 'Recibí a conformidad:', styles: { fontStyle: 'bold' } },
                    { content: 'Entrega a conformidad:', styles: { fontStyle: 'bold' } },
                ],
                [
                    { content: firmaRecibiImg ? { image: firmaRecibiImg, width: 50, height: 25 } : '', styles: { minCellHeight: 30, halign: 'center', valign: 'bottom' } },
                    { content: firmaEntregaImg ? { image: firmaEntregaImg, width: 50, height: 25 } : '', styles: { minCellHeight: 30, halign: 'center', valign: 'bottom' } },
                ],
                [
                    { content: `\n\n${acta.firmaRecibiNombre || ''}\nC.C:`, styles: { halign: 'center', minCellHeight: 15, valign: 'bottom' } },
                    { content: `\n\n${acta.firmaEntregaNombre || ''}\nC.C:`, styles: { halign: 'center', minCellHeight: 15, valign: 'bottom' } },
                ]
            ],
            theme: 'grid', styles: { fontSize: 8, cellPadding: 2, lineWidth: 0.1, lineColor: 100 }, margin: {left: margin, right: margin, top: headerHeight + 15},
            didDrawPage: addPageContent
        });
        
        const safeConsecutivo = acta.consecutivo ? acta.consecutivo.replace(/[^a-zA-Z0-9-_]/g, '_') : acta.id;
        pdf.save(`acta-${safeConsecutivo}.pdf`);
        toast({ title: "PDF Generado", description: "El archivo PDF se ha descargado." });

    } catch (error) {
        console.error("Error generating PDF:", error);
        toast({ title: "Error", description: "No se pudo generar el PDF. " + (error instanceof Error ? error.message : ''), variant: "destructive" });
    } finally {
        setIsDownloadingPdf(false);
    }
  };


  return (
    <div className="acta-preview-container">
      <div className="container mx-auto py-6 px-4 print-hide">
        <div className="flex flex-col sm:flex-row gap-4 justify-between items-center mb-6">
          <Button variant="outline" asChild>
            <Link href="/actas">
              <ArrowLeft className="mr-2 h-4 w-4" /> Volver al Listado
            </Link>
          </Button>
          <div className="flex flex-wrap gap-2 justify-center">
            {acta.encuestaCompletada ? (
                <Button variant="outline" disabled>
                    <FileText className="mr-2 h-4 w-4" /> Encuesta Completada
                </Button>
            ) : (
                <Button asChild>
                    <Link href={`/encuesta/mantenimiento/${acta.id}`}>
                        <FileText className="mr-2 h-4 w-4" /> Llenar Encuesta de Satisfacción
                    </Link>
                </Button>
            )}
            <Button onClick={handleDownloadPdf} disabled={isDownloadingPdf}>
              {isDownloadingPdf ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Descargando PDF...
                </>
              ) : (
                <>
                  <Download className="mr-2 h-4 w-4" /> Descargar PDF
                </>
              )}
            </Button>
          </div>
        </div>
      </div>
      <ActaForm initialData={acta} readOnly={true} />
    </div>
  );
}
