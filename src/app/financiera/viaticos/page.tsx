
"use client";

import { useState, useRef } from 'react';
import { ViaticosForm } from '@/components/viaticos-form';
import type { ViaticosData, ViaticoItem } from '@/lib/schema';
import { saveViatico } from '@/app/actions';
import { useToast } from "@/hooks/use-toast";
import { useRouter } from 'next/navigation';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { useForm, FormProvider } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ViaticosDataSchema } from '@/lib/schema';
import { Button } from '@/components/ui/button';
import { Download, Loader2 } from 'lucide-react';
import { addDays } from 'date-fns';

const formatCurrency = (value: number | undefined | null) => {
    if (value === undefined || value === null) return '$ 0';
    return new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: 'COP',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(value);
};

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

const defaultFormValues: ViaticosData = {
    fecha: new Date(),
    nombreTrabajador: '',
    documentoIdentidad: '',
    cargoTrabajador: '',
    dependencia: '',
    nombreSuperior: '',
    regional: '',
    ciudadMunicipio: '',
    descripcion: '',
    items: [{ fechaSalida: new Date(), fechaRetorno: addDays(new Date(), 1), origen: '', destino: '', transporteIntermunicipal: 0, transporteUrbano: 0, viaticoPernoctado: 0, viaticosSinPernoctar: 0, alimentacion: 0 }],
    valorEnLetras: '',
    status: 'Pendiente',
    firmaSolicitanteNombre: '',
    firmaSolicitanteFirma: '',
    firmaAutorizaNombre: '',
    firmaAutorizaFirma: '',
};

