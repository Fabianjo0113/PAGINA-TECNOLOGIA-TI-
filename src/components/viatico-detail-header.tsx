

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
        const margin = 10;
        const footerHeight = 15;
        const pageWidth = pdf.internal.pageSize.getWidth();
        const pageHeight = pdf.internal.pageSize.getHeight();
        let y = 0; 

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
        
        let headerHeight = addHeaderAndFooter(pdf);
        y = headerHeight + 2; 

        pdf.setFontSize(10);
        pdf.setFont(undefined, 'bold');
        pdf.text("SOLICITUD Y LEGALIZACIÓN DE VIATICOS Y GASTOS DE VIAJE", margin, y);
        
        pdf.setFontSize(12);
        pdf.setTextColor(255, 0, 0); // Red color for the consecutive number
        pdf.text(viatico.consecutivo || 'N/A', pageWidth - margin, y, { align: 'right' });
        pdf.setTextColor(0, 0, 0); // Reset color
        y += 5;

        // --- Header Section with nested tables ---
        const fechaTable = {
            body: [
                [{ content: 'FECHA', colSpan: 3, styles: { halign: 'center', fontStyle: 'bold' } }],
                [format(new Date(viatico.fecha!), 'dd', { locale: es }), format(new Date(viatico.fecha!), 'MM', { locale: es }), format(new Date(viatico.fecha!), 'yyyy', { locale: es })],
            ],
            theme: 'grid' as const,
            styles: { fontSize: 8, cellPadding: 1, lineWidth: 0.1, lineColor: [0, 0, 0] },
        };
        
        const userInfoTable = {
            body: [
                [{ content: `REGIONAL:`, styles: { fontStyle: 'bold' } }, { content: viatico.regional || '', styles: { halign: 'left' } }],
                [{ content: `CIUDAD/MUNICIPIO:`, styles: { fontStyle: 'bold' } }, { content: viatico.ciudadMunicipio || '', styles: { halign: 'left' } }],
            ],
            theme: 'grid' as const,
            styles: { fontSize: 8, cellPadding: 1, lineWidth: 0.1, lineColor: [0, 0, 0] },
        };
        
        const mainHeaderTableY = y;
        const mainTableWidth = pageWidth - margin * 2;
        const firstColWidth = 50;
        
        (pdf as any).autoTable({
            startY: mainHeaderTableY,
            body: [[{table: fechaTable}, {table: userInfoTable, styles: {cellWidth: 'wrap'}}]],
            theme: 'plain',
            tableWidth: mainTableWidth,
            styles: { cellPadding: 0, lineWidth: 0 },
            margin: { left: margin, right: margin },
            columnStyles: { 0: { cellWidth: firstColWidth } },
        });

        // This is a hacky way to position the logo correctly next to the table
        if (supersaludImgBase64) {
            const imgProps = pdf.getImageProperties(supersaludImgBase64);
            const logoHeight = 20;
            const logoWidth = (imgProps.width * logoHeight) / imgProps.height;
            pdf.addImage(supersaludImgBase64, 'PNG', pageWidth - margin - logoWidth, mainHeaderTableY - 5, logoWidth, logoHeight);
        }

        y = (pdf as any).lastAutoTable.finalY + 2;


        (pdf as any).autoTable({
            startY: y,
            body: [
                [{ content: `Nombre del trabajador:`, styles: { fontStyle: 'bold', cellWidth: 50 } }, { content: viatico.nombreTrabajador || '', colSpan: 5, styles: { halign: 'left' } }],
                [{ content: `Documento de Identidad:`, styles: { fontStyle: 'bold' } }, { content: viatico.documentoIdentidad || '', colSpan: 5, styles: { halign: 'left' } }],
                [{ content: `Cargo:`, styles: { fontStyle: 'bold' } }, { content: viatico.cargo || '', colSpan: 5, styles: { halign: 'left' } }],
                [{ content: `Dependencia/area:`, styles: { fontStyle: 'bold' } }, { content: viatico.dependencia || '', colSpan: 5, styles: { halign: 'left' } }],
                [{ content: `Nombre superior inmediato:`, styles: { fontStyle: 'bold' } }, { content: viatico.nombreSuperior || '', colSpan: 5, styles: { halign: 'left' } }],
                [{ content: `Descripcion:`, styles: { fontStyle: 'bold', valign: 'middle' } }, { content: viatico.descripcion || '', colSpan: 5, styles: { minCellHeight: 15, halign: 'left' } }],
            ],
            theme: 'grid',
            styles: { fontSize: 8, cellPadding: 1, lineWidth: 0.1, lineColor: 0 },
            margin: { left: margin, right: margin }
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
