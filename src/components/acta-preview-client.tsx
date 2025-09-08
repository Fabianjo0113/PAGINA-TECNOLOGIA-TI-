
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

        let yPos = 15; // Initial Y position
        let headerHeight = 0;
        
        const addHeaderAndFooter = () => {
            if (headerImgBase64) {
                const pageWidth = pdf.internal.pageSize.getWidth();
                const headerProps = pdf.getImageProperties(headerImgBase64);
                const headerAspectRatio = headerProps.width / headerProps.height;
                const headerPdfWidth = pageWidth;
                const headerPdfHeight = headerPdfWidth / headerAspectRatio;
                headerHeight = headerPdfHeight;
                pdf.addImage(headerImgBase64, 'PNG', 0, 0, headerPdfWidth, headerPdfHeight);
            }
            if (footerImgBase64) {
                const pageWidth = pdf.internal.pageSize.getWidth();
                const pageHeight = pdf.internal.pageSize.getHeight();
                const footerProps = pdf.getImageProperties(footerImgBase64);
                const footerAspectRatio = footerProps.width / footerProps.height;
                const footerPdfWidth = pageWidth;
                const footerPdfHeight = footerPdfWidth / footerAspectRatio;
                pdf.addImage(footerImgBase64, 'PNG', 0, pageHeight - footerPdfHeight, footerPdfWidth, footerPdfHeight);
            }
        };

        addHeaderAndFooter(); // Add header to the first page
        
        // Start content right after the header image, accounting for its dynamic height
        yPos = headerHeight > 0 ? headerHeight + 2 : 15; 

        const titleText = "FOR-TIC-02 FORMATO CHECKLIST DE MANTENIMIENTOS PREVENTIVOS 2";
        pdf.setFontSize(8).setFont('helvetica', 'bold');
        const titleWidth = pdf.getStringUnitWidth(titleText) * pdf.getFontSize() / pdf.internal.scaleFactor;
        const titleX = (pdf.internal.pageSize.getWidth() - titleWidth) / 2;
        pdf.text(titleText, titleX, yPos);
        yPos += 5;

        // Table for User and Date Info
        (pdf as any).autoTable({
            startY: yPos,
            body: [
                [
                    { 
                        content: `FECHA:\n\nAÑO: ${acta.fechaMantenimiento ? format(new Date(acta.fechaMantenimiento), "yyyy") : ''}\nMES: ${acta.fechaMantenimiento ? format(new Date(acta.fechaMantenimiento), "MM") : ''}\nDÍA: ${acta.fechaMantenimiento ? format(new Date(acta.fechaMantenimiento), "dd") : ''}\n\nSEMESTRE: ${acta.semestre || ''}`,
                        styles: { cellWidth: 50, fontSize: 8, fontStyle: 'bold', halign: 'center' }
                    },
                    {
                        content: `Nombre de Usuario: ${acta.nombreUsuario || ''}\nCédula: ${acta.cedula || ''}\nCargo: ${acta.cargo || ''}\nNivel: ${acta.nivel || ''}\nSede: ${acta.sede || ''}\nPiso: ${acta.piso || ''}\nTel: ${acta.tel || ''}`,
                        styles: { fontSize: 8, fontStyle: 'bold' }
                    },
                ]
            ],
            theme: 'grid',
            styles: { lineWidth: 0.1, lineColor: 0 },
            margin: { left: 10, right: 10 }
        });
        yPos = (pdf as any).lastAutoTable.finalY;

        // Equipos y Componentes
        const equiposBody = (acta.equipos || []).map(eq => [
          { content: eq.tipo.replace(/_/g, ' '), styles: { fontStyle: 'bold' } },
          `Modelo: ${eq.modelo || ''}`,
          `Serial: ${eq.serial || ''}`,
          `Placa: ${eq.placa || ''}`,
        ]);
        
        const componentesBody = [ComponentesEnum.map(c => ({
          content: `${c}: ${acta.componentes?.[c] ? 'X' : ''}`,
          styles: { halign: 'center' }
        }))];
        
        (pdf as any).autoTable({
            startY: yPos,
            head: [[{ content: 'DATOS DEL EQUIPO Y DISPOSITIVOS', colSpan: 4, styles: { halign: 'center', fillColor: [220, 220, 220], textColor: 0, fontStyle: 'bold' } }]],
            body: equiposBody,
            theme: 'grid',
            styles: { fontSize: 8, cellPadding: 1, lineWidth: 0.1, lineColor: 0 },
            margin: { left: 10, right: 10 }
        });
        yPos = (pdf as any).lastAutoTable.finalY;

        (pdf as any).autoTable({
            startY: yPos,
            head: [[{ content: 'Componentes', colSpan: ComponentesEnum.length, styles: { halign: 'center', fillColor: [220, 220, 220], textColor: 0, fontStyle: 'bold' } }]],
            body: componentesBody,
            theme: 'grid',
            styles: { fontSize: 8, cellPadding: 1, lineWidth: 0.1, lineColor: 0 },
            margin: { left: 10, right: 10 }
        });
        yPos = (pdf as any).lastAutoTable.finalY;

        (pdf as any).autoTable({
            startY: yPos,
            body: [[
                { content: 'NOVEDAD ENCONTRADA:', styles: { fontStyle: 'bold', cellWidth: 40, fillColor: [220, 220, 220] } },
                { content: acta.novedadEncontrada || '', styles: { cellWidth: 'auto' } }
            ]],
            theme: 'grid',
            styles: { fontSize: 8, cellPadding: 1, lineWidth: 0.1, lineColor: 0 },
            margin: { left: 10, right: 10 }
        });
        yPos = (pdf as any).lastAutoTable.finalY + 2;


        const renderTaskTable = (title: string, taskList: string[], taskData: any) => {
            const pageHeight = pdf.internal.pageSize.getHeight();
            if (yPos > pageHeight - 50) { // Check if there's enough space for the table
                pdf.addPage();
                yPos = headerHeight + 5;
            }
            (pdf as any).autoTable({
                startY: yPos,
                head: [
                  [{ content: title, colSpan: 3, styles: { halign: 'center', fillColor: [51, 102, 153], textColor: '#FFFFFF', fontStyle: 'bold' } }],
                  ['Descripción', 'APLICA', 'NO APLICA']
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
                margin: { left: 10, right: 10 }
            });
            yPos = (pdf as any).lastAutoTable.finalY + 2;
        };

        renderTaskTable('HARDWARE - SOFTWARE', hardwareSoftwareTasksList, acta.hardwareSoftwareTasks);
        renderTaskTable('CONECTIVIDAD - DATACENTER', conectividadTasksList, acta.conectividadTasks);
        renderTaskTable('CAPACITACION Y ORIENTACION', capacitacionTasksList, acta.capacitacionTasks);
        renderTaskTable('EVIDENCIAS', evidenciasTasksList, acta.evidenciasTasks);
        
        // Observaciones y Firmas
        (pdf as any).autoTable({
            startY: yPos,
            head: [[{ content: "OBSERVACIONES", styles: { fillColor: [51, 102, 153], textColor: '#FFFFFF', fontStyle: 'bold' } }]],
            body: [[{ content: acta.observaciones || '', styles: { minCellHeight: 20 } }]],
            theme: 'grid', styles: { fontSize: 8, cellPadding: 1 }, margin: { left: 10, right: 10 }
        });
        yPos = (pdf as any).lastAutoTable.finalY + 5;
        
        const pageHeight = pdf.internal.pageSize.getHeight();
        if (yPos > pageHeight - 60) { // Check space for signatures
            pdf.addPage();
            yPos = headerHeight + 5;
        }

        const signatureBody = [
          [{ content: acta.firmaRecibiNombre || '', styles: { halign: 'left' } }, { content: firmaRecibiBase64 ? { image: firmaRecibiBase64, width: 50, height: 15 } : '', styles: { minCellHeight: 20 } }],
          [{ content: 'Recibí a conformidad', styles: { fontStyle: 'bold' } }, ''],
          [{ content: acta.firmaEntregaNombre || '', styles: { halign: 'left' } }, { content: firmaEntregaBase64 ? { image: firmaEntregaBase64, width: 50, height: 15 } : '', styles: { minCellHeight: 20 } }],
          [{ content: 'Entregué a conformidad', styles: { fontStyle: 'bold' } }, ''],
        ];

        (pdf as any).autoTable({
            startY: yPos,
            body: signatureBody,
            theme: 'plain',
            styles: { fontSize: 8 },
            columnStyles: { 0: { cellWidth: 'auto' }, 1: { cellWidth: 60 } },
            margin: { left: 10, right: 10 }
        });

        const totalPages = (pdf as any).internal.getNumberOfPages();
        for (let i = 2; i <= totalPages; i++) {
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
      {/* Passing readOnly makes ActaForm act as a previewer without interactive fields */}
      <ActaForm initialData={acta} readOnly={true} />
    </div>
  );
}
