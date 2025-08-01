
"use client";

import type { EntregaRetiroActaData } from '@/lib/schema';
import { EntregaRetiroForm } from '@/components/entrega-retiro-form';
import { Button } from "@/components/ui/button";
import { ArrowLeft, Download, Loader2, Mail, Copy, Check } from 'lucide-react';
import Link from 'next/link';
import { useState, useCallback } from 'react';
import { useToast } from "@/hooks/use-toast";
import { Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, WidthType, BorderStyle, AlignmentType, ImageRun, Header, Footer } from 'docx';
import { saveAs } from 'file-saver';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { uploadPdfAndGetUrl } from '@/app/actions';

interface EntregaRetiroActaPreviewClientProps {
  acta: EntregaRetiroActaData & { id: string };
}

async function fetchImageAsBuffer(url: string): Promise<Buffer | null> {
    if (!url) return null;
    try {
        const response = await fetch(url);
        if (!response.ok) {
            console.error(`Failed to fetch image: ${response.status} ${response.statusText}`);
            return null;
        }
        const arrayBuffer = await response.arrayBuffer();
        return Buffer.from(arrayBuffer);
    } catch (error) {
        // This handles cases where the URL is a base64 string
        if (url.startsWith('data:')) {
            try {
                const base64 = url.split(',')[1];
                if (!base64) return null;
                const binaryStr = atob(base64);
                const len = binaryStr.length;
                const bytes = new Uint8Array(len);
                for (let i = 0; i < len; i++) {
                    bytes[i] = binaryStr.charCodeAt(i);
                }
                return Buffer.from(bytes);
            } catch (e) {
                console.error("Failed to decode base64 string:", e);
                return null;
            }
        }
        console.error("Error fetching image:", error);
        return null;
    }
}


export default function EntregaRetiroActaPreviewClient({ acta }: EntregaRetiroActaPreviewClientProps) {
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
          fetchImageAsBuffer("https://i.ibb.co/DZ4D1TL/ECABEZADO.png"),
          fetchImageAsBuffer(actaData.entregadoPorFirma || ''),
          fetchImageAsBuffer(actaData.recibidoPorFirma || ''),
          fetchImageAsBuffer("https://i.ibb.co/4w1zvJKL/pie-de-pagina.png")
        ]);
        
        if (!headerImageBuffer) {
          throw new Error("Could not load header image.");
        }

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
                    // ... add more fields and tables for all the acta data
                    new Paragraph({ text: `Observaciones: ${actaData.observacionesActa || 'N/A'}` }),
                     new Table({
                        width: { size: 100, type: WidthType.PERCENTAGE },
                        rows: [
                            new TableRow({
                                children: [
                                    new TableCell({ children: [new Paragraph({ text: "Entregado por:" }), new Paragraph({ text: actaData.entregadoPorNombre || '' })] }),
                                    new TableCell({ children: [new Paragraph({ text: "Recibido por:" }), new Paragraph({ text: actaData.recibidoPorNombre || '' })] }),
                                ]
                            }),
                             new TableRow({
                                children: [
                                    new TableCell({
                                        children: entregadoPorFirmaBuffer ? [new Paragraph({ children: [new ImageRun({ data: entregadoPorFirmaBuffer, transformation: { width: 150, height: 75 } })] })] : [new Paragraph({ text: "" })]
                                    }),
                                    new TableCell({
                                        children: recibidoPorFirmaBuffer ? [new Paragraph({ children: [new ImageRun({ data: recibidoPorFirmaBuffer, transformation: { width: 150, height: 75 } })] })] : [new Paragraph({ text: "" })]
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

  const subject = `Acta de Entrega/Retiro: ${acta.consecutivo || acta.id}`;
  const body = `Hola,\n\nPuedes ver el acta de Entrega/Retiro en el siguiente enlace:\n\n${generatedLink || ''}\n\nSaludos.`;
  const mailtoLink = `mailto:${encodeURIComponent(recipientEmail)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

  return (
    <div className="entrega-retiro-acta-preview-container">
      <div className="container mx-auto py-6 px-4 print-hide">
        <div className="flex flex-col sm:flex-row gap-4 justify-between items-center mb-6">
          <Button variant="outline" asChild>
            <Link href="/actas-entrega-retiro">
              <ArrowLeft className="mr-2 h-4 w-4" /> Volver al Listado
            </Link>
          </Button>
          <div className="flex gap-2">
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
      </div>
      <EntregaRetiroForm initialData={acta} readOnly={true} />
    </div>
  );
}
