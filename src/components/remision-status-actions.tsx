

"use client";

import { useState, useRef } from 'react';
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
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import SignatureCanvas, { type SignatureCanvasRef } from '@/components/signature-canvas';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./ui/tabs";
import Image from 'next/image';

interface RemisionStatusActionsProps {
  remisionId: string;
  currentStatus: NonNullable<RemisionData['estado']>;
  onActionSuccess?: () => void;
}

const allStatuses: NonNullable<RemisionData['estado']>[] = ['Pendiente', 'Recibido'];

export function RemisionStatusActions({ remisionId, currentStatus, onActionSuccess }: RemisionStatusActionsProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [isConfirmDialogOpen, setIsConfirmDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  
  const [recibeNombre, setRecibeNombre] = useState('');
  const [recibeCC, setRecibeCC] = useState('');
  const signatureCanvasRef = useRef<SignatureCanvasRef>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [signatureMethod, setSignatureMethod] = useState<'draw' | 'upload'>('draw');
  const [uploadedSignature, setUploadedSignature] = useState<string | null>(null);

  
  const { toast } = useToast();
  
  if (currentStatus === 'Recibido') {
    return null; // Don't show actions if already received
  }

  const handleOpenConfirmDialog = () => {
    // Reset state when opening
    setRecibeNombre('');
    setRecibeCC('');
    setUploadedSignature(null);
    signatureCanvasRef.current?.clear();
    setIsConfirmDialogOpen(true);
  };
  
  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setUploadedSignature(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };


  const handleConfirmReception = async () => {
    let firmaRecibe = '';
    if (signatureMethod === 'draw') {
        firmaRecibe = signatureCanvasRef.current?.toDataURL() || '';
    } else {
        firmaRecibe = uploadedSignature || '';
    }


    if (!recibeNombre.trim() || !recibeCC.trim() || !firmaRecibe) {
        toast({ title: "Datos incompletos", description: "El nombre, la cédula y la firma son requeridos.", variant: "destructive" });
        return;
    }

    setIsLoading(true);
    const result = await updateRemision(remisionId, { 
      estado: 'Recibido',
      recibeNombre,
      recibeCC,
      recibeFirma: firmaRecibe,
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
        <Card className="mb-6">
            <CardHeader>
                <CardTitle>Gestión de Remisión</CardTitle>
                <CardDescription>Actualiza el estado de la remisión una vez que los elementos hayan sido recibidos por el destinatario.</CardDescription>
            </CardHeader>
            <CardContent className="flex gap-2">
                 <Button onClick={handleOpenConfirmDialog} disabled={isLoading}>
                    <Check className="mr-2 h-4 w-4" />
                    Marcar como Recibido y Firmar
                </Button>
                <Button variant="destructive" onClick={() => setIsDeleteDialogOpen(true)} disabled={isLoading}>
                  <Trash2 className="mr-2 h-4 w-4" />
                  Eliminar Remisión
                </Button>
            </CardContent>
        </Card>

        <AlertDialog open={isConfirmDialogOpen} onOpenChange={setIsConfirmDialogOpen}>
            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle>Confirmar Recepción</AlertDialogTitle>
                    <AlertDialogDescription>
                        Por favor, complete los datos de la persona que recibe para confirmar la entrega.
                    </AlertDialogDescription>
                </AlertDialogHeader>
                <div className="py-4 space-y-4">
                    <div className="space-y-2">
                        <Label htmlFor="recibeNombre">Nombre de quien recibe</Label>
                        <Input id="recibeNombre" value={recibeNombre} onChange={(e) => setRecibeNombre(e.target.value)} />
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="recibeCC">Cédula de quien recibe</Label>
                        <Input id="recibeCC" value={recibeCC} onChange={(e) => setRecibeCC(e.target.value)} />
                    </div>
                     <div className="space-y-2">
                        <Label>Firma</Label>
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
                                     <Button variant="destructive" size="icon" className="absolute -top-2 -right-2 h-6 w-6 rounded-full" onClick={() => setUploadedSignature(null)}><Trash2 className="h-3 w-3"/></Button>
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
                    </div>
                </div>
                <AlertDialogFooter>
                    <AlertDialogCancel>Cancelar</AlertDialogCancel>
                    <AlertDialogAction onClick={handleConfirmReception} disabled={isLoading}>
                        {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                        Confirmar Recepción
                    </AlertDialogAction>
                </AlertDialogFooter>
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
