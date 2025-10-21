
"use client";

import type { ActaData } from '@/lib/schema';
import { ActaForm } from '@/components/acta-form';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Download, Loader2, FileText, CheckCircle, XCircle } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { useToast } from "@/hooks/use-toast";
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import type { UserOptions } from 'jspdf-autotable';
import { hardwareSoftwareTasksList, conectividadTasksList, capacitacionTasksList, evidenciasTasksList, ComponentesEnum, sanitizeTaskKey } from '@/lib/schema';
import { format } from 'date-fns';
import Image from 'next/image';
import { cn } from '@/lib/utils';
import { uploadPdfAndGetUrl } from '@/lib/actions';
import { ActaForm2 } from '@/components/acta-form-2';

interface ActaPreviewClientProps {
  acta: ActaData & { id: string };
}

// Extend the UserOptions interface to include didDrawPage
interface MyUserOptions extends UserOptions {
    didDrawPage?: (data: any) => void;
}

const fetchImageAsBase64 = async (url: string): Promise<string | null> => {
    if (!url || url.trim() === '') return null;
    try {
        if (url.startsWith('data:image')) {
            return url;
        }
        // Use a CORS proxy for external URLs. weserv.nl is a good option.
        const proxyUrl = `https://images.weserv.nl/?url=${encodeURIComponent(url)}`;
        const response = await fetch(proxyUrl);
        if (!response.ok) {
            console.error(`Failed to fetch image: ${response.statusText} for URL: ${url}`);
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

export default function ActaPreviewClient({ acta: serializableActa }: ActaPreviewClientProps) {
  const { toast } = useToast();
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);

  // Deserialize date strings back to Date objects
  const acta: ActaData & { id: string } = {
    ...serializableActa,
    fechaCreacion: serializableActa.fechaCreacion ? new Date(serializableActa.fechaCreacion) : undefined,
    fechaMantenimiento: serializableActa.fechaMantenimiento ? new Date(serializableActa.fechaMantenimiento) : undefined,
  };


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

        const addHeaderAndFooter = (doc: jsPDF) => {
            if (headerImgBase64) {
                const headerProps = doc.getImageProperties(headerImgBase64);
                const headerAspectRatio = headerProps.width / headerProps.height;
                const headerPdfWidth = pageWidth;
                headerHeight = headerPdfWidth / headerAspectRatio;
                doc.addImage(headerImgBase64, 'PNG', 0, 0, headerPdfWidth, headerHeight);
            }
            if (footerImgBase64) {
                const footerProps = doc.getImageProperties(footerImgBase64);
                const footerAspectRatio = footerProps.width / footerProps.height;
                const footerPdfWidth = pageWidth;
                const footerPdfHeight = footerPdfWidth / footerAspectRatio;
                doc.addImage(footerImgBase64, 'PNG', 0, pageHeight - footerPdfHeight, footerPdfWidth, footerPdfHeight);
            }
        };
        
        addHeaderAndFooter(pdf);

        yPos = headerHeight > 0 ? headerHeight + 2 : 15;

        const titleText = "FOR-TIC-02 FORMATO CHECKLIST DE MANTENIMIENTOS PREVENTIVOS";
        pdf.setFontSize(8).setFont('helvetica', 'bold');
        pdf.setTextColor(0, 51, 102);
        const titleWidth = pdf.getStringUnitWidth(titleText) * pdf.getFontSize() / pdf.internal.scaleFactor;
        const titleX = (pageWidth - titleWidth) / 2;
        pdf.text(titleText, titleX, yPos);
        yPos += 5;
        pdf.setTextColor(0, 0, 0);
        
        const date = acta.fechaMantenimiento ? new Date(acta.fechaMantenimiento) : new Date();
        const year = format(date, "yyyy");
        const month = format(date, "MM");
        const day = format(date, "dd");

        const leftTableWidth = pageWidth * 0.35 - margin;
        const rightTableWidth = pageWidth * 0.65 - margin - 2;

        (pdf as any).autoTable({
          startY: yPos,
          body: [
            [{ content: 'FECHA', rowSpan: 2, styles: { fontStyle: 'bold', halign: 'center', valign: 'middle', fillColor: '#e2e8f0' } }, { content: 'AÑO', styles: { fontStyle: 'bold', halign: 'center', fillColor: '#e2e8f0' } }, { content: 'MES', styles: { fontStyle: 'bold', halign: 'center', fillColor: '#e2e8f0' } }, { content: 'DIA', styles: { fontStyle: 'bold', halign: 'center', fillColor: '#e2e8f0' } }],
            [{ content: year, styles: { halign: 'center' } }, { content: month, styles: { halign: 'center' } }, { content: day, styles: { halign: 'center' } }],
            [{ content: 'Semestre', styles: { fontStyle: 'bold', halign: 'center', fillColor: '#e2e8f0' } }, { content: acta.semestre || '', colSpan: 3, styles: { halign: 'center' } }]
          ],
          theme: 'grid',
          styles: { cellPadding: 0.5, fontSize: 7, lineWidth: 0.1, lineColor: 0 },
          margin: { left: margin },
          tableWidth: leftTableWidth
        });

        (pdf as any).autoTable({
          startY: yPos,
          body: [
            [{ content: 'Nombre de Usuario:', styles: { fontStyle: 'bold', fillColor: '#e2e8f0'} }, { content: acta.nombreUsuario || '', colSpan: 2 }, { content: 'Cédula:', styles: { fontStyle: 'bold', fillColor: '#e2e8f0' } }, { content: acta.cedula || '' }],
            [{ content: 'Cargo:', styles: { fontStyle: 'bold', fillColor: '#e2e8f0' } }, { content: acta.cargo || '', colSpan: 2 }, { content: 'Nivel:', styles: { fontStyle: 'bold', fillColor: '#e2e8f0' } }, { content: acta.nivel || '' }],
            [{ content: 'Sede:', styles: { fontStyle: 'bold', fillColor: '#e2e8f0' } }, { content: acta.sede || '', styles: {} }, { content: 'Piso:', styles: { fontStyle: 'bold', fillColor: '#e2e8f0' } }, { content: acta.piso || '', colSpan: 2 }],
            [{ content: 'Teléfono:', styles: { fontStyle: 'bold', fillColor: '#e2e8f0' } }, { content: acta.tel || '', colSpan: 4 }],
          ],
          theme: 'grid',
          styles: { cellPadding: 0.5, fontSize: 7, lineWidth: 0.1, lineColor: 0 },
          columnStyles: { 0: { cellWidth: 30 }, 2: {cellWidth: 15} },
          margin: { left: margin + leftTableWidth + 2 },
          tableWidth: rightTableWidth
        });

        yPos = (pdf as any).lastAutoTable.finalY + 2;
        
        const equipos = Array.isArray(acta.equipos) ? acta.equipos : [];
        const equiposBody = equipos.map(eq => [
            { content: (eq.tipo || '').replace(/_/g, ' ') + ':', styles: { fontStyle: 'bold' } },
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
                addHeaderAndFooter(pdf);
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
        
        if (yPos > pageHeight - 60) { pdf.addPage(); addHeaderAndFooter(pdf); yPos = headerHeight + 5; }

        (pdf as any).autoTable({
            startY: yPos,
            head: [[{ content: "OBSERVACIONES", styles: { fillColor: [51, 51, 51], textColor: '#FFFFFF', fontStyle: 'bold' } }]],
            body: [[{ content: acta.observaciones || '', styles: { minCellHeight: 20 } }]],
            theme: 'grid', styles: { fontSize: 8, cellPadding: 1, lineWidth: 0.1, lineColor: 0 }, margin: { left: margin, right: margin }
        });
        yPos = (pdf as any).lastAutoTable.finalY + 20;
        
        if (yPos > pageHeight - 70) { pdf.addPage(); addHeaderAndFooter(pdf); yPos = headerHeight + 5; }
        
        const signatureTableY = yPos;
        (pdf as any).autoTable({
            startY: signatureTableY,
            body: [
              [
                { content: `______________________________\n${acta.firmaRecibiNombre || ''}\nRecibí a conformidad`, styles: { halign: 'center', valign: 'bottom' } },
                { content: `______________________________\n${acta.firmaEntregaNombre || ''}\nEntregué a conformidad`, styles: { halign: 'center', valign: 'bottom' } }
              ],
            ],
            theme: 'plain',
            styles: { fontSize: 8, cellPadding: 1 },
            margin: { left: margin, right: margin },
        });

        const signatureYPos = (pdf as any).lastAutoTable.finalY - 25;
        
        if (firmaRecibiBase64) {
          try {
            pdf.addImage(firmaRecibiBase64, 'PNG', margin + 25, signatureYPos, 50, 15);
          } catch(e) { console.error("Error adding firmaRecibi image", e); }
        }
        if (firmaEntregaBase64) {
          try {
            pdf.addImage(firmaEntregaBase64, 'PNG', pageWidth / 2 + 15, signatureYPos, 50, 15);
          } catch(e) { console.error("Error adding firmaEntrega image", e); }
        }

        const totalPages = pdf.internal.getNumberOfPages();
        for (let i = 1; i <= totalPages; i++) {
          pdf.setPage(i);
          if(i > 1) addHeaderAndFooter(pdf);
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
       <div className="hidden">
        <ActaForm2 initialData={acta} readOnly={true} />
      </div>
      <div id="acta-form-card" className="print-only">
        <ActaForm2 initialData={acta} readOnly={true} />
      </div>
      <div className="no-print">
        <ActaForm initialData={acta} readOnly={true} />
      </div>
    </div>
  );

    
}
