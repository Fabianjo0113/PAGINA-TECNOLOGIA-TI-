
"use client";

import type { RemisionData } from '@/lib/schema';
import { Button } from "@/components/ui/button";
import { ArrowLeft, Download, Loader2, Mail, Copy, Check, Edit, FileText } from 'lucide-react';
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
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import type { UserOptions } from 'jspdf-autotable';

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
  const [isDownloadingDocx, setIsDownloadingDocx] = useState(false);
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);
  const [isGeneratingLink, setIsGeneratingLink] = useState(false);
  const [isEmailDialogOpen, setIsEmailDialogOpen] = useState(false);
  const [recipientEmail, setRecipientEmail] = useState('');
  const [generatedLink, setGeneratedLink] = useState<string | null>(null);
  const [hasCopied, setHasCopied] = useState(false);
  
  const generateDocx = async (remisionData: RemisionData & { id: string }) => {
     try {
        const [headerImageBuffer, footerImageBuffer, entregaFirmaBuffer, recibeFirmaBuffer] = await Promise.all([
          fetchImageAsBuffer("https://i.ibb.co/JWCVcrS8/ECABEZADO.png"),
          fetchImageAsBuffer("https://i.ibb.co/4w1zvJKL/pie-de-pagina.png"),
          fetchImageAsBuffer(remisionData.entregaFirma || ''),
          fetchImageAsBuffer(remisionData.recibeFirma || '')
        ]);
        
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
                        children: headerImageBuffer ? [new Paragraph({
                            children: [new ImageRun({ data: headerImageBuffer, transformation: { width: 600, height: 75 } })],
                        })] : [],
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
    setIsDownloadingDocx(true);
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
    
    setIsDownloadingDocx(false);
  };
  
   const handleDownloadPdf = async () => {
    setIsDownloadingPdf(true);
    toast({ title: "Generando PDF...", description: "Por favor, espera." });

    try {
        const pdf = new jsPDF({ orientation: 'p', unit: 'mm', format: 'letter' });
        
        const [headerImgBase64, footerImgBase64, entregaFirmaBase64, recibeFirmaBase64] = await Promise.all([
          fetchImageAsBuffer("https://i.ibb.co/JWCVcrS8/ECABEZADO.png"),
          fetchImageAsBuffer("https://i.ibb.co/4w1zvJKL/pie-de-pagina.png"),
          fetchImageAsBuffer(remision.entregaFirma || ''),
          fetchImageAsBuffer(remision.recibeFirma || ''),
        ]);

        const addHeaderAndFooter = (doc: jsPDF, footerBase64: string | null) => {
            if (headerImgBase64) {
                const headerProps = doc.getImageProperties(headerImgBase64);
                const headerAspectRatio = headerProps.width / headerProps.height;
                const headerPdfWidth = doc.internal.pageSize.getWidth();
                const headerPdfHeight = headerPdfWidth / headerAspectRatio;
                doc.addImage(headerImgBase64, 'PNG', 0, 0, headerPdfWidth, headerPdfHeight);
            }
            if (footerBase64) {
                const footerProps = doc.getImageProperties(footerBase64);
                const footerAspectRatio = footerProps.width / footerProps.height;
                const footerPdfWidth = doc.internal.pageSize.getWidth();
                const footerPdfHeight = footerPdfWidth / footerAspectRatio;
                doc.addImage(footerBase64, 'PNG', 0, doc.internal.pageSize.getHeight() - footerPdfHeight, footerPdfWidth, footerPdfHeight);
            }
        };
        
        addHeaderAndFooter(pdf, footerImgBase64);
        let yPos = headerImgBase64 ? (pdf.internal.pageSize.getWidth() / pdf.getImageProperties(headerImgBase64).width * pdf.getImageProperties(headerImgBase64).height) + 5 : 20;

        pdf.setFontSize(16);
        pdf.setFont('helvetica', 'bold');
        pdf.text("GUÍA DE REMISIÓN", pdf.internal.pageSize.getWidth() - 15, yPos, { align: 'right' });
        pdf.setTextColor(255, 0, 0);
        pdf.text(remision.consecutivo || '', pdf.internal.pageSize.getWidth() - 15, yPos + 7, { align: 'right' });
        pdf.setTextColor(0, 0, 0);
        pdf.setFontSize(10);
        yPos += 15;

        (pdf as any).autoTable({
          startY: yPos,
          body: [
            [
              { content: `Fecha Solicitud: ${remision.fechaSolicitud ? new Date(remision.fechaSolicitud).toLocaleDateString() : 'N/A'}`, styles: { fontStyle: 'bold' } },
              { content: `Origen: ${remision.origen}`, styles: { fontStyle: 'bold' } }
            ],
            [
              { content: `Destino: ${remision.destino}`, styles: { fontStyle: 'bold' } },
              { content: `Tipos de Ítems: ${Object.entries(remision.tiposItems).filter(([,v])=>v).map(([k])=>k).join(', ')}`, styles: { fontStyle: 'bold' } }
            ]
          ],
          theme: 'plain',
        });
        
        yPos = (pdf as any).lastAutoTable.finalY + 5;

        (pdf as any).autoTable({
            startY: yPos,
            head: [['Serial/ID', 'Cantidad', 'Descripción']],
            body: remision.elementos.map(el => [el.serial || '', el.cantidad, el.descripcion || '']),
            theme: 'striped',
            headStyles: { fillColor: [22, 163, 74] },
        });

        yPos = (pdf as any).lastAutoTable.finalY + 10;
        
        pdf.setFont('helvetica', 'bold');
        pdf.text('Observaciones:', 15, yPos);
        pdf.setFont('helvetica', 'normal');
        pdf.text(remision.observaciones || 'N/A', 15, yPos + 5, { maxWidth: pdf.internal.pageSize.getWidth() - 30 });
        yPos += 20;
        
        // Signatures
        const signatureY = yPos + 10;
        pdf.line(15, signatureY + 30, 85, signatureY + 30);
        pdf.text('Entrega', 45, signatureY + 35, { align: 'center'});
        pdf.text(remision.entregaNombre || '', 45, signatureY + 40, { align: 'center'});
        if (entregaFirmaBase64) {
          pdf.addImage(entregaFirmaBase64, 'PNG', 30, signatureY, 50, 25);
        }

        pdf.line(125, signatureY + 30, 195, signatureY + 30);
        pdf.text('Recibe', 160, signatureY + 35, { align: 'center'});
        pdf.text(remision.recibeNombre || '', 160, signatureY + 40, { align: 'center'});
        if (recibeFirmaBase64) {
          pdf.addImage(recibeFirmaBase64, 'PNG', 140, signatureY, 50, 25);
        }

        const safeConsecutivo = remision.consecutivo ? remision.consecutivo.replace(/[^a-zA-Z0-9-_]/g, '_') : remision.id;
        pdf.save(`remision-${safeConsecutivo}.pdf`);

        toast({ title: "PDF Generado", description: "El archivo PDF se ha descargado." });
    } catch (error) {
        console.error("Error generating PDF:", error);
        toast({ title: "Error", description: "No se pudo generar el PDF. " + (error instanceof Error ? error.message : ''), variant: "destructive" });
    } finally {
        setIsDownloadingPdf(false);
    }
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
                    <Button onClick={handleDownloadDocx} disabled={isDownloadingDocx || isDownloadingPdf}>
                      {isDownloadingDocx ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Descargando...</> : <><Download className="mr-2 h-4 w-4" /> Descargar DOCX</>}
                    </Button>
                    <Button onClick={handleDownloadPdf} disabled={isDownloadingPdf || isDownloadingDocx}>
                      {isDownloadingPdf ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Descargando...</> : <><FileText className="mr-2 h-4 w-4" /> Descargar PDF</>}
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