export default function ViaticosPage() {
  const { toast } = useToast();
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  
  const form = useForm<ViaticosData>({
    resolver: zodResolver(ViaticosDataSchema),
    defaultValues: defaultFormValues,
    mode: 'onBlur',
  });

  const generatePdf = async (data: ViaticosData) => {
      const pdf = new jsPDF({ orientation: 'p', unit: 'mm', format: 'letter' });
      const margin = 15;
      const pageWidth = pdf.internal.pageSize.getWidth();
      let y = margin;
      
      const headerImgBase64 = await fetchImageAsBase64("https://i.ibb.co/hRmNq6qD/Imagen4.png");
      if (headerImgBase64) {
          const imgProps = pdf.getImageProperties(headerImgBase64);
          const pdfWidth = pageWidth - margin * 2;
          const pdfHeight = (imgProps.height * pdfWidth) / imgProps.width;
          pdf.addImage(headerImgBase64, 'PNG', margin, y, pdfWidth, pdfHeight);
          y += pdfHeight + 5;
      }

      (pdf as any).autoTable({
        startY: y,
        html: '#viaticos-info-table', // Assuming we add an ID to the table in the form
        theme: 'grid',
        styles: { fontSize: 8, cellPadding: 1, lineWidth: 0.1, lineColor: 0 },
        margin: { left: margin, right: margin }
      });
      y = (pdf as any).lastAutoTable.finalY + 5;

      const items = data.items || [];
      const body = items.map(item => [
          item.fechaSalida ? format(new Date(item.fechaSalida), 'P', { locale: es }) : '',
          item.fechaRetorno ? format(new Date(item.fechaRetorno), 'P', { locale: es }) : '',
          item.origen,
          item.destino,
          formatCurrency(item.transporteIntermunicipal),
          formatCurrency(item.transporteUrbano),
          formatCurrency(item.viaticoPernoctado),
          formatCurrency(item.viaticosSinPernoctar),
          formatCurrency(item.alimentacion),
          formatCurrency((Number(item.transporteIntermunicipal) || 0) + (Number(item.transporteUrbano) || 0) + (Number(item.viaticoPernoctado) || 0) + (Number(item.viaticosSinPernoctar) || 0) + (Number(item.alimentacion) || 0)),
      ]);

      const totals = items.reduce((acc, item) => {
            acc.transporteIntermunicipal += Number(item.transporteIntermunicipal) || 0;
            acc.transporteUrbano += Number(item.transporteUrbano) || 0;
            acc.viaticoPernoctado += Number(item.viaticoPernoctado) || 0;
            acc.viaticosSinPernoctar += Number(item.viaticosSinPernoctar) || 0;
            acc.alimentacion += Number(item.alimentacion) || 0;
            acc.total += (Number(item.transporteIntermunicipal) || 0) + (Number(item.transporteUrbano) || 0) + (Number(item.viaticoPernoctado) || 0) + (Number(item.viaticosSinPernoctar) || 0) + (Number(item.alimentacion) || 0);
            return acc;
        }, { transporteIntermunicipal: 0, transporteUrbano: 0, viaticoPernoctado: 0, viaticosSinPernoctar: 0, alimentacion: 0, total: 0 });

      (pdf as any).autoTable({
          startY: y,
          head: [[
              'Fecha Salida', 'Fecha Retorno', 'Origen', 'Destino',
              'Trans. Interm.', 'Trans. Urbano', 'V. Pernoctado',
              'V. Sin Pernoc.', 'Alimentación', 'Total'
          ]],
          body: body,
          foot: [[
              { content: 'Total', colSpan: 4, styles: { halign: 'right', fontStyle: 'bold' } },
              { content: formatCurrency(totals.transporteIntermunicipal), styles: { fontStyle: 'bold' } },
              { content: formatCurrency(totals.transporteUrbano), styles: { fontStyle: 'bold' } },
              { content: formatCurrency(totals.viaticoPernoctado), styles: { fontStyle: 'bold' } },
              { content: formatCurrency(totals.viaticosSinPernoctar), styles: { fontStyle: 'bold' } },
              { content: formatCurrency(totals.alimentacion), styles: { fontStyle: 'bold' } },
              { content: formatCurrency(totals.total), styles: { fontStyle: 'bold' } },
          ]],
          theme: 'grid',
          styles: { fontSize: 6, cellPadding: 1, lineWidth: 0.1, lineColor: 0 },
          headStyles: { fontStyle: 'bold', fillColor: [230, 230, 230] },
          footStyles: { fontStyle: 'bold', fillColor: [230, 230, 230], halign: 'right' },
          columnStyles: { 9: { halign: 'right' } },
          margin: { left: margin, right: margin }
      });

      y = (pdf as any).lastAutoTable.finalY + 5;

      const [firmaSolicitante, firmaAutoriza] = await Promise.all([
          fetchImageAsBase64(data.firmaSolicitanteFirma || ''),
          fetchImageAsBase64(data.firmaAutorizaFirma || '')
      ]);

      (pdf as any).autoTable({
          startY: y,
          body: [
              [
                  { content: firmaSolicitante ? { image: firmaSolicitante, width: 60, height: 20 } : '', styles: { minCellHeight: 25, halign: 'center' } },
                  { content: firmaAutoriza ? { image: firmaAutoriza, width: 60, height: 20 } : '', styles: { minCellHeight: 25, halign: 'center' } }
              ],
              [
                  { content: `${data.firmaSolicitanteNombre || ''}\nFirma Solicitante`, styles: { halign: 'center' } },
                  { content: `${data.firmaAutorizaNombre || ''}\nFirma Autoriza`, styles: { halign: 'center' } }
              ]
          ],
          theme: 'grid',
          styles: { fontSize: 8, cellPadding: 1, lineWidth: 0.1, lineColor: 0 },
          margin: { left: margin, right: margin }
      });

      const safeConsecutivo = data.consecutivo || 'viatico';
      pdf.save(`viatico-${safeConsecutivo}.pdf`);
  };

  const handleSubmit = async (data: ViaticosData) => {
    setIsLoading(true);
    const result = await saveViatico(data);
    
    if (result.id && result.consecutivoPlaceholder) {
      toast({
        title: "Viático Guardado",
        description: `El viático ha sido guardado con consecutivo: ${result.consecutivoPlaceholder}.`,
      });
      
      await generatePdf({ ...data, consecutivo: result.consecutivoPlaceholder });
      
      setIsLoading(false);
      router.push(`/financiera/viaticos/historial`);
    } else {
      setIsLoading(false);
      toast({
        title: "Error al Guardar",
        description: result.error || "No se pudo guardar el viático.",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold tracking-tight">Nueva Solicitud de Viáticos</h1>
      <p className="text-muted-foreground">
        Sigue los pasos para completar tu solicitud. Los campos se irán validando a medida que avanzas.
      </p>
      <FormProvider {...form}>
        <ViaticosForm
          initialData={defaultFormValues}
          isLoading={isLoading}
          onSubmit={handleSubmit}
        />
      </FormProvider>
    </div>
  );
}
