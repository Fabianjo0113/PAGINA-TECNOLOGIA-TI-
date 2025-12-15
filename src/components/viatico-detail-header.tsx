
"use client";

import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Download, ArrowLeft, Loader2 } from 'lucide-react';
import type { ViaticosData } from '@/lib/schema';
import { ViaticoStatusActions } from '@/components/viatico-status-actions';
import Link from 'next/link';
import { useState } from 'react';
import { useToast } from '@/hooks/use-toast';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import type { UserOptions } from 'jspdf-autotable';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

interface ViaticoDetailHeaderProps {
  viatico: ViaticosData & { id: string };
  onActionSuccess?: () => void;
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

const formatCurrencyForPdf = (value: number | undefined | null) => {
    if (value === undefined || value === null) return '$ 0';
    return new Intl.NumberFormat('es-CO', { currency: 'COP', minimumFractionDigits: 0 }).format(value);
};


export function ViaticoDetailHeader({ viatico, onActionSuccess }: ViaticoDetailHeaderProps) {
  const [isDownloading, setIsDownloading] = useState(false);
  const { toast } = useToast();

  const handlePrint = async () => {
    setIsDownloading(true);
    toast({ title: "Generando PDF...", description: "Por favor espera." });

    try {
        const pdf = new jsPDF({ orientation: 'l', unit: 'mm', format: 'a4' });
        const margin = 15;
        const footerHeight = 15;
        const pageWidth = pdf.internal.pageSize.getWidth();
        const pageHeight = pdf.internal.pageSize.getHeight();
        let y = 0; 

        // --- Header Images ---
        const [headerImgBase64, footerImgBase64, supersaludImgBase64, firmaSolicitanteBase64, firmaAutorizaBase64] = await Promise.all([
            fetchImageAsBase64("https://i.ibb.co/gMPKRrc7/ECABEZADO-TABLA-DE-VIATICOS.png"),
            fetchImageAsBase64("https://i.ibb.co/4w1zvJKL/pie-de-pagina.png"),
            fetchImageAsBase64("https://i.ibb.co/1fjd4ccX/logo-supersalud.png"),
            fetchImageAsBase64(viatico.firmaSolicitanteFirma || ''),
            fetchImageAsBase64(viatico.firmaAutorizaFirma || ''),
        ]);
        
         const addHeaderAndFooter = (doc: jsPDF) => {
             if (headerImgBase64) {
                const imgProps = doc.getImageProperties(headerImgBase64);
                const imgWidth = pageWidth;
                const imgHeight = (imgProps.height * imgWidth) / imgProps.width;
                doc.addImage(headerImgBase64, 'PNG', 0, 0, imgWidth, imgHeight);
                return imgHeight;
            }
            return 20;
        };

        const drawFooter = (doc: jsPDF) => {
            if (footerImgBase64) {
                const footerProps = doc.getImageProperties(footerImgBase64);
                const footerWidth = pageWidth;
                const footerHeight = (footerProps.height * footerWidth) / footerProps.width;
                doc.addImage(footerImgBase64, 'PNG', 0, doc.internal.pageSize.getHeight() - footerHeight, footerWidth, footerHeight);
            }
        };
        
        const checkAndAddPageStuff = (docInstance: jsPDF, currentY: number) => {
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
        let headerHeight = addHeaderAndFooter(pdf);
        y = headerHeight + 2; 

        const logoSectionWidth = 45; // Width reserved for the Supersalud logo
        const tableWidth = pageWidth - margin * 2 - logoSectionWidth;

        // --- Consecutivo ---
        pdf.setFontSize(10);
        pdf.setFont(undefined, 'bold');
        pdf.text(viatico.consecutivo || 'N/A', pageWidth - logoSectionWidth, y - 5, { align: 'center' });

        if (supersaludImgBase64) {
            const imgProps = pdf.getImageProperties(supersaludImgBase64);
            const h = 50;
            const w = (imgProps.width * h) / imgProps.height;
            pdf.addImage(supersaludImgBase64, 'PNG', pageWidth - w - 5, y, w, h);
        }

        // --- Main Info Table ---
        (pdf as any).autoTable({
            startY: y,
            body: [
                [
                    { content: `REGIONAL:`, styles: { fontStyle: 'bold' } }, { content: viatico.regional || '', styles: { halign: 'center' } },
                    { content: `CIUDAD/MUNICIPIO:`, styles: { fontStyle: 'bold' } }, { content: viatico.ciudadMunicipio || '', styles: { halign: 'center' } },
                    { content: `FECHA:`, styles: { fontStyle: 'bold' } }, { content: viatico.fecha ? format(new Date(viatico.fecha as string), 'dd/MM/yyyy') : '', styles: { halign: 'center' } },
                ],
            ],
            theme: 'grid',
            styles: { fontSize: 8, cellPadding: 1, lineWidth: 0.1, lineColor: [0, 0, 0] },
            tableWidth: tableWidth,
            margin: { left: margin, right: pageWidth - margin - tableWidth }
        });
        y = (pdf as any).lastAutoTable.finalY;

        (pdf as any).autoTable({
            startY: y,
            body: [
                [{ content: `Nombre del trabajador:`, styles: { fontStyle: 'bold', cellWidth: 50 } }, { content: viatico.nombreTrabajador || '', styles: { halign: 'center' } }],
                [{ content: `Documento de Identidad:`, styles: { fontStyle: 'bold' } }, { content: viatico.documentoIdentidad || '', styles: { halign: 'center' } }],
                [{ content: `Cargo:`, styles: { fontStyle: 'bold' } }, { content: viatico.cargo || '', styles: { halign: 'center' } }],
                [{ content: `Dependencia/area:`, styles: { fontStyle: 'bold' } }, { content: viatico.dependencia || '', styles: { halign: 'center' } }],
                [{ content: `Nombre superior inmediato:`, styles: { fontStyle: 'bold' } }, { content: viatico.nombreSuperior || '', styles: { halign: 'center' } }],
                [{ content: `Descripcion:`, styles: { fontStyle: 'bold', valign: 'middle' } }, { content: viatico.descripcion || '', styles: { minCellHeight: 15, halign: 'center' } }],
            ],
            theme: 'grid',
            styles: { fontSize: 8, cellPadding: 1, lineWidth: 0.1, lineColor: [0, 0, 0] },
            tableWidth: tableWidth,
            margin: { left: margin, right: pageWidth - margin - tableWidth }
        });
        y = (pdf as any).lastAutoTable.finalY + 2;

        const items = viatico.items || [];
        const itineraryBody = items.map(item => {
            const rowTotal = (Number(item.transporteIntermunicipal) || 0) + (Number(item.transporteUrbano) || 0) + (Number(item.viaticoPernoctado) || 0) + (Number(item.viaticosSinPernotar) || 0) + (Number(item.alimentacion) || 0);
            return [
                item.fechaSalida ? format(new Date(item.fechaSalida), 'dd/MM/yyyy') : '',
                item.fechaRetorno ? format(new Date(item.fechaRetorno), 'dd/MM/yyyy') : '',
                item.origen,
                item.destino,
                formatCurrencyForPdf(item.transporteIntermunicipal),
                formatCurrencyForPdf(item.transporteUrbano),
                formatCurrencyForPdf(item.viaticoPernoctado),
                formatCurrencyForPdf(item.viaticosSinPernotar),
                formatCurrencyForPdf(item.alimentacion),
                formatCurrencyForPdf(rowTotal),
            ];
        });

        const totals = items.reduce((acc, item) => {
            acc.transporteIntermunicipal += Number(item.transporteIntermunicipal) || 0;
            acc.transporteUrbano += Number(item.transporteUrbano) || 0;
            acc.viaticoPernoctado += Number(item.viaticoPernoctado) || 0;
            acc.viaticosSinPernotar += Number(item.viaticosSinPernotar) || 0;
            acc.alimentacion += Number(item.alimentacion) || 0;
            acc.total += (Number(item.transporteIntermunicipal) || 0) + (Number(item.transporteUrbano) || 0) + (Number(item.viaticoPernoctado) || 0) + (Number(item.viaticosSinPernotar) || 0) + (Number(item.alimentacion) || 0);
            return acc;
        }, { transporteIntermunicipal: 0, transporteUrbano: 0, viaticoPernoctado: 0, viaticosSinPernotar: 0, alimentacion: 0, total: 0 });

        const footerRow = [
            { content: 'Total', colSpan: 4, styles: { halign: 'right', fontStyle: 'bold' } },
            formatCurrencyForPdf(totals.transporteIntermunicipal),
            formatCurrencyForPdf(totals.transporteUrbano),
            formatCurrencyForPdf(totals.viaticoPernoctado),
            formatCurrencyForPdf(totals.viaticosSinPernotar),
            formatCurrencyForPdf(totals.alimentacion),
            { content: formatCurrencyForPdf(totals.total), styles: { fontStyle: 'bold' } },
        ];

        (pdf as any).autoTable({
            startY: y,
            head: [['Fecha de salida', 'Fecha de retorno', 'Ciudad/ Municipio Origen', 'Ciudad/ Municipio Destino', 'Transporte Intermunicipal', 'Transporte Urbano', 'Viatico Pernoctado', 'Viaticos sin Pernotar', 'Alimentación', 'Total']],
            body: [...itineraryBody, footerRow],
            theme: 'grid',
            headStyles: { fontStyle: 'bold', fontSize: 7, halign: 'center', fillColor: '#FFFFFF', textColor: 0, lineWidth: 0.1, lineColor: 0 },
            styles: { fontSize: 8, cellPadding: 1, lineWidth: 0.1, lineColor: 0, halign: 'center' },
            columnStyles: {
                4: { halign: 'right' }, 5: { halign: 'right' }, 6: { halign: 'right' },
                7: { halign: 'right' }, 8: { halign: 'right' }, 9: { halign: 'right' }
            },
            margin: { left: margin, right: margin }
        });
        y = (pdf as any).lastAutoTable.finalY;

        (pdf as any).autoTable({
            startY: y,
            body: [[{ content: 'Valor en letras:', styles: { fontStyle: 'bold', cellWidth: 30 } }, { content: viatico.valorEnLetras || '', colSpan: 9 }]],
            theme: 'grid',
            styles: { fontSize: 8, cellPadding: 2, lineWidth: 0.1, lineColor: 0 },
            margin: { left: margin, right: margin }
        });
        y = (pdf as any).lastAutoTable.finalY + 5;
        
        (pdf as any).autoTable({
            startY: y,
            body: [
                [
                    { content: '', styles: { minCellHeight: 25, halign: 'center' } },
                    { content: '', styles: { minCellHeight: 25, halign: 'center' } }
                ],
                [
                    { content: `${viatico.firmaSolicitanteNombre || ''}\nNombre y Firma Solicitante`, styles: { halign: 'center', valign: 'top' } },
                    { content: `${viatico.firmaAutorizaNombre || ''}\nNombre y Firma de quien autoriza`, styles: { halign: 'center', valign: 'top' } }
                ]
            ],
            theme: 'grid',
            styles: { fontSize: 8, lineWidth: 0.1, lineColor: 0, cellPadding: 2 },
            margin: { left: margin, right: margin },
            didDrawCell: (data: any) => {
              // Dibujar la firma del solicitante
              if (data.row.index === 0 && data.column.index === 0 && firmaSolicitanteBase64) {
                const cell = data.cell;
                const imgWidth = 50;
                const imgHeight = 20;
                const x = cell.x + (cell.width - imgWidth) / 2;
                const y = cell.y + (cell.height - imgHeight) / 2 - 5;
                pdf.addImage(firmaSolicitanteBase64, 'PNG', x, y, imgWidth, imgHeight);
              }
              // Dibujar la firma de quien autoriza
              if (data.row.index === 0 && data.column.index === 1 && firmaAutorizaBase64) {
                const cell = data.cell;
                const imgWidth = 50;
                const imgHeight = 20;
                const x = cell.x + (cell.width - imgWidth) / 2;
                const y = cell.y + (cell.height - imgHeight) / 2 - 5;
                pdf.addImage(firmaAutorizaBase64, 'PNG', x, y, imgWidth, imgHeight);
              }
            }
        });
        
        drawFooter(pdf);
            
        const safeConsecutivo = viatico.consecutivo ? viatico.consecutivo.replace(/[^a-zA-Z0-9-_]/g, '_') : 'viatico';
        pdf.save(`viatico-${safeConsecutivo}.pdf`);
        toast({ title: "PDF Generado", description: "El viático se ha descargado." });

    } catch (error) {
        console.error("Error generating PDF:", error);
        toast({ title: "Error", description: "No se pudo generar el PDF.", variant: "destructive" });
    } finally {
        setIsDownloading(false);
    }
  };


  return (
    <>
      <div className="flex justify-between items-center mb-6 print-hide">
        <Button asChild variant="outline">
          <Link href="/financiera/viaticos/historial">
            <ArrowLeft className="mr-2 h-4 w-4" /> Volver al Historial
          </Link>
        </Button>
        <Button onClick={handlePrint} disabled={isDownloading}>
            {isDownloading ? (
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
      <Card className="print-hide">
        <CardHeader>
          <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-2">
            <div>
              <CardTitle>Solicitud de Viático #{viatico.consecutivo}</CardTitle>
              <CardDescription>
                Solicitado por: {viatico.nombreTrabajador}
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
           <ViaticoStatusActions viaticoId={viatico.id} currentStatus={viatico.status || 'Pendiente'} onActionSuccess={onActionSuccess} />
        </CardContent>
      </Card>
    </>
  );
}
