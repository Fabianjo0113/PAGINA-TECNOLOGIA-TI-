
"use client";

import { Button } from "@/components/ui/button";
import { Download, Loader2, Mail, Copy, Check } from 'lucide-react';
import { useState, useCallback } from 'react';
import { useToast } from "@/hooks/use-toast";
import type { EntregaRetiroActaData } from '@/lib/schema';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { uploadPdfAndGetUrl } from '@/lib/actions';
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

  const handleDownloadPdf = async () => {
    setIsDownloading(true);
    toast({ title: "Generando PDF...", description: "Por favor, espera." });

    const { default: html2pdf } = await import('html2pdf.js');

    const element = document.getElementById(`entrega-retiro-${acta.id}`);
    if (!element) {
        toast({ title: "Error", description: "No se encontró el contenido para generar el PDF.", variant: "destructive" });
        setIsDownloading(false);
        return;
    }
    
    // Create a clone to avoid modifying the original element
    const elementToPrint = element.cloneNode(true) as HTMLElement;
    
    const safeConsecutivo = acta.consecutivo ? acta.consecutivo.replace(/[^a-zA-Z0-9-_]/g, '_') : acta.id;
    const opt = {
      margin: 0.2,
      filename: `acta-entrega-retiro-${safeConsecutivo}.pdf`,
      image: { type: 'jpeg', quality: 0.98 },
      html2canvas: { scale: 2, useCORS: true, logging: false },
      jsPDF: { unit: 'in', format: 'letter', orientation: 'portrait' }
    };
    
    // Temporarily append to body to ensure it's rendered for html2pdf
    elementToPrint.style.position = 'absolute';
    elementToPrint.style.left = '-9999px';
    document.body.appendChild(elementToPrint);

    html2pdf().from(elementToPrint).set(opt).save().then(() => {
        setIsDownloading(false);
        document.body.removeChild(elementToPrint);
        toast({ title: 'PDF Generado', description: 'El acta se ha descargado correctamente.' });
    }).catch((err: any) => {
        setIsDownloading(false);
        document.body.removeChild(elementToPrint);
        toast({ title: 'Error', description: 'No se pudo generar el PDF.', variant: 'destructive' });
        console.error(err);
    });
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
  );
}
