
"use client";

import { Button } from "@/components/ui/button";
import { Download, Loader2, Mail, Copy, Check } from 'lucide-react';
import { useState, useCallback } from 'react';
import { useToast } from "@/hooks/use-toast";
import type { EntregaRetiroActaData } from '@/lib/schema';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { uploadPdfAndGetUrl } from '@/lib/actions/common';
import { generatePdfFromHtml } from '@/lib/actions/downloads';
import { renderToStaticMarkup } from 'react-dom/server';
import { EntregaRetiroPreview } from './entrega-retiro-preview';
import { saveAs } from 'file-saver';

interface DynamicEntregaRetiroPreviewLoaderProps {
  acta: EntregaRetiroActaData & { id: string };
}


export default function DynamicEntregaRetiroPreviewLoader({ acta }: DynamicEntregaRetiroPreviewLoaderProps) {
  const { toast } = useToast();
  const [isDownloading, setIsDownloading] = useState(false);
  const [isGeneratingLink, setIsGeneratingLink] = useState(false);
  const [isEmailDialogOpen, setIsEmailDialogOpen] = useState(false);
  const [recipientEmail, setRecipientEmail] = useState('');
  const [generatedLink, setGeneratedLink] = useState<string | null>(null);
  const [hasCopied, setHasCopied] = useState(false);

  const handleDownloadDocx = async () => {
    setIsDownloading(true);
    toast({ title: "Generando Documento...", description: "Esta función está en desarrollo." });
    // Placeholder for actual DOCX generation logic
    setTimeout(() => {
        setIsDownloading(false);
        toast({ title: "Función no disponible", description: "La descarga en formato DOCX se implementará próximamente.", variant: "default" });
    }, 1500);
  };
  
  const handleEmailFlow = async () => {
      if (isGeneratingLink) return;
      setIsGeneratingLink(true);
      toast({ title: 'Generando PDF y enlace...', description: 'Esto puede tardar un momento.' });

      try {
          const htmlContent = renderToStaticMarkup(<EntregaRetiroPreview data={acta} />);
          const fileName = `acta-entrega-retiro-${acta.consecutivo || acta.id}.pdf`;
          
          const result = await generatePdfFromHtml(htmlContent, fileName, 'portrait');

          if (result.success && result.pdfData) {
              const base64DataUri = `data:application/pdf;base64,${result.pdfData}`;
              const uploadResult = await uploadPdfAndGetUrl(base64DataUri, fileName);
              
              if (uploadResult.url) {
                  setGeneratedLink(uploadResult.url);
                  toast({ title: 'Enlace generado', description: 'Puedes copiar el enlace o enviarlo directamente.' });
              } else {
                  throw new Error(uploadResult.error || 'Fallo en la subida del PDF.');
              }
          } else {
              throw new Error(result.error || 'La generación del PDF falló en el servidor.');
          }
      } catch (error: any) {
          toast({ title: "Error", description: error.message, variant: "destructive" });
          setGeneratedLink(null);
      } finally {
          setIsGeneratingLink(false);
      }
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
  );
}
