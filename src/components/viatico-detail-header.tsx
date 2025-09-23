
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
}

const fetchImageAsBase64 = async (url: string): Promise<string | null> => {
    if (!url) return null;
    try {
        if (url.startsWith('data:image')) return url;
        const proxyUrl = `https://images.weserv.nl/?url=${encodeURIComponent(url)}`;
        const response = await fetch(proxyUrl);
        if (!response.ok) return null;
        const blob = await response.blob();
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onloadend = () => resolve(reader.result as string);
            reader.onerror = reject;
            reader.readAsDataURL(blob);
        });
    } catch (error) {
        console.error("Error fetching image:", error);
        return null;
    }
};

export function ViaticoDetailHeader({ viatico }: ViaticoDetailHeaderProps) {
  const [isDownloading, setIsDownloading] = useState(false);
  const { toast } = useToast();

  const handlePrint = async () => {
    setIsDownloading(true);
    toast({ title: "Generando PDF...", description: "Por favor espera." });

    try {
        const pdf = new jsPDF({ orientation: 'p', unit: 'mm', format: 'letter' });
        const margin = 15;
        const footerHeight = 20; // Increased footer height
        const pageWidth = pdf.internal.pageSize.getWidth();
        const pageHeight = pdf.internal.pageSize.getHeight();
        let y = margin;

        const [headerImgBase64, footerImgBase64, firmaSolicitanteBase64, firmaAutorizaBase64] = await Promise.all([
            fetchImageAsBase64("https://i.ibb.co/xtrs6S1G/ENCABEZADO-VIATICOS.png"),
            fetchImageAsBase64("https://i.ibb.co/27PYMXbj/PIE-DE-PAGINA-VIATICOS.png"),
            fetchImageAsBase64(viatico.firmaSolicitanteFirma || ''),
            fetchImageAsBase64(viatico.firmaAutorizaFirma || '')
        ]);

        const addHeaderAndFooter = (doc: jsPDF) => {
            if (headerImgBase64) {
                const imgProps = doc.getImageProperties(headerImgBase64);
                const aspectRatio = imgProps.height / imgProps.width;
                const imgWidth = pageWidth;
                const imgHeight = imgWidth * aspectRatio;
                doc.addImage(headerImgBase64, 'PNG', 0, 0, imgWidth, imgHeight);
            }
            if (footerImgBase64) {
                const footerProps = doc.getImageProperties(footerImgBase64);
                const footerAspectRatio = footerProps.height / footerProps.width;
                const footerWidth = pageWidth;
                const calculatedFooterHeight = footerWidth * footerAspectRatio;
                doc.addImage(footerImgBase64, 'PNG', 0, pageHeight - calculatedFooterHeight, footerWidth, calculatedFooterHeight);
            }
        };

        addHeaderAndFooter(pdf);
        y = headerImgBase64 ? 25 : margin;

        // --- Header Tables ---
        const leftHeaderInfo = [
            [{ content: 'REGIONAL:', styles: { fontStyle: 'bold' } }, viatico.regional || ''],
            [{ content: 'CIUDAD/MUNICIPIO:', styles: { fontStyle: 'bold' } }, viatico.ciudadMunicipio || ''],
            [{ content: 'FECHA:', styles: { fontStyle: 'bold' } }, viatico.fecha ? new Date(viatico.fecha).toLocaleDateString('es-CO') : ''],
        ];

        (pdf as any).autoTable({
            startY: y,
            body: leftHeaderInfo,
            theme: 'grid',
            styles: { fontSize: 8, cellPadding: 0.5, lineWidth: 0.1, lineColor: 0 },
            columnStyles: { 0: { cellWidth: 35 } },
            margin: { left: margin, right: pageWidth / 2 + 5 }
        });

        const rightHeaderInfo = [
            [{ content: 'FORMATO SOLICITUD DE VIATICOS Y LEGALIZACION', styles: { fontStyle: 'bold', halign: 'center' } }],
            [{ content: `Consecutivo: ${viatico.consecutivo || 'N/A'}`, styles: { halign: 'center' } }]
        ];
        
        (pdf as any).autoTable({
            startY: y,
            body: rightHeaderInfo,
            theme: 'grid',
            styles: { fontSize: 8, cellPadding: 0.5, lineWidth: 0.1, lineColor: 0 },
            margin: { left: pageWidth / 2 + 5, right: margin }
        });

        y = (pdf as any).lastAutoTable.finalY + 5;


        // --- Main Info Table ---
        const info = [
            [{ content: "Nombre del trabajador:", styles: { fontStyle: 'bold'} }, { content: viatico.nombreTrabajador || '', colSpan: 3 }],
            [{ content: "Documento de identidad:", styles: { fontStyle: 'bold'} }, { content: viatico.documentoIdentidad || '', colSpan: 3 }],
            [{ content: "Cargo:", styles: { fontStyle: 'bold'} }, { content: viatico.cargo || '', colSpan: 3 }],
            [{ content: "Dependencia/area:", styles: { fontStyle: 'bold'} }, { content: viatico.dependencia || '', colSpan: 3 }],
            [{ content: "Nombre superior inmediato:", styles: { fontStyle: 'bold'} }, { content: viatico.nombreSuperior || '', colSpan: 3 }],
            [{ content: "Descripcion:", styles: { fontStyle: 'bold'} }, { content: viatico.descripcion || '', colSpan: 3, styles: { minCellHeight: 20 } }],
        ];

        (pdf as any).autoTable({
            startY: y,
            body: info,
            theme: 'grid',
            styles: { fontSize: 8, cellPadding: 1, lineWidth: 0.1, lineColor: 0 },
            columnStyles: { 0: { cellWidth: 40 } },
            margin: { left: margin, right: margin }
        });

        y = (pdf as any).lastAutoTable.finalY + 5;
        
        const items = viatico.items || [];
        const body = items.map(item => [
            item.fechaSalida ? new Date(item.fechaSalida).toLocaleDateString('es-CO') : '',
            item.fechaRetorno ? new Date(item.fechaRetorno).toLocaleDateString('es-CO') : '',
            item.origen,
            item.destino,
            item.transporteIntermunicipal,
            item.transporteUrbano,
            item.viaticoPernoctado,
            item.viaticosSinPernotar,
            item.alimentacion,
        ]);
        
        (pdf as any).autoTable({
            startY: y,
            head: [['Fecha de salida', 'Fecha de retorno', 'Origen', 'Destino', 'T. Intermunicipal', 'T. Urbano', 'V. Pernoctado', 'V. sin Pernotar', 'Alimentación']],
            body: body,
            theme: 'grid',
            headStyles: { fillColor: [220, 220, 220], textColor: 0, fontStyle: 'bold', fontSize: 7 },
            styles: { fontSize: 7, cellPadding: 1, lineWidth: 0.1, lineColor: 0 },
        });

        y = (pdf as any).lastAutoTable.finalY;

        (pdf as any).autoTable({
            startY: y,
            body: [[{ content: `Valor en letras: ${viatico.valorEnLetras}`, styles: { fontStyle: 'bold' }, colSpan: 9 }]],
            theme: 'grid',
        });
        
        y = (pdf as any).lastAutoTable.finalY + 20;
        
        if (y + 40 > pageHeight - footerHeight) {
            pdf.addPage();
            y = margin + 35;
        }

        const signatureTableY = y;
        
        const signatureTableBody = [
          [
            { content: firmaSolicitanteBase64 ? { image: firmaSolicitanteBase64, width: 60, height: 20 } : '', styles: { minCellHeight: 25, halign: 'center' } },
            { content: firmaAutorizaBase64 ? { image: firmaAutorizaBase64, width: 60, height: 20 } : '', styles: { minCellHeight: 25, halign: 'center' } }
          ],
          [
            { content: `______________________________\n${viatico.firmaSolicitanteNombre || ''}\nFirma Solicitante`, styles: { halign: 'center', valign: 'top' } },
            { content: `______________________________\n${viatico.firmaAutorizaNombre || ''}\nFirma de quien autoriza`, styles: { halign: 'center', valign: 'top' } }
          ]
        ];

        (pdf as any).autoTable({
            startY: signatureTableY,
            body: signatureTableBody,
            theme: 'plain',
            styles: { fontSize: 8, cellPadding: 1 },
            margin: { left: margin, right: margin },
        });

        const totalPages = pdf.internal.getNumberOfPages();
        for (let i = 1; i <= totalPages; i++) {
            pdf.setPage(i);
            addHeaderAndFooter(pdf);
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
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Descargando...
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
           <ViaticoStatusActions viaticoId={viatico.id} currentStatus={viatico.status || 'Pendiente'} />
        </CardContent>
      </Card>
    </>
  );
}
