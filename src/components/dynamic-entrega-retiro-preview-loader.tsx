
"use client";

import dynamic from 'next/dynamic';
import type { EntregaRetiroActaData } from '@/lib/schema';
import ActaEntregaRetiroPreviewLoading from '@/app/actas/entrega-retiro/[id]/loading';
import { Button } from "@/components/ui/button";
import { Download, Loader2, Mail, Copy, Check } from 'lucide-react';
import { useState } from 'react';
import { useToast } from "@/hooks/use-toast";
import { Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, WidthType, BorderStyle, AlignmentType, ImageRun, Header, Footer, ShadingType } from 'docx';
import { saveAs } from 'file-saver';

const EntregaRetiroActaPreviewClientDynamic = dynamic(() => import('@/components/entrega-retiro-acta-preview-client'), {
  ssr: false,
  loading: () => <ActaEntregaRetiroPreviewLoading />,
});

interface DynamicEntregaRetiroPreviewLoaderProps {
  acta: EntregaRetiroActaData & { id: string };
}

async function fetchImageAsBuffer(url: string): Promise<Buffer | null> {
    if (!url) return null;
    try {
        let finalUrl = url;
        if (!url.startsWith('data:') && !url.startsWith('blob:')) {
            finalUrl = `https://images.weserv.nl/?url=${encodeURIComponent(url)}`;
        }
        
        const response = await fetch(finalUrl);

        if (!response.ok) {
            console.error(`Failed to fetch image from ${url}: ${response.status} ${response.statusText}`);
            return null;
        }
        const arrayBuffer = await response.arrayBuffer();
        return Buffer.from(arrayBuffer);
    } catch (error) {
        console.error("Error fetching or converting image:", error);
        return null;
    }
}

