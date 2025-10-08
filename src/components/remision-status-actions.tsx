
"use client";

import { useState, useRef, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { updateRemision, deleteRemision } from '@/lib/actions';
import type { RemisionData } from '@/lib/schema';
import { Button } from '@/components/ui/button';
import { useToast } from "@/hooks/use-toast";
import { Loader2, Check, Trash2, Upload } from 'lucide-react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import SignatureCanvas, { type SignatureCanvasRef } from '@/components/signature-canvas';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./ui/tabs";
import Image from 'next/image';

interface RemisionStatusActionsProps {
  remisionId: string;
  currentStatus: NonNullable<RemisionData['estado']>;
  onActionSuccess?: () => void;
}

const receptionSchema = z.object({
  recibeNombre: z.string().min(1, "El nombre es requerido."),
  recibeCC: z.string().min(1, "La cédula es requerida."),
  recibeFirma: z.string().min(1, "La firma es requerida."),
  observaciones: z.string().optional(),
});

type ReceptionFormData = z.infer<typeof receptionSchema>;

export function RemisionStatusActions({ remisionId, currentStatus, onActionSuccess }: RemisionStatusActionsProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [isConfirmDialogOpen, setIsConfirmDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  
  const signatureCanvasRef = useRef<SignatureCanvasRef>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [signatureMethod, setSignatureMethod] = useState<'draw' | 'upload'>('draw');
  const [uploadedSignature, setUploadedSignature] = useState<string | null>(null);

  const { toast } = useToast();
  
  const form = useForm<ReceptionFormData>({
    resolver: zodResolver(receptionSchema),
    defaultValues: {
      recibeNombre: '',
      recibeCC: '',
      recibeFirma: '',
      observaciones: '',
    }
  });

  const handleOpenConfirmDialog = () => {
    form.reset();
    setUploadedSignature(null);
    signatureCanvasRef.current?.clear();
    setIsConfirmDialogOpen(true);
  };
  
  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const result = reader.result as string;
        setUploadedSignature(result);
        form.setValue('recibeFirma', result, { shouldValidate: true });
      };
      reader.readAsDataURL(file);
    }
  };


  const handleConfirmReception = async (data: ReceptionFormData) => {
    let firmaFinal = '';
    if (signatureMethod === 'draw') {
        firmaFinal = signatureCanvasRef.current?.toDataURL() || '';
    } else {
        firmaFinal = uploadedSignature || '';
    }

    if (!firmaFinal) {
        form.setError('recibeFirma', { type: 'manual', message: 'La firma es requerida.' });
        return;
    }
    form.setValue('recibeFirma', firmaFinal, { shouldValidate: true });
    
    // Re-validate before submitting
    const isValid = await form.trigger();
    if (!isValid) {
      return;
    }

    setIsLoading(true);
    const result = await updateRemision(remisionId, { 
      estado: 'Recibido',
      recibeNombre: data.recibeNombre,
      recibeCC: data.recibeCC,
      recibeFirma: firmaFinal,
      observaciones: data.observaciones, // You can add this field if needed.
    });
    setIsLoading(false);

    if (result.success) {
      toast({
        title: "Recepción Confirmada",
        description: `La remisión ha sido marcada como 'Recibido'.`,
      });
      setIsConfirmDialogOpen(false);
      onActionSuccess?.();
    } else {
      toast({
        title: "Error al Actualizar",
        description: result.error || "No se pudo actualizar el estado de la remisión.",
        variant: "destructive",
      });
    }
  };

  const handleDelete = async () => {
    setIsLoading(true);
    const result = await deleteRemision(remisionId);
    setIsLoading(false);
    setIsDeleteDialogOpen(false);

    if (result.success) {
      toast({ title: "Remisión Eliminada", description: "La remisión ha sido eliminada permanentemente." });
      onActionSuccess?.();
    } else {
      toast({ title: "Error al Eliminar", description: result.error || "No se pudo eliminar la remisión.", variant: "destructive" });
    }
  };

  return (
    <>
      <div className="flex gap-2">
        {currentStatus === 'Pendiente' && (
           <Button onClick={handleOpenConfirmDialog} disabled={isLoading}>
              <Check className="mr-2 h-4 w-4" />
              Marcar como Recibido y Firmar
          </Button>
        )}
        <Button variant="destructive" onClick={() => setIsDeleteDialogOpen(true)} disabled={isLoading}>
          <Trash2 className="mr-2 h-4 w-4" />
          Eliminar Remisión
        </Button>
      </div>

      <AlertDialog open={isConfirmDialogOpen} onOpenChange={setIsConfirmDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirmar Recepción</AlertDialogTitle>
            <AlertDialogDescription>
              Por favor, complete los datos de la persona que recibe para confirmar la entrega.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(handleConfirmReception)} className="space-y-4">
               <FormField
                  control={form.control}
                  name="recibeNombre"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Nombre de quien recibe</FormLabel>
                      <FormControl><Input {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="recibeCC"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Cédula de quien recibe</FormLabel>
                      <FormControl><Input {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="recibeFirma"
                  render={() => (
                     <FormItem>
                        <FormLabel>Firma</FormLabel>
                          <Tabs defaultValue="draw" onValueChange={(v) => setSignatureMethod(v as any)} className="w-full">
                           <TabsList className="grid w-full grid-cols-2 h-9">
                             <TabsTrigger value="draw" className="text-xs px-2">Dibujar Firma</TabsTrigger>
                             <TabsTrigger value="upload" className="text-xs px-2">Subir Firma</TabsTrigger>
                           </TabsList>
                           <TabsContent value="draw">
                              <div className="bg-muted border rounded-md p-1 mt-1">
                                 <SignatureCanvas ref={signatureCanvasRef} className="w-full h-[150px] bg-white rounded-md" />
                              </div>
                              <Button type="button" variant="ghost" size="sm" onClick={() => signatureCanvasRef.current?.clear()} className="mt-1">Limpiar</Button>
                           </TabsContent>
                            <TabsContent value="upload">
                               <div className="bg-muted border rounded-md p-1 mt-1 flex items-center justify-center h-[158px]">
                                 {uploadedSignature ? (
                                   <div className="relative">
                                     <Image src={uploadedSignature} alt="Firma cargada" width={200} height={100} className="object-contain" />
                                     <Button variant="destructive" size="icon" className="absolute -top-2 -right-2 h-6 w-6 rounded-full" onClick={() => {setUploadedSignature(null); form.setValue('recibeFirma', '');}}><Trash2 className="h-3 w-3"/></Button>
                                   </div>
                                 ) : (
                                   <Button type="button" variant="outline" onClick={() => fileInputRef.current?.click()} className="h-full">
                                     <Upload className="mr-2 h-4 w-4" />Subir imagen
                                   </Button>
                                 )}
                                 <input type="file" ref={fileInputRef} onChange={handleFileChange} accept="image/png, image/jpeg" className="hidden"/>
                               </div>
                             </TabsContent>
                        </Tabs>
                        <FormMessage />
                     </FormItem>
                  )}
                />
              <AlertDialogFooter>
                <AlertDialogCancel type="button">Cancelar</AlertDialogCancel>
                <Button type="submit" disabled={isLoading}>
                  {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                  Confirmar Recepción
                </Button>
              </AlertDialogFooter>
            </form>
          </Form>
        </AlertDialogContent>
      </AlertDialog>

       <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
          <AlertDialogContent>
              <AlertDialogHeader>
                  <AlertDialogTitle>¿Estás seguro de eliminar esta remisión?</AlertDialogTitle>
                  <AlertDialogDescription>
                      Esta acción no se puede deshacer. Se eliminará permanentemente la remisión.
                  </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                  <AlertDialogCancel>Cancelar</AlertDialogCancel>
                  <AlertDialogAction onClick={handleDelete} disabled={isLoading} className="bg-destructive hover:bg-destructive/90">
                      {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                      Eliminar
                  </AlertDialogAction>
              </AlertDialogFooter>
          </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
