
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
    if (value === undefined || value === null) return '0';
    return new Intl.NumberFormat('es-CO', {
        style: 'decimal',
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
    }).format(value);
};


export function ViaticoDetailHeader({ viatico, onActionSuccess }: ViaticoDetailHeaderProps) {
  const [isDownloading, setIsDownloading] = useState(false);
  const { toast } = useToast();

  const handlePrint = async () => {
    setIsDownloading(true);
    toast({ title: "Generando PDF...", description: "Por favor espera." });

    try {
        const pdf = new jsPDF({ orientation: 'l', unit: 'mm', format: 'letter' });
        const margin = 10;
        const pageWidth = pdf.internal.pageSize.getWidth();
        let y = margin;

        const [icontecImg, iqnetImg, mutualserImg, supersaludImg, firmaSolicitanteBase64, firmaAutorizaBase64] = await Promise.all([
            fetchImageAsBase64("https://i.ibb.co/vjKk1LL/icontec.png"),
            fetchImageAsBase64("https://i.ibb.co/VvZvB15/iqnet.png"),
            fetchImageAsBase64("https://i.ibb.co/xtrs6S1G/ENCABEZADO-VIATICOS.png"),
            fetchImageAsBase64("https://i.ibb.co/wYy5B2B/vigilado.png"),
            fetchImageAsBase64(viatico.firmaSolicitanteFirma || ''),
            fetchImageAsBase64(viatico.firmaAutorizaFirma || '')
        ]);
        
        pdf.setFont('helvetica', 'bold');
        pdf.setFontSize(12);
        
        // Main Header Image
        if(mutualserImg) {
            const headerProps = pdf.getImageProperties(mutualserImg);
            const headerAspectRatio = headerProps.height / headerProps.width;
            const headerWidth = pageWidth - (margin * 2);
            const headerHeight = headerWidth * headerAspectRatio;
            pdf.addImage(mutualserImg, 'PNG', margin, y, headerWidth, headerHeight);
            y += headerHeight + 2;
        } else {
            pdf.text("FORMATO DE TRANSPORTES Y VIATICOS", margin, y + 5);
            y += 20;
        }

        const tableBody = [
            [
                { content: 'REGIONAL:', styles: { fontStyle: 'bold', cellWidth: 30 } }, 
                { content: viatico.regional || '', colSpan: 2 },
                { content: 'CIUDAD/MUNICIPIO:', styles: { fontStyle: 'bold', cellWidth: 40 } },
                { content: viatico.ciudadMunicipio || '', colSpan: 2 },
                { content: 'FECHA:', styles: { fontStyle: 'bold', cellWidth: 20 } },
                { content: viatico.fecha ? format(new Date(viatico.fecha), 'dd/MM/yyyy') : '', colSpan: 2 }
            ],
            [
                { content: 'Nombre del trabajador:', styles: { fontStyle: 'bold' } },
                { content: viatico.nombreTrabajador || '', colSpan: 7 }
            ],
            [
                { content: 'Documento de Identidad:', styles: { fontStyle: 'bold' } },
                { content: viatico.documentoIdentidad || '', colSpan: 7 }
            ],
            [
                { content: 'Cargo:', styles: { fontStyle: 'bold' } },
                { content: viatico.cargo || '', colSpan: 7 }
            ],
            [
                { content: 'Dependencia/area:', styles: { fontStyle: 'bold' } },
                { content: viatico.dependencia || '', colSpan: 7 }
            ],
            [
                { content: 'Nombre superior inmediato:', styles: { fontStyle: 'bold' } },
                { content: viatico.nombreSuperior || '', colSpan: 7 }
            ],
            [
                { content: 'Descripcion:', styles: { fontStyle: 'bold' } },
                { content: viatico.descripcion || '', colSpan: 7, styles: { minCellHeight: 30 } }
            ]
        ];

        (pdf as any).autoTable({
            startY: y,
            body: tableBody,
            theme: 'grid',
            styles: { fontSize: 9, cellPadding: 1, lineWidth: 0.1, lineColor: 0, valign: 'middle' },
            margin: { left: margin, right: margin }
        });

        y = (pdf as any).lastAutoTable.finalY;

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
            formatCurrencyForPdf(totals.total),
        ];

        (pdf as any).autoTable({
            startY: y,
            head: [['Fecha de salida', 'Fecha de retorno', 'Ciudad/ Municipio Origen', 'Ciudad/ Municipio Destino', 'Transporte Intermunicipal', 'Transporte Urbano', 'Viatico Pernoctado', 'Viaticos sin Pernotar', 'Alimentación', 'Total']],
            body: [...itineraryBody, footerRow],
            theme: 'grid',
            headStyles: { fillColor: [229, 231, 235], textColor: 0, fontStyle: 'bold', fontSize: 7, halign: 'center' },
            styles: { fontSize: 8, cellPadding: 1, lineWidth: 0.1, lineColor: 0, halign: 'center' },
            columnStyles: {
                4: { halign: 'right' }, 5: { halign: 'right' }, 6: { halign: 'right' },
                7: { halign: 'right' }, 8: { halign: 'right' }, 9: { halign: 'right', fontStyle: 'bold' }
            },
            margin: { left: margin, right: margin }
        });
        
        y = (pdf as any).lastAutoTable.finalY;

        (pdf as any).autoTable({
            startY: y,
            body: [[
                { content: 'Valor en letras:', styles: { fontStyle: 'bold' } },
                { content: viatico.valorEnLetras || '', colSpan: 9 }
            ]],
            theme: 'grid',
            styles: { fontSize: 8, cellPadding: 1, lineWidth: 0.1, lineColor: 0, valign: 'middle' },
            margin: { left: margin, right: margin }
        });

        y = (pdf as any).lastAutoTable.finalY + 20;

        // Signatures
        if (y + 40 > pdf.internal.pageSize.getHeight()) {
            pdf.addPage();
            y = margin;
        }

        const signatureTableBody = [
            [
                { content: '', styles: { minCellHeight: 25, halign: 'center' } },
                { content: '', styles: { minCellHeight: 25, halign: 'center' } }
            ],
            [
                { content: `______________________________\n${viatico.firmaSolicitanteNombre || ''}\nFirma Solicitante`, styles: { halign: 'center', valign: 'top' } },
                { content: `______________________________\n${viatico.firmaAutorizaNombre || ''}\nFirma de quien autoriza`, styles: { halign: 'center', valign: 'top' } }
            ]
        ];

        (pdf as any).autoTable({
            startY: y,
            body: signatureTableBody,
            theme: 'grid',
            styles: { fontSize: 8, cellPadding: 1, lineWidth: 0.1, lineColor: 0 },
            margin: { left: margin, right: margin }
        });

        const signatureY = y + 5;
        if (firmaSolicitanteBase64) {
            pdf.addImage(firmaSolicitanteBase64, 'PNG', margin + 30, signatureY, 60, 20);
        }
        if (firmaAutorizaBase64) {
            pdf.addImage(firmaAutorizaBase64, 'PNG', pageWidth/2 + 25, signatureY, 60, 20);
        }

        y = (pdf as any).lastAutoTable.finalY + 10;
        
        // Footer text and image
        pdf.setFontSize(8);
        pdf.text('FOR-ADM-03 Versión 03 Aprobado 2022-05-13', margin, y);
        pdf.text('Aprobó: Junta Directiva', margin, y + 4);
        
        if (supersaludImg) {
            pdf.addImage(supersaludImg, 'PNG', pageWidth - margin - 15, 30, 8, 100);
        }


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