export default function DynamicEntregaRetiroPreviewLoader({ acta }: DynamicEntregaRetiroPreviewLoaderProps) {
  const { toast } = useToast();
  const [isDownloading, setIsDownloading] = useState(false);
  const [isGeneratingLink, setIsGeneratingLink] = useState(false);
  const [isEmailDialogOpen, setIsEmailDialogOpen] = useState(false);
  const [recipientEmail, setRecipientEmail] = useState('');
  const [generatedLink, setGeneratedLink] = useState<string | null>(null);
  const [hasCopied, setHasCopied] = useState(false);

  const generateDocx = async (actaData: EntregaRetiroActaData & { id: string }) => {
    try {
        const [headerImageBuffer, entregadoPorFirmaBuffer, recibidoPorFirmaBuffer, footerImageBuffer] = await Promise.all([
          fetchImageAsBuffer("https://i.ibb.co/hRmNq6qD/Imagen4.png"),
          fetchImageAsBuffer(actaData.entregadoPorFirma || ''),
          fetchImageAsBuffer(actaData.recibidoPorFirma || ''),
          fetchImageAsBuffer("https://i.ibb.co/4w1zvJKL/pie-de-pagina.png")
        ]);
        
        if (!headerImageBuffer) {
          throw new Error("Could not load header image.");
        }

        const createHeaderCell = (text: string) => new TableCell({
            children: [new Paragraph({ children: [new TextRun({ text, bold: true, color: "FFFFFF" })] })],
            shading: { fill: "2E75B5", type: ShadingType.CLEAR, color: "auto" },
        });

        const doc = new Document({
            sections: [{
                headers: {
                    default: new Header({
                        children: [new Paragraph({
                            children: [new ImageRun({ data: headerImageBuffer, transformation: { width: 600, height: 75 } })],
                        })],
                    }),
                },
                 footers: {
                    default: new Footer({
                        children: footerImageBuffer ? [new Paragraph({
                            children: [new ImageRun({ data: footerImageBuffer, transformation: { width: 600, height: 30 } })],
                            alignment: AlignmentType.CENTER
                        })] : [],
                    }),
                },
                children: [
                    new Paragraph({
                        children: [
                            new TextRun({ text: "ACTA DE ENTREGA Y RETIRO DE EQUIPO", bold: true }),
                            new TextRun({ text: `\t${actaData.consecutivo || acta.id}`, color: "FF0000", bold: true }),
                        ],
                        alignment: AlignmentType.END,
                    }),
                    new Paragraph({ text: `No. Caso Zonatic: ${actaData.noCasoZonatic || 'N/A'}` }),
                    new Paragraph({ text: `Fecha: ${actaData.fecha || 'N/A'}` }),
                    new Paragraph({ text: `Ubicación: ${actaData.ubicacion || 'N/A'}` }),
                    new Paragraph({ text: `Observaciones: ${actaData.observacionesActa || 'N/A'}` }),
                     new Table({
                        width: { size: 100, type: WidthType.PERCENTAGE },
                        rows: [
                            new TableRow({
                                children: [
                                    createHeaderCell("Entregado por:"),
                                    createHeaderCell("Recibido por:"),
                                ]
                            }),
                             new TableRow({
                                children: [
                                    new TableCell({
                                        children: entregadoPorFirmaBuffer ? [new Paragraph({ children: [new ImageRun({ data: entregadoPorFirmaBuffer, transformation: { width: 150, height: 75 } })] })] : [new Paragraph({ text: actaData.entregadoPorNombre || '' })]
                                    }),
                                    new TableCell({
                                        children: recibidoPorFirmaBuffer ? [new Paragraph({ children: [new ImageRun({ data: recibidoPorFirmaBuffer, transformation: { width: 150, height: 75 } })] })] : [new Paragraph({ text: actaData.recibidoPorNombre || '' })]
                                    }),
                                ]
                            })
                        ]
                    })
                ],
            }],
        });
        return doc;
    } catch (error) {
        console.error("Error creating DOCX:", error);
        toast({ title: "Error", description: "No se pudo generar el documento.", variant: "destructive" });
        return null;
    }
  };

  const handleDownloadDocx = async () => {
    setIsDownloading(true);
    toast({ title: "Generando Documento...", description: "Por favor, espera." });
    
    const doc = await generateDocx(acta);
    if (doc) {
        Packer.toBlob(doc).then(blob => {
            const safeConsecutivo = acta.consecutivo ? acta.consecutivo.replace(/[^a-zA-Z0-9-_]/g, '_') : acta.id;
            saveAs(blob, `acta-entrega-retiro-${safeConsecutivo}.docx`);
            toast({ title: "Documento Generado", description: "El archivo .docx se ha descargado." });
        }).catch(err => {
            console.error("Error packing DOCX:", err);
            toast({ title: "Error", description: "No se pudo empaquetar el documento.", variant: "destructive" });
        });
    }

    setIsDownloading(false);
  };
  
  const handleEmailFlow = async () => {
     toast({ title: "Función no implementada", description: "La generación de PDF para email está en desarrollo.", variant: "default" });
  };

  const openEmailDialog = () => {
    setRecipientEmail('');
    setGeneratedLink(null);
    setHasCopied(false);
    setIsEmailDialogOpen(true);
  };

  const copyToClipboard = () => {
    if (generatedLink) {
      navigator.clipboard.writeText(generatedLink);
      setHasCopied(true);
      setTimeout(() => setHasCopied(false), 2000);
    }
  };

  const subject = `Acta de Entrega/Retiro: ${acta.consecutivo || acta.id}`;
  const body = `Hola,\n\nPuedes ver el acta de Entrega/Retiro en el siguiente enlace:\n\n${generatedLink || ''}\n\nSaludos.`;
  const mailtoLink = `mailto:${encodeURIComponent(recipientEmail)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

  return (
    <>
      <div className="flex justify-end mb-4 print-hide">
        <Button onClick={handleDownloadDocx} disabled={isDownloading}>
          {isDownloading ? (
            <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Descargando...</>
          ) : (
            <><Download className="mr-2 h-4 w-4" /> Descargar DOCX</>
          )}
        </Button>
      </div>
      <EntregaRetiroActaPreviewClientDynamic acta={acta} />
    </>
  );
}
