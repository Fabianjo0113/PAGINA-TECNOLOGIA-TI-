
"use client";

import type { RemisionData } from '@/lib/schema';
import { Button } from "@/components/ui/button";
import { ArrowLeft, Download, Loader2, Mail, Copy, Check, Edit } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { useToast } from "@/hooks/use-toast";
import { Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, WidthType, BorderStyle, AlignmentType, ImageRun, Header, Footer, PageNumber } from 'docx';
import { saveAs } from 'file-saver';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { uploadPdfAndGetUrl } from '@/lib/actions';
import { RemisionStatusActions } from '@/components/remision-status-actions';
import { RemisionPreview } from './remision-preview';

interface RemisionPreviewClientProps {
  remision: RemisionData & { id: string };
}

async function fetchImageAsBuffer(url: string): Promise<Buffer | null> {
    if (!url) return null;
    try {
        // Handle blob URLs, data URLs, and external URLs appropriately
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

export default function RemisionPreviewClient({ remision }: RemisionPreviewClientProps) {
  const { toast } = useToast();
  const [isDownloading, setIsDownloading] = useState(false);
  const [isGeneratingLink, setIsGeneratingLink] = useState(false);
  const [isEmailDialogOpen, setIsEmailDialogOpen] = useState(false);
  const [recipientEmail, setRecipientEmail] = useState('');
  const [generatedLink, setGeneratedLink] = useState<string | null>(null);
  const [hasCopied, setHasCopied] = useState(false);
  
  const generateDocx = async (remisionData: RemisionData & { id: string }) => {
     try {
        const [headerImageBuffer, footerImageBuffer, entregaFirmaBuffer, recibeFirmaBuffer] = await Promise.all([
          fetchImageAsBuffer("https://i.ibb.co/hRmNq6qD/Imagen4.png"),
          fetchImageAsBuffer("https://i.ibb.co/4w1zvJKL/pie-de-pagina.png"),
          fetchImageAsBuffer(remisionData.entregaFirma || ''),
          fetchImageAsBuffer(remisionData.recibeFirma || '')
        ]);
        
        if (!headerImageBuffer) {
          throw new Error("Could not load header image.");
        }

        const selectedTypes = Object.entries(remisionData.tiposItems)
            .filter(([, value]) => value)
            .map(([key]) => {
                if (key === 'equipos') return 'Equipos';
                if (key === 'facturas') return 'Facturas';
                if (key === 'otros') return 'Otros';
                return '';
            })
            .filter(Boolean)
            .join(', ');

        const elementosRows = remisionData.elementos.map(el => new TableRow({
            children: [
                new TableCell({ children: [new Paragraph({ text: el.serial || '' })] }),
                new TableCell({ children: [new Paragraph({ text: String(el.cantidad) })] }),
                new TableCell({ children: [new Paragraph({ text: el.descripcion || '' })] }),
            ]
        }));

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
                            new TextRun({ text: "GUÍA DE REMISIÓN", bold: true, size: 28 }),
                            new TextRun({ text: `\t${remisionData.consecutivo || remision.id}`, color: "FF0000", bold: true, size: 28 }),
                        ],
                        alignment: AlignmentType.END,
                    }),
                    new Paragraph({ text: `Fecha Solicitud: ${remisionData.fechaSolicitud ? new Date(remisionData.fechaSolicitud).toLocaleDateString() : 'N/A'}` }),
                    new Paragraph({ text: `Origen: ${remisionData.origen || 'N/A'}` }),
                    new Paragraph({ text: `Destino: ${remisionData.destino || 'N/A'}` }),
                    new Paragraph({ text: `Tipos de Ítems: ${selectedTypes || 'N/A'}`, bold: true }),
                    new Paragraph({ text: '' }), // Spacer
                    new Table({
                        width: { size: 100, type: WidthType.PERCENTAGE },
                        rows: [
                             new TableRow({
                                children: [
                                    new TableCell({ children: [new Paragraph({ text: "Serial/No.Parte/Documento", bold: true })] }),
                                    new TableCell({ children: [new Paragraph({ text: "Cantidad", bold: true })] }),
                                    new TableCell({ children: [new Paragraph({ text: "Descripción", bold: true })] }),
                                ]
                             }),
                            ...elementosRows,
                        ]
                    }),
                    new Paragraph({ text: '' }), // Spacer
                    new Paragraph({ text: `Observaciones: ${remisionData.observaciones || 'N/A'}`, heading: "Heading2" }),
                    new Paragraph({ text: '' }),
                    new Table({
                        width: { size: 100, type: WidthType.PERCENTAGE },
                        rows: [
                             new TableRow({
                                children: [
                                    new TableCell({ children: [new Paragraph({ text: "Entrega:" }), new Paragraph({ text: remisionData.entregaNombre || '' })] }),
                                    new TableCell({ children: [new Paragraph({ text: "Recibe:" }), new Paragraph({ text: remisionData.recibeNombre || '' })] }),
                                ]
                             }),
                             new TableRow({
                                children: [
                                    new TableCell({
                                        children: entregaFirmaBuffer ? [new Paragraph({ children: [new ImageRun({ data: entregaFirmaBuffer, transformation: { width: 150, height: 75 } })] })] : [new Paragraph({ text: "" })]
                                    }),
                                    new TableCell({
                                        children: recibeFirmaBuffer ? [new Paragraph({ children: [new ImageRun({ data: recibeFirmaBuffer, transformation: { width: 150, height: 75 } })] })] : [new Paragraph({ text: "" })]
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
        console.error("Error creating DOCX for remision:", error);
        toast({ title: "Error", description: "No se pudo generar el documento.", variant: "destructive" });
        return null;
    }
  };


  const handleDownloadDocx = async () => {
    setIsDownloading(true);
    toast({ title: "Generando Documento...", description: "Por favor, espera." });
    
    const doc = await generateDocx(remision);

    if (doc) {
      Packer.toBlob(doc).then(blob => {
          const safeConsecutivo = remision.consecutivo ? remision.consecutivo.replace(/[^a-zA-Z0-9-_]/g, '_') : remision.id;
          saveAs(blob, `remision-${safeConsecutivo}.docx`);
          toast({ title: "Documento Generado", description: `La remisión ${safeConsecutivo} se ha descargado.` });
      }).catch(err => {
        console.error("Error packing DOCX:", err);
        toast({ title: "Error", description: "No se pudo empaquetar el documento.", variant: "destructive" });
      });
    }
    
    setIsDownloading(false);
  };

  const handleEmailFlow = async () => {
     // For now, this is just a placeholder to show the dialog flow.
     // In a real implementation, you would generate the PDF here.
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

  const subject = `Remisión: ${remision.consecutivo || remision.id}`;
  const body = `Hola,\n\nPuedes ver la remisión en el siguiente enlace:\n\n${generatedLink || ''}\n\nSaludos.`;
  const mailtoLink = `mailto:${encodeURIComponent(recipientEmail)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

  return (
    <div className="remision-preview-container">
        <div className="container mx-auto py-6 px-4 print-hide">
             <div className="flex flex-col sm:flex-row gap-4 justify-between items-center mb-6">
                <Button variant="outline" asChild>
                    <Link href="/remisiones/historial">
                        <ArrowLeft className="mr-2 h-4 w-4" /> Volver al Historial
                    </Link>
                </Button>
                <h1 className="text-xl md:text-2xl font-bold text-center sm:text-left flex-grow">
                  Detalle de Remisión: {remision.consecutivo}
                </h1>
                <div className="flex gap-2">
                    <Button variant="outline" asChild>
                      <Link href={`/remisiones/${remision.id}/edit`}>
                        <Edit className="mr-2 h-4 w-4" /> Editar
                      </Link>
                    </Button>
                    <Button onClick={handleDownloadDocx} disabled={isDownloading}>
                    {isDownloading ? (
                        <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Descargando...
                        </>
                    ) : (
                        <>
                        <Download className="mr-2 h-4 w-4" /> Descargar DOCX
                        </>
                    )}
                    </Button>
                    <Button variant="outline" onClick={openEmailDialog}>
                        <Mail className="mr-2 h-4 w-4" /> Enviar por Correo
                    </Button>
                    <Dialog open={isEmailDialogOpen} onOpenChange={setIsEmailDialogOpen}>
                      <DialogContent className="sm:max-w-md">
                        {isGeneratingLink && !generatedLink ? (
                            <div className="py-8">
                                <DialogHeader>
                                <DialogTitle className="text-center">Generando Enlace...</DialogTitle>
                                <DialogDescription className="text-center">
                                    Por favor espere mientras se procesa y sube el PDF.
                                </DialogDescription>
                                </DialogHeader>
                                <div className="flex items-center justify-center p-8">
                                <Loader2 className="h-10 w-10 animate-spin text-primary" />
                                </div>
                            </div>
                        ) : !generatedLink ? (
                          <>
                            <DialogHeader>
                              <DialogTitle>Enviar por Correo Electrónico</DialogTitle>
                              <DialogDescription>
                                Se generará un enlace seguro para compartir el PDF. Ingresa el correo del destinatario.
                              </DialogDescription>
                            </DialogHeader>
                            <div className="grid gap-4 py-4">
                              <div className="grid grid-cols-4 items-center gap-4">
                                <Label htmlFor="email" className="text-right">Correo</Label>
                                <Input id="email" type="email" value={recipientEmail} onChange={(e) => setRecipientEmail(e.target.value)} className="col-span-3" />
                              </div>
                            </div>
                            <DialogFooter>
                              <Button variant="outline" onClick={() => setIsEmailDialogOpen(false)}>Cancelar</Button>
                              <Button onClick={handleEmailFlow} disabled={isGeneratingLink}>
                                {isGeneratingLink ? 'Generando...' : 'Generar Enlace'}
                              </Button>
                            </DialogFooter>
                          </>
                        ) : (
                          <>
                            <DialogHeader>
                              <DialogTitle>Enlace Generado Exitosamente</DialogTitle>
                              <DialogDescription>
                                Copia el enlace para compartirlo o abre tu cliente de correo para enviarlo directamente.
                              </DialogDescription>
                            </DialogHeader>
                            <div className="flex items-center space-x-2 pt-4">
                              <Input value={generatedLink} readOnly />
                              <Button type="button" size="sm" className="px-3" onClick={copyToClipboard}>
                                {hasCopied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                                <span className="sr-only">Copiar</span>
                              </Button>
                            </div>
                            <DialogFooter className="sm:justify-between pt-4">
                               <Button variant="outline" onClick={() => setIsEmailDialogOpen(false)}>Cerrar</Button>
                               <Button asChild>
                                  <a href={mailtoLink} target="_blank" rel="noopener noreferrer">Abrir en Correo</a>
                               </Button>
                            </DialogFooter>
                          </>
                        )}
                      </DialogContent>
                    </Dialog>
                </div>
            </div>
            <RemisionStatusActions remisionId={remision.id} currentStatus={remision.estado} />
        </div>
      <RemisionPreview data={remision} />
    </div>
  );
}
