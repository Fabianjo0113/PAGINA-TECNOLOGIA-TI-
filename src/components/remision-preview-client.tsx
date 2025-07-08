
"use client";

import type { RemisionData } from '@/lib/schema';
import { RemisionForm } from '@/components/remision-form';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Download, Loader2, Mail, Copy, Check } from 'lucide-react';
import Link from 'next/link';
import { useState, useCallback } from 'react';
import { useToast } from "@/hooks/use-toast";
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { uploadPdfAndGetUrl } from '@/app/actions';

interface RemisionPreviewClientProps {
  remision: RemisionData & { id: string };
}

export default function RemisionPreviewClient({ remision }: RemisionPreviewClientProps) {
  const { toast } = useToast();
  const [isDownloading, setIsDownloading] = useState(false);
  const [isGeneratingLink, setIsGeneratingLink] = useState(false);
  const [isEmailDialogOpen, setIsEmailDialogOpen] = useState(false);
  const [recipientEmail, setRecipientEmail] = useState('');
  const [generatedLink, setGeneratedLink] = useState<string | null>(null);
  const [hasCopied, setHasCopied] = useState(false);
  
  const waitForImagesToLoad = useCallback(async (element: HTMLElement): Promise<void> => {
    const images = Array.from(element.getElementsByTagName('img'));
    const promises = images
      .filter(img => img.src && !img.complete)
      .map(img => new Promise<void>(resolve => {
          const timeout = setTimeout(() => {
              console.warn(`Image loading timed out: ${img.src}`);
              resolve();
          }, 5000);

          img.onload = () => { clearTimeout(timeout); resolve(); };
          img.onerror = () => { clearTimeout(timeout); console.error(`Could not load image: ${img.src}`); resolve(); };
      }));
    if (promises.length > 0) await Promise.all(promises);
  }, []);

  const generatePdf = useCallback(async (): Promise<jsPDF | null> => {
    const formElement = document.getElementById('remision-form');
    if (!formElement) {
      toast({ title: "Error", description: "No se encontró el elemento del formulario para generar el PDF (ID: remision-form).", variant: "destructive" });
      return null;
    }
    
    window.scrollTo(0, 0);
    await new Promise(resolve => setTimeout(resolve, 100));

    formElement.classList.add('pdf-render-mode');
    await new Promise(resolve => setTimeout(resolve, 200));

    const footerImageUrl = 'https://i.ibb.co/4w1zvJKL/pie-de-pagina.png';
    const footerImage = await new Promise<HTMLImageElement | null>((resolve) => {
        const img = new Image();
        img.crossOrigin = 'Anonymous';
        img.onload = () => resolve(img);
        img.onerror = () => {
            console.error("Could not load footer image.");
            toast({ title: "Error", description: "No se pudo cargar la imagen del pie de página.", variant: "destructive" });
            resolve(null);
        };
        img.src = footerImageUrl;
    });

    if (!footerImage) {
        formElement.classList.remove('pdf-render-mode');
        return null;
    }

    try {
      await document.fonts.ready;
      await waitForImagesToLoad(formElement);
      await new Promise(resolve => setTimeout(resolve, 100));

      const canvas = await html2canvas(formElement, {
        scale: 2,
        useCORS: true,
        backgroundColor: '#ffffff',
        logging: false,
        width: formElement.scrollWidth,
        height: formElement.scrollHeight,
        windowWidth: formElement.scrollWidth,
        windowHeight: formElement.scrollHeight,
      });

      if (canvas.width === 0 || canvas.height === 0) {
        throw new Error("No se pudo capturar el contenido del formulario.");
      }
      
      const imgData = canvas.toDataURL('image/png', 1.0);
      const pdf = new jsPDF({ orientation: 'p', unit: 'mm', format: 'letter' });
      
      const margin = 0;
      const topMargin = 10;
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = pdf.internal.pageSize.getHeight();
      const pageContentHeight = pdfHeight - (topMargin * 2);
      const contentWidth = pdfWidth - (margin * 2);

      const imgProps = pdf.getImageProperties(imgData);
      const imgRatio = imgProps.height / imgProps.width;
      const totalImgHeight = contentWidth * imgRatio;

      let yPosition = 0;
      let pages = 0;

      const addFooterToPage = (pdfInstance: jsPDF) => {
        const pageCount = pdfInstance.getNumberOfPages();
        for (let i = 1; i <= pageCount; i++) {
            pdfInstance.setPage(i);
            const footerHeight = 10;
            const footerY = pdfHeight - footerHeight - 2;
            pdfInstance.addImage(footerImage, 'PNG', margin, footerY, contentWidth, footerHeight);
        }
      };

      while (yPosition > -totalImgHeight) {
          pages++;
          if (pages > 1) {
              pdf.addPage();
          }
          pdf.addImage(imgData, 'PNG', margin, yPosition + topMargin, contentWidth, totalImgHeight);
          
          yPosition -= pageContentHeight;

          if (pages > 20) {
              console.error("PDF generation stopped: Exceeded 20 pages.");
              break;
          }
      }

      addFooterToPage(pdf);
      
      return pdf;

    } catch (error) {
      console.error('Error al generar PDF para Remisión:', error);
      toast({ title: "Error de Generación de PDF", description: "No se pudo generar el PDF.", variant: "destructive" });
      return null;
    } finally {
      formElement.classList.remove('pdf-render-mode');
    }
  }, [waitForImagesToLoad, toast]);


  const handleDownloadPdf = async () => {
    setIsDownloading(true);
    toast({ title: "Generando PDF...", description: "Por favor, espera." });
    
    const pdf = await generatePdf();

    if (pdf) {
      const safeConsecutivo = remision.consecutivo ? remision.consecutivo.replace(/[^a-zA-Z0-9-_]/g, '_') : remision.id;
      pdf.save(`remision-${safeConsecutivo}.pdf`);
      toast({ title: "PDF Generado", description: `La remisión ${safeConsecutivo} se ha descargado.` });
    }
    
    setIsDownloading(false);
  };

  const handleEmailFlow = async () => {
    if (!recipientEmail || !recipientEmail.includes('@')) {
      toast({ title: "Correo no válido", description: "Por favor, ingrese una dirección de correo válida.", variant: "destructive" });
      return;
    }

    setIsGeneratingLink(true);
    const pdf = await generatePdf();
    
    if (pdf) {
      try {
        const pdfDataUri = pdf.output('datauristring');
        const safeConsecutivo = remision.consecutivo ? remision.consecutivo.replace(/[^a-zA-Z0-9-_]/g, '_') : remision.id;
        const fileName = `remision-${safeConsecutivo}-${Date.now()}.pdf`;
        const result = await uploadPdfAndGetUrl(pdfDataUri, fileName);

        if (result.error || !result.url) {
            throw new Error(result.error || "No se pudo obtener el enlace del archivo.");
        }

        setGeneratedLink(result.url);
        toast({ title: "Enlace generado", description: "El enlace está listo para ser compartido." });
      } catch (error) {
        console.error('Error en el flujo de correo:', error);
        toast({ title: "Error", description: error instanceof Error ? error.message : "Ocurrió un error inesperado.", variant: "destructive" });
      }
    }
    
    setIsGeneratingLink(false);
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
                    <Button onClick={handleDownloadPdf} disabled={isDownloading}>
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
      <RemisionForm initialData={remision} readOnly={true} />
    </div>
  );
}
