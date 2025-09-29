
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
        const pageHeight = pdf.internal.pageSize.getHeight();
        let y = margin;

        const [headerImgBase64, footerImgBase64, supersaludImgBase64, firmaSolicitanteBase64, firmaAutorizaBase64] = await Promise.all([
            fetchImageAsBase64("https://i.ibb.co/hxFg7jsH/ENCABEZADO_VIATICOS.png"),
            fetchImageAsBase64("https://i.ibb.co/3yZHWdwP/PIE_DE_PAGINA_VIATICOS.png"),
            fetchImageAsBase64("https://i.ibb.co/1fjd4ccX/logo_supersalud.png"),
            fetchImageAsBase64(viatico.firmaSolicitanteFirma || ''),
            fetchImageAsBase64(viatico.firmaAutorizaFirma || ''),
        ]);

        const addPageElements = (doc: jsPDF) => {
             if (headerImgBase64) {
                const headerProps = doc.getImageProperties(headerImgBase64);
                const headerAspectRatio = headerProps.height / headerProps.width;
                const headerPdfWidth = pageWidth;
                const headerPdfHeight = headerPdfWidth * headerAspectRatio;
                doc.addImage(headerImgBase64, 'PNG', 0, 0, headerPdfWidth, headerPdfHeight);
                y = headerPdfHeight - 20;
            } else {
                 doc.setFont('helvetica', 'bold');
                doc.setFontSize(14);
                doc.text("FORMATO DE TRANSPORTES Y VIATICOS", pageWidth / 2, y, { align: 'center' });
                y += 10;
            }

            if (supersaludImgBase64) {
                const supersaludProps = doc.getImageProperties(supersaludImgBase64);
                const supersaludAspectRatio = supersaludProps.height / supersaludProps.width;
                const supersaludPdfWidth = 10; 
                const supersaludPdfHeight = supersaludPdfWidth * supersaludAspectRatio;
                doc.addImage(supersaludImgBase64, 'PNG', pageWidth - supersaludPdfWidth - 5, (pageHeight - supersaludPdfHeight) / 2, supersaludPdfWidth, supersaludPdfHeight);
            }

            if (footerImgBase64) {
                const footerProps = doc.getImageProperties(footerImgBase64);
                const footerAspectRatio = footerProps.height / footerProps.width;
                const footerPdfWidth = pageWidth;
                const footerPdfHeight = footerPdfWidth * footerAspectRatio;
                doc.addImage(footerImgBase64, 'PNG', 0, pageHeight - footerPdfHeight, footerPdfWidth, footerPdfHeight);
            }
        };
        
        addPageElements(pdf);
        
        // --- TOP INFO TABLE ---
        (pdf as any).autoTable({
            startY: y,
            body: [
                [
                    { content: `REGIONAL:`, styles: { fontStyle: 'bold' } }, { content: viatico.regional || '' },
                    { content: `CIUDAD/MUNICIPIO:`, styles: { fontStyle: 'bold' } }, { content: viatico.ciudadMunicipio || '' },
                    { content: `FECHA:`, styles: { fontStyle: 'bold' } }, { content: viatico.fecha ? format(new Date(viatico.fecha), 'dd/MM/yyyy') : '' },
                ],
            ],
            theme: 'grid',
            styles: { fontSize: 8, cellPadding: 1, lineWidth: 0.1, lineColor: [0, 0, 0] },
            margin: { left: margin, right: margin + 10 }
        });
        y = (pdf as any).lastAutoTable.finalY;

        // --- WORKER INFO ---
        (pdf as any).autoTable({
            startY: y,
            body: [
                [{ content: `Nombre del trabajador:`, styles: { fontStyle: 'bold', cellWidth: 50 } }, { content: viatico.nombreTrabajador || '' }],
                [{ content: `Documento de Identidad:`, styles: { fontStyle: 'bold' } }, { content: viatico.documentoIdentidad || '' }],
                [{ content: `Cargo:`, styles: { fontStyle: 'bold' } }, { content: viatico.cargo || '' }],
                [{ content: `Dependencia/area:`, styles: { fontStyle: 'bold' } }, { content: viatico.dependencia || '' }],
                [{ content: `Nombre superior inmediato:`, styles: { fontStyle: 'bold' } }, { content: viatico.nombreSuperior || '' }],
                [{ content: `Descripcion:`, styles: { fontStyle: 'bold', valign: 'middle' } }, { content: viatico.descripcion || '', styles: { minCellHeight: 20 } }],
            ],
            theme: 'grid',
            styles: { fontSize: 8, cellPadding: 1, lineWidth: 0.1, lineColor: [0, 0, 0] },
            margin: { left: margin, right: margin + 10 }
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
            headStyles: { fontStyle: 'bold', fontSize: 7, halign: 'center', fillColor: '#FFFFFF', textColor: 0, lineWidth: 0.1, lineColor: 0 },
            styles: { fontSize: 8, cellPadding: 1, lineWidth: 0.1, lineColor: 0, halign: 'center' },
            columnStyles: {
                4: { halign: 'right' }, 5: { halign: 'right' }, 6: { halign: 'right' },
                7: { halign: 'right' }, 8: { halign: 'right' }, 9: { halign: 'right' }
            },
            margin: { left: margin, right: margin + 10 }
        });
        y = (pdf as any).lastAutoTable.finalY;

        // --- TOTAL IN WORDS ---
        (pdf as any).autoTable({
            startY: y,
            body: [[{ content: 'Valor en letras:', styles: { fontStyle: 'bold' } }, { content: viatico.valorEnLetras || '', colSpan: 9 }]],
            theme: 'grid',
            styles: { fontSize: 8, cellPadding: 2, lineWidth: 0.1, lineColor: 0 },
            margin: { left: margin, right: margin + 10 }
        });
        y = (pdf as any).lastAutoTable.finalY + 15;
        
        if (y > pageHeight - 60) {
            pdf.addPage();
            addPageElements(pdf);
            y = 50; 
        }

        // --- SIGNATURES ---
        const signatureTableBody = [
            [
                { content: firmaSolicitanteBase64 ? { image: firmaSolicitanteBase64, width: 60, height: 20 } : '', styles: { minCellHeight: 25, halign: 'center' } },
                { content: firmaAutorizaBase64 ? { image: firmaAutorizaBase64, width: 60, height: 20 } : '', styles: { minCellHeight: 25, halign: 'center' } }
            ],
            [
                { content: `${viatico.firmaSolicitanteNombre || ''}\nNombre y Firma Solicitante`, styles: { halign: 'center', valign: 'top', cellPadding: {top: 0}} },
                { content: `${viatico.firmaAutorizaNombre || ''}\nNombre y Firma de quien autoriza`, styles: { halign: 'center', valign: 'top', cellPadding: {top: 0}} }
            ]
        ];

        (pdf as any).autoTable({
            startY: y,
            body: signatureTableBody,
            theme: 'grid',
            styles: { fontSize: 8, lineWidth: 0.1, lineColor: 0 },
            margin: { left: margin, right: margin + 10 },
            didParseCell: function (data: any) {
                if (data.row.index === 1) { // Apply border-top to text cells
                    data.cell.styles.cellPadding = { top: 2 };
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

    