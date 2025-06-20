
"use client";

import type { ActaData } from '@/lib/schema';
import { ActaForm } from '@/components/acta-form';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Download, Loader2, Mail } from 'lucide-react';
import Link from 'next/link';
import { useState, useRef } from 'react';
import { useToast } from "@/hooks/use-toast";
import { useSearchParams } from 'next/navigation';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogClose,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { sendActaByEmail } from '@/app/actions';
import { z } from 'zod';

interface ActaPreviewClientProps {
  acta: ActaData & { id: string };
}

const emailSchema = z.string().email({ message: "Por favor ingrese un correo válido." });

export default function ActaPreviewClient({ acta }: ActaPreviewClientProps) {
  const { toast } = useToast();
  const searchParams = useSearchParams();
  const isPrintMode = searchParams.get('printMode') === 'true';

  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);
  const [isSendingEmail, setIsSendingEmail] = useState(false);
  const [recipientEmail, setRecipientEmail] = useState('');
  const [emailError, setEmailError] = useState<string | null>(null);
  const [isEmailDialogOpen, setIsEmailDialogOpen] = useState(false);
  
  const emailInputRef = useRef<HTMLInputElement>(null);


  const handleDownloadPdf = async () => {
    setIsDownloadingPdf(true);
    try {
      // The actual download is now handled by navigating to the API route
      // which will trigger the browser's download dialog.
      window.location.href = `/api/pdf/${acta.id}`;
      // We don't have direct feedback if the download starts successfully from server,
      // so we'll assume it does and reset the button.
      // A more sophisticated approach might involve polling or websockets if exact status is needed.
      toast({
        title: "Preparando PDF",
        description: `El PDF para el acta ${acta.consecutivo || acta.id} debería empezar a descargarse en breve.`,
      });
    } catch (error) {
      console.error('Error al iniciar descarga de PDF:', error);
      toast({
        title: "Error de Descarga",
        description: error instanceof Error ? error.message : "No se pudo iniciar la descarga del PDF.",
        variant: "destructive",
      });
    } finally {
      // Reset after a short delay to allow navigation to occur
      setTimeout(() => setIsDownloadingPdf(false), 2000);
    }
  };
  
  const handleOpenEmailDialog = () => {
    setRecipientEmail('');
    setEmailError(null);
    setIsEmailDialogOpen(true);
  };

  const handleSendEmail = async () => {
    const validation = emailSchema.safeParse(recipientEmail);
    if (!validation.success) {
      setEmailError(validation.error.errors[0].message);
      emailInputRef.current?.focus();
      return;
    }
    setEmailError(null);
    setIsSendingEmail(true);

    try {
        const appUrl = window.location.origin; // Get base URL from client
        const result = await sendActaByEmail(acta.id, recipientEmail, appUrl);
      if (result.success) {
        toast({
          title: "Correo Enviado",
          description: result.message,
        });
        setIsEmailDialogOpen(false); 
      } else {
        toast({
          title: "Error al Enviar Correo",
          description: result.message,
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error('Error al enviar correo:', error);
      toast({
        title: "Error Inesperado",
        description: "Ocurrió un error al intentar enviar el correo.",
        variant: "destructive",
      });
    } finally {
      setIsSendingEmail(false);
    }
  };


  const initialDataWithDateConversion = {
    ...acta,
  };

  if (isPrintMode) {
    // In print mode, only render the form for Puppeteer
    return <ActaForm initialData={initialDataWithDateConversion} readOnly={true} />;
  }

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
            <Button onClick={handleDownloadPdf} disabled={isDownloadingPdf}>
              {isDownloadingPdf ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Descargando...
                </>
              ) : (
                <>
                  <Download className="mr-2 h-4 w-4" /> Descargar PDF
                </>
              )}
            </Button>
            <Dialog open={isEmailDialogOpen} onOpenChange={setIsEmailDialogOpen}>
              <DialogTrigger asChild>
                <Button variant="outline" onClick={handleOpenEmailDialog}>
                  <Mail className="mr-2 h-4 w-4" /> Enviar por Correo
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-md">
                <DialogHeader>
                  <DialogTitle>Enviar Acta por Correo</DialogTitle>
                  <DialogDescription>
                    Ingrese la dirección de correo electrónico del destinatario.
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-2">
                  <div className="space-y-1">
                    <Label htmlFor="recipientEmail">Correo Electrónico</Label>
                    <Input
                      id="recipientEmail"
                      ref={emailInputRef}
                      type="email"
                      placeholder="destinatario@ejemplo.com"
                      value={recipientEmail}
                      onChange={(e) => {
                        setRecipientEmail(e.target.value);
                        if (emailError) setEmailError(null);
                      }}
                      className={emailError ? "border-destructive" : ""}
                    />
                    {emailError && <p className="text-sm text-destructive">{emailError}</p>}
                  </div>
                </div>
                <DialogFooter>
                  <DialogClose asChild>
                    <Button type="button" variant="outline">
                      Cancelar
                    </Button>
                  </DialogClose>
                  <Button type="button" onClick={handleSendEmail} disabled={isSendingEmail}>
                    {isSendingEmail ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Enviando...
                      </>
                    ) : (
                      "Enviar"
                    )}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
        </div>
      </div>
      <ActaForm initialData={initialDataWithDateConversion} readOnly={true} />
    </div>
  );
}
