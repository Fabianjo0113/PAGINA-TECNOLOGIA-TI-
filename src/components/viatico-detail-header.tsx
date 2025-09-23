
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
                const imgWidth = pageWidth - (margin * 2);
                const imgHeight = imgWidth * aspectRatio;
                doc.addImage(headerImgBase64, 'PNG', margin, margin, imgWidth, imgHeight);
            }
            if (footerImgBase64) {
                const footerProps = doc.getImageProperties(footerImgBase64);
                const footerAspectRatio = footerProps.height / footerProps.width;
                const footerWidth = pageWidth - (margin * 2);
                const calculatedFooterHeight = footerWidth * footerAspectRatio;
                doc.addImage(footerImgBase64, 'PNG', margin, pageHeight - calculatedFooterHeight - 5, footerWidth, calculatedFooterHeight);
            }
        };

        addHeaderAndFooter(pdf);
        y = headerImgBase64 ? margin + 35 : margin;

        const info = [
            ["REGIONAL:", viatico.regional || '', "CIUDAD/MUNICIPIO:", viatico.ciudadMunicipio || ''],
            ["FECHA:", viatico.fecha ? new Date(viatico.fecha).toLocaleDateString('es-CO') : ''],
            ["Nombre del trabajador:", { content: viatico.nombreTrabajador || '', colSpan: 3 }],
            ["Documento de identidad:", { content: viatico.documentoIdentidad || '', colSpan: 3 }],
            ["Cargo:", { content: viatico.cargo || '', colSpan: 3 }],
            ["Dependencia/area:", { content: viatico.dependencia || '', colSpan: 3 }],
            ["Nombre superior inmediato:", { content: viatico.nombreSuperior || '', colSpan: 3 }],
            ["Descripcion:", { content: viatico.descripcion || '', colSpan: 3, styles: { minCellHeight: 20 } }],
        ];

        (pdf as any).autoTable({
            startY: y,
            body: info,
            theme: 'grid',
            styles: { fontSize: 8, cellPadding: 1, lineWidth: 0.1, lineColor: 0 },
            columnStyles: { 0: { fontStyle: 'bold', cellWidth: 40 }, 2: { fontStyle: 'bold', cellWidth: 40 } },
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

        y = (pdf as any).lastAutoTable.finalY + 5;

        (pdf as any).autoTable({
            startY: y,
            body: [[{ content: `Valor en letras: ${viatico.valorEnLetras}`, styles: { fontStyle: 'bold' } }]],
            theme: 'grid',
        });
        
        y = (pdf as any).lastAutoTable.finalY + 20;
        
        if (y + 40 > pageHeight - footerHeight) {
            pdf.addPage();
            y = margin + 35;
        }

        if (firmaSolicitanteBase64) pdf.addImage(firmaSolicitanteBase64, 'PNG', margin, y, 60, 20);
        if (firmaAutorizaBase64) pdf.addImage(firmaAutorizaBase64, 'PNG', pageWidth / 2, y, 60, 20);
        
        y += 25;
        
        (pdf as any).autoTable({
            startY: y,
            body: [[
                { content: `${viatico.firmaSolicitanteNombre}\nFirma Solicitante`, styles: { halign: 'center' } },
                { content: `${viatico.firmaAutorizaNombre}\nFirma de quien autoriza`, styles: { halign: 'center' } }
            ]],
            theme: 'plain',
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
