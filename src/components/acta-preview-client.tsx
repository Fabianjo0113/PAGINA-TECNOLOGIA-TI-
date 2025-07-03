
"use client";

import type { ActaData } from '@/lib/schema';
import { ActaForm } from '@/components/acta-form';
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

interface ActaPreviewClientProps {
  acta: ActaData & { id: string };
}

export default function ActaPreviewClient({ acta }: ActaPreviewClientProps) {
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
    const formCardElement = document.getElementById('acta-form-card');
    if (!formCardElement) {
      toast({ title: "Error", description: "No se encontró el elemento del formulario para generar el PDF.", variant: "destructive" });
      return null;
    }

    // Save original background and temporarily remove it for canvas capture
    const originalBackground = formCardElement.style.backgroundImage;
    formCardElement.style.backgroundImage = 'none';

    formCardElement.classList.add('pdf-render-mode');
    await new Promise(resolve => setTimeout(resolve, 200));

    try {
      await document.fonts.ready;
      await waitForImagesToLoad(formCardElement);

      const canvas = await html2canvas(formCardElement, {
        scale: 2,
        useCORS: true,
        backgroundColor: null, // Capture with a transparent background
        logging: false,
        scrollX: 0,
        scrollY: 0,
        windowWidth: formCardElement.scrollWidth,
        windowHeight: formCardElement.scrollHeight,
      });

      if (canvas.width === 0 || canvas.height === 0) {
        throw new Error("No se pudo capturar el contenido del formulario.");
      }
      
      const pdf = new jsPDF({ orientation: 'p', unit: 'mm', format: 'letter' });
      const bgImageUrl = 'https://i.ibb.co/hRmNq6qD/Imagen4.png';
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = pdf.internal.pageSize.getHeight();
      
      const margin = 0;
      const topMargin = 10;
      const contentWidth = pdfWidth - (margin * 2);
      
      const canvasProps = {
        width: canvas.width,
        height: canvas.height,
        ratio: canvas.height / canvas.width,
      };

      const addFooterToPage = (pdfInstance: jsPDF, pageNum: number) => {
          pdfInstance.setPage(pageNum);
          const footerTextLeft = "FOR-TIC-02 Versión 02(03) Aprobado 2019-09-27";
          const footerTextRight = "Aprueba: Junta Directiva";
          pdfInstance.setFontSize(8);
          pdfInstance.setTextColor('#0000FF');

          const footerLineY = pdfHeight - topMargin;
          const footerTextY = footerLineY + 4;
          pdfInstance.text(footerTextLeft, margin + 1, footerTextY);
          
          const rightTextWidth = pdfInstance.getStringUnitWidth(footerTextRight) * pdfInstance.getFontSize() / pdfInstance.internal.scaleFactor;
          pdfInstance.text(footerTextRight, pdfWidth - (margin + 1) - rightTextWidth, footerTextY);
      };

      const breakElement = formCardElement.querySelector('.print-break-before') as HTMLElement;
      
      if (!breakElement) {
        // Fallback to old slicing logic if no break element is found
        const totalPdfHeight = contentWidth * canvasProps.ratio;
        pdf.addImage(bgImageUrl, 'PNG', 0, 0, pdfWidth, pdfHeight);
        pdf.addImage(canvas.toDataURL('image/png', 1.0), 'PNG', margin, topMargin, contentWidth, totalPdfHeight);
        addFooterToPage(pdf, 1);
        return pdf;
      }

      // Calculate the split point
      const splitPointPx = breakElement.offsetTop * 2; // scale is 2

      // --- Page 1 ---
      const page1Canvas = document.createElement('canvas');
      page1Canvas.width = canvasProps.width;
      page1Canvas.height = splitPointPx;
      const ctx1 = page1Canvas.getContext('2d');
      if (ctx1) {
        ctx1.drawImage(canvas, 0, 0, canvasProps.width, splitPointPx, 0, 0, canvasProps.width, splitPointPx);
        const page1ImgData = page1Canvas.toDataURL('image/png', 1.0);
        const page1PdfHeight = contentWidth * (page1Canvas.height / page1Canvas.width);
        
        pdf.addImage(bgImageUrl, 'PNG', 0, 0, pdfWidth, pdfHeight);
        pdf.addImage(page1ImgData, 'PNG', margin, topMargin, contentWidth, page1PdfHeight);
        addFooterToPage(pdf, 1);
      }
      
      
      // --- Page 2 ---
      pdf.addPage();
      const page2Canvas = document.createElement('canvas');
      page2Canvas.width = canvasProps.width;
      page2Canvas.height = canvasProps.height - splitPointPx;
      const ctx2 = page2Canvas.getContext('2d');
      if (ctx2) {
        ctx2.drawImage(canvas, 0, splitPointPx, canvasProps.width, page2Canvas.height, 0, 0, canvasProps.width, page2Canvas.height);
        const page2ImgData = page2Canvas.toDataURL('image/png', 1.0);
        const page2PdfHeight = contentWidth * (page2Canvas.height / page2Canvas.width);
        
        pdf.addImage(bgImageUrl, 'PNG', 0, 0, pdfWidth, pdfHeight);
        pdf.addImage(page2ImgData, 'PNG', margin, topMargin, contentWidth, page2PdfHeight);
        addFooterToPage(pdf, 2);
      }
      
      return pdf;

    } catch (error) {
      console.error('Error al generar PDF:', error);
      toast({
        title: "Error de Generación de PDF",
        description: error instanceof Error ? error.message : "No se pudo generar el PDF. Revise la consola.",
        variant: "destructive",
      });
      return null;
    } finally {
      // Restore background
      formCardElement.style.backgroundImage = originalBackground;
      formCardElement.classList.remove('pdf-render-mode');
    }
  }, [waitForImagesToLoad, toast]);

  const handleDownloadPdf = async () => {
    setIsDownloading(true);
    toast({ title: "Generando PDF...", description: "Por favor, espera mientras se crea el documento." });

    const pdf = await generatePdf();

    if (pdf) {
      const safeConsecutivo = acta.consecutivo ? acta.consecutivo.replace(/[^a-zA-Z0-9-_]/g, '_') : acta.id;
      pdf.save(`acta-${safeConsecutivo}.pdf`);
      toast({ title: "PDF Generado", description: `El PDF para el acta ${acta.consecutivo || acta.id} se ha descargado.` });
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
        const safeConsecutivo = acta.consecutivo ? acta.consecutivo.replace(/[^a-zA-Z0-9-_]/g, '_') : acta.id;
        const fileName = `acta-${safeConsecutivo}-${Date.now()}.pdf`;
        const result = await uploadPdfAndGetUrl(pdfDataUri, fileName);
    
        if (result.error || !result.url) throw new Error(result.error || "No se pudo obtener el enlace del archivo.");
    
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

  const subject = `Acta de Mantenimiento: ${acta.consecutivo || acta.id}`;
  const body = `Hola,\n\nPuedes ver el acta de mantenimiento en el siguiente enlace:\n\n${generatedLink || ''}\n\nSaludos.`;
  const mailtoLink = `mailto:${encodeURIComponent(recipientEmail)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

  return (
    <div className="acta-preview-container">
      <div className="container mx-auto py-6 px-4 print-hide">
        <div className="flex flex-col sm:flex-row gap-4 justify-between items-center mb-6">
          <Button variant="outline" asChild>
            <Link href="/actas">
              <ArrowLeft className="mr-2 h-4 w-4" /> Volver al Listado
            </Link>
          </Button>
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
      <ActaForm initialData={acta} readOnly={true} />
    </div>
  );
}
