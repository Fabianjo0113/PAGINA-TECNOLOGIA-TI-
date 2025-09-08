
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
import { hardwareSoftwareTasksList, conectividadTasksList, capacitacionTasksList, evidenciasTasksList, ComponentesEnum } from '@/lib/schema';

// Extend jsPDF with the autoTable plugin
interface jsPDFWithAutoTable extends jsPDF {
  autoTable: (options: UserOptions) => jsPDF;
}

interface ActaPreviewClientProps {
  acta: ActaData & { id: string };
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
            console.error(`Failed to fetch image from ${url} via proxy: ${response.status} ${response.statusText}`);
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
        
        const headerImgBase64 = await fetchImageAsBase64("https://i.ibb.co/DZ4D1TL/ECABEZADO.png");
        const footerImgBase64 = await fetchImageAsBase64("https://i.ibb.co/QvCJdFVB/Presentaci-n1we.png");
        
        const headerHeight = headerImgBase64 ? 20 : 0;
        const footerHeight = footerImgBase64 ? 15 : 0;

        const addHeader = () => {
            if (headerImgBase64) {
                pdf.addImage(headerImgBase64, 'PNG', margin, 5, pageWidth - margin * 2, headerHeight);
            }
            pdf.setFontSize(8);
            pdf.text('FOR-TIC-02 FORMATO CHECKLIST DE MANTENIMIENTOS PREVENTIVOS 2', pageWidth / 2, 28, { align: 'center' });
        };
        
        const addFooter = (pageNumber: number, pageCount: number) => {
             if (footerImgBase64) {
                const footerY = pdf.internal.pageSize.getHeight() - footerHeight - 5;
                pdf.addImage(footerImgBase64, 'PNG', margin, footerY, pageWidth - margin * 2, footerHeight);
            }
        };

        let y = headerHeight + 15;

        // --- Info Table ---
        const fechaMantenimiento = acta.fechaMantenimiento ? new Date(acta.fechaMantenimiento) : null;
        pdf.autoTable({
            startY: y,
            body: [
                [
                    { content: `FECHA:\n\nAÑO: ${fechaMantenimiento ? format(fechaMantenimiento, 'yyyy') : ''}\nMES: ${fechaMantenimiento ? format(fechaMantenimiento, 'MM') : ''}\nDIA: ${fechaMantenimiento ? format(fechaMantenimiento, 'dd') : ''}`, styles: { halign: 'center', valign: 'top' } },
                    { content: `Semestre: ${acta.semestre || ''}`, styles: { valign: 'top' } },
                    { content: `Nombre de Usuario: ${acta.nombreUsuario || ''}\nCargo: ${acta.cargo || ''}\nSede: ${acta.sede || ''}`, colSpan: 2, styles: { valign: 'top' } },
                    { content: `Cédula: ${acta.cedula || ''}\nNivel: ${acta.nivel || ''}\nPiso: ${acta.piso || ''}\nTel: ${acta.tel || ''}`, colSpan: 2, styles: { valign: 'top' } },
                ],
            ],
            theme: 'grid',
            styles: { fontSize: 8, cellPadding: 1, lineWidth: 0.1, lineColor: 100 },
            margin: { left: margin, right: margin }
        });
        y = pdf.autoTable.previous.finalY + 2;

        // --- Equipos y Componentes ---
        const equiposBody = acta.equipos?.map(eq => [eq.tipo, `Modelo: ${eq.modelo || ''}`, `Serial: ${eq.serial || ''}`, `Placa: ${eq.placa || ''}`]) || [];
        pdf.autoTable({
            startY: y,
            head: [['Datos del Equipo y dispositivos']],
            body: equiposBody,
            theme: 'grid',
            styles: { fontSize: 8, cellPadding: 1 },
            headStyles: { fillColor: [230, 230, 230], textColor: 0, fontStyle: 'bold' },
        });
        y = pdf.autoTable.previous.finalY + 2;

