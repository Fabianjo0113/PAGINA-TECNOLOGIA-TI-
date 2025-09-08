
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
import { hardwareSoftwareTasksList, conectividadTasksList, capacitacionTasksList, evidenciasTasksList, ComponentesEnum, sanitizeTaskKey } from '@/lib/schema';
import { format } from 'date-fns';

interface ActaPreviewClientProps {
  acta: ActaData & { id: string };
}

// Extend the UserOptions interface to include didDrawPage
interface MyUserOptions extends UserOptions {
    didDrawPage?: (data: any) => void;
}

const fetchImageAsBase64 = async (url: string): Promise<string | null> => {
    if (!url) return null;
    try {
        if (url.startsWith('data:image')) {
            return url;
        }
        const proxyUrl = `https://images.weserv.nl/?url=${encodeURIComponent(url)}`;
        const response = await fetch(proxyUrl);
        if (!response.ok) {
            console.error(`Failed to fetch image: ${response.statusText}`);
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
        console.error("Error fetching image:", error);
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
        const pdf = new jsPDF({ orientation: 'p', unit: 'mm', format: 'letter' });
        
        const [headerImgBase64, footerImgBase64, firmaRecibiBase64, firmaEntregaBase64] = await Promise.all([
            fetchImageAsBase64("https://i.ibb.co/DZ4D1TL/ECABEZADO.png"),
            fetchImageAsBase64("https://i.ibb.co/QvCJdFVB/Presentaci-n1we.png"),
            fetchImageAsBase64(acta.firmaRecibiFirma),
            fetchImageAsBase64(acta.firmaEntregaFirma),
        ]);

        let yPos = 15;
        const pageHeight = pdf.internal.pageSize.getHeight();
        const pageWidth = pdf.internal.pageSize.getWidth();
        const margin = 10;
        let headerHeight = 0;

        const addHeaderAndFooter = () => {
            if (headerImgBase64) {
                const headerProps = pdf.getImageProperties(headerImgBase64);
                const headerAspectRatio = headerProps.width / headerProps.height;
                const headerPdfWidth = pageWidth;
                headerHeight = headerPdfWidth / headerAspectRatio;
                pdf.addImage(headerImgBase64, 'PNG', 0, 0, headerPdfWidth, headerHeight);
            }
            if (footerImgBase64) {
                const footerProps = pdf.getImageProperties(footerImgBase64);
                const footerAspectRatio = footerProps.width / footerProps.height;
                const footerPdfWidth = pageWidth;
                const footerPdfHeight = footerPdfWidth / footerAspectRatio;
                pdf.addImage(footerImgBase64, 'PNG', 0, pageHeight - footerPdfHeight, footerPdfWidth, footerPdfHeight);
            }
        };

        addHeaderAndFooter();
        yPos = headerHeight > 0 ? headerHeight + 2 : 15;

        const titleText = "FOR-TIC-02 FORMATO CHECKLIST DE MANTENIMIENTOS PREVENTIVOS";
        pdf.setFontSize(8).setFont('helvetica', 'bold');
        pdf.setTextColor(0, 51, 102); // Dark blue color for title
        const titleWidth = pdf.getStringUnitWidth(titleText) * pdf.getFontSize() / pdf.internal.scaleFactor;
        const titleX = (pageWidth - titleWidth) / 2;
        pdf.text(titleText, titleX, yPos);
        yPos += 5;
        pdf.setTextColor(0, 0, 0); // Reset color

        // Recreate the top section with precision
        const date = acta.fechaMantenimiento ? new Date(acta.fechaMantenimiento) : new Date();
        const year = format(date, "yyyy");
        const month = format(date, "MM");
        const day = format(date, "dd");

        (pdf as any).autoTable({
            startY: yPos,
            body: [
                [
                    {
                        content: '', // Placeholder for left column (date info)
                        colSpan: 5, // Approximate span for left side
                        styles: { cellPadding: 0, lineWidth: 0 }
                    },
                    {
                        content: '', // Placeholder for right column (user info)
                        colSpan: 12, // Approximate span for right side
                        styles: { cellPadding: 0, lineWidth: 0 }
                    }
                ]
            ],
            tableWidth: 'auto',
            margin: { left: margin, right: margin },
            theme: 'plain',
            didDrawCell: (data) => {
                if (data.section === 'body' && data.cell.raw === '') {
                    const baseOptions = {
                        theme: 'grid' as const,
                        styles: { lineWidth: 0.1, lineColor: 0, fontSize: 7, cellPadding: 0.5 },
                        headStyles: { fillColor: [220, 220, 220], textColor: 0, fontStyle: 'bold', halign: 'center' as const, cellPadding: 0.5 },
                        bodyStyles: { halign: 'center' as const },
                    };

                    if (data.column.index === 0) { // Left column for date
                        const leftTableOptions = {
                            ...baseOptions,
                            startY: data.cell.y,
                            margin: { left: data.cell.x + data.cell.padding('left') },
                            body: [
                                [{ content: 'FECHA', rowSpan: 2, styles: { valign: 'middle', halign: 'center', fillColor: [220, 220, 220] } },
                                 { content: 'AÑO' }, { content: 'MES' }, { content: 'DIA' }],
                                [year, month, day],
                                [{ content: 'Semestre', styles: { fillColor: [220, 220, 220] } }, { content: acta.semestre || '', colSpan: 3 }]
                            ]
                        };
                        (pdf as any).autoTable(leftTableOptions);
                    } else if (data.column.index === 5) { // Right column for user info
                        const rightTableOptions = {
                            ...baseOptions,
                            startY: data.cell.y,
                            margin: { left: data.cell.x + data.cell.padding('left') },
                             body: [
                                [
                                    { content: 'Nombre de Usuario:', styles: { fontStyle: 'bold', halign: 'left' } },
                                    { content: acta.nombreUsuario || '', colSpan: 3, styles: { halign: 'left' } },
                                    { content: 'Cédula:', styles: { fontStyle: 'bold', halign: 'left' } },
                                    { content: acta.cedula || '', colSpan: 2, styles: { halign: 'left' } }
                                ],
                                [
                                    { content: 'Cargo:', styles: { fontStyle: 'bold', halign: 'left' } },
                                    { content: acta.cargo || '', colSpan: 3, styles: { halign: 'left' } },
                                    { content: 'Nivel:', styles: { fontStyle: 'bold', halign: 'left' } },
                                    { content: acta.nivel || '', colSpan: 2, styles: { halign: 'left' } }
                                ],
                                [
                                    { content: 'Sede:', styles: { fontStyle: 'bold', halign: 'left' } },
                                    { content: acta.sede || '', colSpan: 2, styles: { halign: 'left' } },
                                    { content: 'Piso:', styles: { fontStyle: 'bold', halign: 'left' } },
                                    { content: acta.piso || '', styles: { halign: 'left' } },
                                    { content: 'Tel:', styles: { fontStyle: 'bold', halign: 'left' } },
                                    { content: acta.tel || '', styles: { halign: 'left' } }
                                ],
                            ],
                            columnStyles: { 0: { cellWidth: 25 }, 2: {cellWidth: 15}, 4: {cellWidth: 10}, 6: {cellWidth: 10}}
                        };
                         (pdf as any).autoTable(rightTableOptions);
                    }
                }
            },
        });

        yPos = (pdf as any).lastAutoTable.finalY + 2;
        
        const equiposBody = (acta.equipos || []).map(eq => [
            { content: eq.tipo.replace(/_/g, ' ') + ':', styles: { fontStyle: 'bold' } },
            `Modelo: ${eq.modelo || ''}`,
            `Serial: ${eq.serial || ''}`,
            `Placa: ${eq.placa || ''}`,
        ]);
        
        const componentesCells = ComponentesEnum.map(c => (
            `${c} ${acta.componentes?.[c] ? '[X]' : '[ ]'}`
        ));

        const combinedTableBody = [
            ...equiposBody,
            [{ content: 'Componentes', colSpan: 4, styles: { fillColor: [220, 220, 220], fontStyle: 'bold' } }],
            [{ content: componentesCells.join('    '), colSpan: 4, styles: { cellPadding: 2, fontSize: 8 } }],
            [{ content: 'NOVEDAD ENCONTRADA:', styles: { fontStyle: 'bold', fillColor: [220, 220, 220] } }, { content: acta.novedadEncontrada || '', colSpan: 3 }]
        ];

        (pdf as any).autoTable({
            startY: yPos,
            head: [[{ content: 'Datos del Equipo y dispositivos', colSpan: 4, styles: { halign: 'center', fillColor: [220, 220, 220], textColor: 0, fontStyle: 'bold' } }]],
            body: combinedTableBody,
            theme: 'grid',
            styles: { fontSize: 8, cellPadding: 1, lineWidth: 0.1, lineColor: 0 },
            margin: { left: margin, right: margin }
        });
        yPos = (pdf as any).lastAutoTable.finalY + 2;


        const renderTaskTable = (title: string, taskList: string[], taskData: any) => {
            const headStyles = { halign: 'center' as const, fillColor: [51, 51, 51], textColor: '#FFFFFF', fontStyle: 'bold' as const, fontSize: 8 };
            if (yPos > pageHeight - 60) {
                pdf.addPage();
                yPos = headerHeight + 5;
            }
            (pdf as any).autoTable({
                startY: yPos,
                head: [
                  [{ content: title, colSpan: 3, styles: headStyles }],
                  [{ content: 'Descripción', styles: headStyles }, { content: 'APLICA', styles: headStyles }, { content: 'NO APLICA', styles: headStyles }]
                ],
                body: taskList.map(task => {
                    const taskKey = sanitizeTaskKey(task);
                    const aplica = taskData?.[taskKey]?.aplica ? 'X' : '';
                    const noAplica = taskData?.[taskKey]?.noAplica ? 'X' : '';
                    return [task, { content: aplica, styles: { halign: 'center' } }, { content: noAplica, styles: { halign: 'center' } }];
                }),
                theme: 'grid',
                styles: { fontSize: 8, cellPadding: 1, lineWidth: 0.1, lineColor: 0 },
                columnStyles: { 1: { cellWidth: 20 }, 2: { cellWidth: 20 } },
                margin: { left: margin, right: margin }
            });
            yPos = (pdf as any).lastAutoTable.finalY + 2;
        };
        
        renderTaskTable('HARDWARE - SOFTWARE', hardwareSoftwareTasksList, acta.hardwareSoftwareTasks);
        renderTaskTable('CONECTIVIDAD - DATACENTER', conectividadTasksList, acta.conectividadTasks);
        renderTaskTable('CAPACITACION Y ORIENTACION', capacitacionTasksList, acta.capacitacionTasks);
        renderTaskTable('EVIDENCIAS', evidenciasTasksList, acta.evidenciasTasks);
        
        if (yPos > pageHeight - 60) { pdf.addPage(); yPos = headerHeight + 5; }

        (pdf as any).autoTable({
            startY: yPos,
            head: [[{ content: "OBSERVACIONES", styles: { fillColor: [51, 51, 51], textColor: '#FFFFFF', fontStyle: 'bold' } }]],
            body: [[{ content: acta.observaciones || '', styles: { minCellHeight: 20 } }]],
            theme: 'grid', styles: { fontSize: 8, cellPadding: 1, lineWidth: 0.1, lineColor: 0 }, margin: { left: margin, right: margin }
        });
        yPos = (pdf as any).lastAutoTable.finalY + 5;
        
        if (yPos > pageHeight - 70) { pdf.addPage(); yPos = headerHeight + 5; }

        const signatureBody = [
          [
            { content: 'Recibí a conformidad:', styles: { halign: 'center' } },
            { content: 'Entregué a conformidad:', styles: { halign: 'center' } }
          ],
          [
            { content: firmaRecibiBase64 ? { image: firmaRecibiBase64, width: 50, height: 15 } : '', styles: { minCellHeight: 20, halign: 'center' } },
            { content: firmaEntregaBase64 ? { image: firmaEntregaBase64, width: 50, height: 15 } : '', styles: { minCellHeight: 20, halign: 'center' } }
          ],
           [
            { content: `______________________________\n${acta.firmaRecibiNombre || ''}`, styles: { halign: 'center', valign: 'top' } },
            { content: `______________________________\n${acta.firmaEntregaNombre || ''}`, styles: { halign: 'center', valign: 'top' } }
          ],
        ];

        (pdf as any).autoTable({
            startY: yPos,
            body: signatureBody,
            theme: 'plain',
            styles: { fontSize: 8, cellPadding: 1 },
            margin: { left: margin, right: margin }
        });

        const totalPages = (pdf as any).internal.getNumberOfPages();
        for (let i = 1; i <= totalPages; i++) {
          pdf.setPage(i);
          addHeaderAndFooter();
        }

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
      <div id="acta-form-content">
        <ActaForm initialData={acta} readOnly={true} />
      </div>
    </div>
  );
}
