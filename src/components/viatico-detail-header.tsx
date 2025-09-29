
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

const formatCurrencyForPdf = (value: number | undefined | null) => {
    if (value === undefined || value === null || value === 0) return '';
    return new Intl.NumberFormat('es-CO').format(value);
};


export function ViaticoDetailHeader({ viatico, onActionSuccess }: ViaticoDetailHeaderProps) {
  const [isDownloading, setIsDownloading] = useState(false);
  const { toast } = useToast();

  const handlePrint = async () => {
    setIsDownloading(true);
    toast({ title: "Generando PDF...", description: "Por favor espera." });

    try {
        const pdf = new jsPDF({ orientation: 'l', unit: 'mm', format: 'letter' });
        const margin = 15;
        const pageWidth = pdf.internal.pageSize.getWidth();
        let y = margin;

        const [icontecLogo, iqnetLogo, mutualserLogo, vigiladoLogo, firmaSolicitanteBase64, firmaAutorizaBase64] = await Promise.all([
            fetchImageAsBase64('https://i.ibb.co/qD4dC3w/icontec.png'),
            fetchImageAsBase64('https://i.ibb.co/dG6j9jW/iqnet.png'),
            fetchImageAsBase64('https://i.ibb.co/VWKHwtkh/logo-mutualser.png'),
            fetchImageAsBase64('https://i.ibb.co/1fjd4ccX/logo-supersalud.png'),
            fetchImageAsBase64(viatico.firmaSolicitanteFirma || ''),
            fetchImageAsBase64(viatico.firmaAutorizaFirma || '')
        ]);
        
        // --- HEADER ---
        pdf.setFont('helvetica', 'bold');
        pdf.setFontSize(14);
        pdf.text("FORMATO DE TRANSPORTES Y VIATICOS", margin, y);

        if (icontecLogo) pdf.addImage(icontecLogo, 'PNG', 170, y - 5, 20, 15);
        if (iqnetLogo) pdf.addImage(iqnetLogo, 'PNG', 195, y - 5, 15, 15);
        if (mutualserLogo) pdf.addImage(mutualserLogo, 'PNG', 225, y - 5, 40, 15);
        pdf.setFontSize(6);
        pdf.text("SC-CER812220", 175, y + 13);
        pdf.text("CO-SC-CER812220", 195, y + 13);
        if (vigiladoLogo) pdf.addImage(vigiladoLogo, 'PNG', pageWidth - 10, 50, 5, 50);

        y += 20;

        // --- TOP INFO TABLE ---
        (pdf as any).autoTable({
            startY: y,
            body: [
                [
                    { content: `REGIONAL:   ${viatico.regional || ''}`, styles: { fontStyle: 'bold', cellWidth: (pageWidth - 2 * margin) * 0.4 } },
                    { content: `CIUDAD/MUNICIPIO:   ${viatico.ciudadMunicipio || ''}`, styles: { fontStyle: 'bold', cellWidth: (pageWidth - 2 * margin) * 0.4 } },
                    { content: `FECHA:   ${viatico.fecha ? format(new Date(viatico.fecha), 'dd/MM/yyyy') : ''}`, styles: { fontStyle: 'bold', cellWidth: (pageWidth - 2 * margin) * 0.2 } },
                ],
                [{ content: `Nombre del trabajador:   ${viatico.nombreTrabajador || ''}`, colSpan: 3 }],
                [{ content: `Documento de Identidad:   ${viatico.documentoIdentidad || ''}`, colSpan: 3 }],
                [{ content: `Cargo:   ${viatico.cargo || ''}`, colSpan: 3 }],
                [{ content: `Dependencia/area:   ${viatico.dependencia || ''}`, colSpan: 3 }],
                [{ content: `Nombre superior inmediato:   ${viatico.nombreSuperior || ''}`, colSpan: 3 }],
                [{ content: `Descripcion:\n${viatico.descripcion || ''}`, colSpan: 3, styles: { minCellHeight: 25, valign: 'top' } }],
            ],
            theme: 'grid',
            styles: { fontSize: 8, cellPadding: 1.5, lineWidth: 0.1, lineColor: 0 },
            margin: { left: margin, right: margin }
        });
        y = (pdf as any).lastAutoTable.finalY;

        // --- ITINERARY TABLE ---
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
            headStyles: { fontStyle: 'bold', fontSize: 7, halign: 'center', fillColor: [255, 255, 255], textColor: 0 },
            styles: { fontSize: 8, cellPadding: 1, lineWidth: 0.1, lineColor: 0, halign: 'center' },
            columnStyles: {
                4: { halign: 'right' }, 5: { halign: 'right' }, 6: { halign: 'right' },
                7: { halign: 'right' }, 8: { halign: 'right' }, 9: { halign: 'right' }
            },
            margin: { left: margin, right: margin }
        });
        y = (pdf as any).lastAutoTable.finalY;
        
        // --- TOTAL IN WORDS ---
        (pdf as any).autoTable({
            startY: y,
            body: [[{ content: 'Valor en letras:', styles: { fontStyle: 'bold' } }, { content: viatico.valorEnLetras || '', colSpan: 9, styles: { fontStyle: 'bold' } }]],
            theme: 'grid',
            styles: { fontSize: 8, cellPadding: 2, lineWidth: 0.1, lineColor: 0 },
            margin: { left: margin, right: margin }
        });
        y = (pdf as any).lastAutoTable.finalY + 15;

        // --- SIGNATURES ---
         (pdf as any).autoTable({
            startY: y,
            theme: 'plain',
            body: [
                [
                    {
                        content: '',
                        styles: {
                            didDrawCell: (data: any) => {
                                if (firmaSolicitanteBase64) pdf.addImage(firmaSolicitanteBase64, 'PNG', data.cell.x + 20, data.cell.y, 50, 15);
                            },
                            minCellHeight: 20
                        }
                    },
                    {
                        content: '',
                        styles: {
                             didDrawCell: (data: any) => {
                                if (firmaAutorizaBase64) pdf.addImage(firmaAutorizaBase64, 'PNG', data.cell.x + 20, data.cell.y, 50, 15);
                            },
                            minCellHeight: 20
                        }
                    }
                ],
                [
                    { content: `${viatico.firmaSolicitanteNombre || ''}\nFirma Solicitante`, styles: { halign: 'center'} },
                    { content: `${viatico.firmaAutorizaNombre || ''}\nFirma de quien autoriza`, styles: { halign: 'center'} }
                ]
            ],
            styles: { fontSize: 8, cellPadding: 1, lineWidth: 0.1, lineColor: 0},
            didDrawCell: (data: any) => {
              if (data.row.index === 1) { // Underline for the text below the signature
                pdf.setLineWidth(0.2);
                pdf.line(data.cell.x + 5, data.cell.y - 1, data.cell.x + data.cell.width - 5, data.cell.y - 1);
              }
            },
            margin: { left: margin, right: margin }
        });
        
        // --- FOOTER TEXT ---
        pdf.setFontSize(8);
        pdf.text('FOR-ADM-03 Versión 03 Aprobado 2022-05-13', margin, pdf.internal.pageSize.getHeight() - 20);
        pdf.text('Aprobó: Junta Directiva', margin, pdf.internal.pageSize.getHeight() - 16);

        pdf.save(`viatico-${viatico.consecutivo || 'doc'}.pdf`);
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
            <ArrowLeft className="mr-2 h-4 w-4" /> Volver al historial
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
