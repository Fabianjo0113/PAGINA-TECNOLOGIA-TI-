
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
            reader.readAsDataURL(file);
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
        const pageWidth = pdf.internal.pageSize.getWidth();
        let y = margin;

        const [firmaSolicitanteBase64, firmaAutorizaBase64, icontecLogoBase64, supersaludLogoBase64] = await Promise.all([
            fetchImageAsBase64(viatico.firmaSolicitanteFirma || ''),
            fetchImageAsBase64(viatico.firmaAutorizaFirma || ''),
            fetchImageAsBase64("https://i.ibb.co/qD4dC3w/icontec.png"),
            fetchImageAsBase64("https://i.ibb.co/1fjd4ccX/logo-supersalud.png"),
        ]);
        
        // --- Header ---
        pdf.setFont('helvetica', 'bold');
        pdf.setFontSize(10);
        pdf.text("FORMATO DE TRANSPORTES Y VIATICOS", pageWidth / 2, y, { align: 'center' });
        y += 7;

        (pdf as any).autoTable({
            startY: y,
            theme: 'plain',
            styles: { fontSize: 7, cellPadding: 0.5, overflow: 'linebreak' },
            body: [
                [
                    { content: icontecLogoBase64 ? { image: icontecLogoBase64, width: 25, height: 10 } : 'icontec', styles: { halign: 'center', cellWidth: 30 } },
                    { content: 'SC-CER812220\nCO-SC-CER812220', styles: { halign: 'center' } },
                    { content: supersaludLogoBase64 ? { image: supersaludLogoBase64, width: 70, height: 10 } : 'supersalud', styles: { halign: 'center', cellWidth: 80 } },
                    { content: 'Version: 03\nVigencia: 2019-09-27', styles: { halign: 'center' } },
                    { content: `Pagina ${pdf.internal.pages.length > 0 ? (pdf.internal.pages as any).length : 1}`, styles: { halign: 'center' } }
                ]
            ],
            margin: { left: margin, right: margin }
        });
        y = (pdf as any).lastAutoTable.finalY + 5;
        
        // --- TOP INFO TABLE ---
        (pdf as any).autoTable({
            startY: y,
            body: [
                [
                    { content: `REGIONAL:\n${viatico.regional || ''}`, styles: { fontStyle: 'bold' } },
                    { content: `CIUDAD/MUNICIPIO:\n${viatico.ciudadMunicipio || ''}`, styles: { fontStyle: 'bold' } },
                    { content: `FECHA:\n${viatico.fecha ? format(new Date(viatico.fecha), 'dd/MM/yyyy') : ''}`, styles: { fontStyle: 'bold' } },
                ],
            ],
            theme: 'grid',
            styles: { fontSize: 8, cellPadding: 1, lineWidth: 0.1, lineColor: 0 },
            margin: { left: margin, right: margin }
        });
        y = (pdf as any).lastAutoTable.finalY;

        // --- WORKER INFO ---
        (pdf as any).autoTable({
            startY: y,
            body: [
                [{ content: `Nombre del trabajador:   ${viatico.nombreTrabajador || ''}`}],
                [{ content: `Documento de Identidad:   ${viatico.documentoIdentidad || ''}` }],
                [{ content: `Cargo:   ${viatico.cargo || ''}` }],
                [{ content: `Dependencia/area:   ${viatico.dependencia || ''}` }],
                [{ content: `Nombre superior inmediato:   ${viatico.nombreSuperior || ''}` }],
                [{ content: `Descripcion:\n${viatico.descripcion || ''}`, styles: { minCellHeight: 20, valign: 'top' } }],
            ],
            theme: 'grid',
            styles: { fontSize: 8, cellPadding: 1, lineWidth: 0.1, lineColor: 0 },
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
            headStyles: { fontStyle: 'bold', fontSize: 7, halign: 'center', fillColor: [226, 232, 240] },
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
            body: [[{ content: 'Valor en letras:', styles: { fontStyle: 'bold' } }, { content: viatico.valorEnLetras || '', colSpan: 9 }]],
            theme: 'grid',
            styles: { fontSize: 8, cellPadding: 2, lineWidth: 0.1, lineColor: 0 },
            margin: { left: margin, right: margin }
        });
        y = (pdf as any).lastAutoTable.finalY + 15;

        // --- SIGNATURES ---
        const signatureTableBody = [
            [
                { content: '', styles: { minCellHeight: 20 } },
                { content: '', styles: { minCellHeight: 20 } }
            ],
            [
                { content: `${viatico.firmaSolicitanteNombre || ''}\nFirma Solicitante`, styles: { halign: 'center', valign: 'top' } },
                { content: `${viatico.firmaAutorizaNombre || ''}\nFirma de quien autoriza`, styles: { halign: 'center', valign: 'top' } }
            ]
        ];

        (pdf as any).autoTable({
            startY: y,
            body: signatureTableBody,
            theme: 'plain',
            styles: { fontSize: 8 },
            margin: { left: margin, right: margin },
            didDrawCell: (data: any) => {
                const cell = data.cell;
                if (data.row.index === 0) { // Signature images row
                    const signatureBase64 = data.column.index === 0 ? firmaSolicitanteBase64 : firmaAutorizaBase64;
                    if (signatureBase64) {
                        try {
                            pdf.addImage(signatureBase64, 'PNG', cell.x + (cell.width / 2) - 25, cell.y, 50, 15);
                        } catch (e) {
                            console.error("Error adding signature image", e);
                        }
                    }
                } else if (data.row.index === 1) { // Line for signature text
                    const lineY = data.cell.y - 3;
                    pdf.setLineWidth(0.2);
                    pdf.line(cell.x + 10, lineY, cell.x + cell.width - 10, lineY);
                }
            }
        });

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