        const componentesBody = [ComponentesEnum.map(comp => `${comp}: ${acta.componentes[comp] ? '✔' : ' '}`)];
        pdf.autoTable({
            startY: y,
            head: [['Componentes']],
            body: componentesBody,
            theme: 'grid', styles: { fontSize: 8, cellPadding: 1 }, headStyles: { fillColor: [230, 230, 230], textColor: 0, fontStyle: 'bold' },
        });
        y = pdf.autoTable.previous.finalY + 2;
        pdf.autoTable({ startY: y, body: [[`NOVEDAD ENCONTRADA: ${acta.novedadEncontrada || 'NINGUNA'}`]], theme: 'grid', styles: { fontSize: 8, cellPadding: 1 }});
        y = pdf.autoTable.previous.finalY + 5;
        
        // --- Checklists ---
        const createTaskTable = (title: string, tasks: string[], data: any) => {
            const body = tasks.map(task => {
                const key = task.replace(/[^a-zA-Z0-9_]/g, '_').toUpperCase();
                return [task, data[key]?.aplica ? 'X' : '', data[key]?.noAplica ? 'X' : ''];
            });
            pdf.autoTable({
                startY: y,
                head: [[{ content: title, colSpan: 3, styles: { halign: 'center', fillColor: [200, 200, 200] } }]],
                body: body,
                columns: [{ header: 'Descripción' }, { header: 'APLICA' }, { header: 'NO APLICA' }],
                theme: 'grid', styles: { fontSize: 8, cellPadding: 1 }, columnStyles: { 1: { halign: 'center' }, 2: { halign: 'center' } },
                didDrawPage: (data) => { addHeader(); addFooter(data.pageNumber, 2); },
                margin: { top: headerHeight + 15, bottom: footerHeight + 10 }
            });
            y = pdf.autoTable.previous.finalY + 5;
        };

        createTaskTable('HARDWARE - SOFTWARE', hardwareSoftwareTasksList, acta.hardwareSoftwareTasks);
        createTaskTable('CONECTIVIDAD - DATACENTER', conectividadTasksList, acta.conectividadTasks);
        createTaskTable('CAPACITACION Y ORIENTACION', capacitacionTasksList, acta.capacitacionTasks);
        createTaskTable('EVIDENCIAS', evidenciasTasksList, acta.evidenciasTasks);

        // --- Observaciones & Signatures ---
        pdf.autoTable({
            startY: y,
            head: [['OBSERVACIONES']],
            body: [[acta.observaciones || 'Sin observaciones.']],
            theme: 'grid', styles: { fontSize: 8, cellPadding: 2, minCellHeight: 20 }, headStyles: { fillColor: [230, 230, 230], textColor: 0, fontStyle: 'bold' }
        });
        y = pdf.autoTable.previous.finalY + 5;

        const firmaRecibiImg = await fetchImageAsBase64(acta.firmaRecibiFirma || '');
        const firmaEntregaImg = await fetchImageAsBase64(acta.firmaEntregaFirma || '');
        
        pdf.autoTable({
            startY: y,
            body: [
                [
                    { content: 'Recibí a conformidad:', styles: { fontStyle: 'bold' } },
                    { content: 'Entrega a conformidad:', styles: { fontStyle: 'bold' } },
                ],
                [
                    { content: firmaRecibiImg ? { image: firmaRecibiImg, width: 50, height: 25 } : '', styles: { minCellHeight: 30, halign: 'center', valign: 'middle' } },
                    { content: firmaEntregaImg ? { image: firmaEntregaImg, width: 50, height: 25 } : '', styles: { minCellHeight: 30, halign: 'center', valign: 'middle' } },
                ],
                [
                    { content: `\n\n${acta.firmaRecibiNombre || ''}\nC.C:`, styles: { halign: 'center' } },
                    { content: `\n\n${acta.firmaEntregaNombre || ''}\nC.C:`, styles: { halign: 'center' } },
                ]
            ],
            theme: 'grid', styles: { fontSize: 8, cellPadding: 2 },
            didDrawPage: (data) => { addHeader(); addFooter(data.pageNumber, 2); }
        });
        
        addHeader(); // For the first page
        addFooter(1, pdf.internal.getNumberOfPages()); // For the first page
        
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
