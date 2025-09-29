
"use client";

import { useState, useRef, useEffect } from 'react';
import { updateRemision } from '@/lib/actions';
import type { RemisionData } from '@/lib/schema';
import { Button } from '@/components/ui/button';
import { useToast } from "@/hooks/use-toast";
import { Loader2, Check, Upload, Pencil, Trash2 } from 'lucide-react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import SignatureCanvas, { type SignatureCanvasRef } from '@/components/signature-canvas';
import Image from 'next/image';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./ui/tabs";


interface RemisionStatusActionsProps {
  remisionId: string;
  currentStatus: NonNullable<RemisionData['estado']>;
}

const allStatuses: NonNullable<RemisionData['estado']>[] = ['Pendiente', 'Recibido'];

export function RemisionStatusActions({ remisionId, currentStatus }: RemisionStatusActionsProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [isConfirmDialogOpen, setIsConfirmDialogOpen] = useState(false);
  
  const [recibeNombre, setRecibeNombre] = useState('');
  const [recibeCC, setRecibeCC] = useState('');
  const [recibeFirma, setRecibeFirma] = useState('');

  const signatureCanvasRef = useRef<SignatureCanvasRef>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [signatureMethod, setSignatureMethod] = useState<'draw' | 'upload'>('draw');
  
  const { toast } = useToast();
  
  if (currentStatus === 'Recibido') {
    return null; // Don't show actions if already received
  }

  const handleOpenConfirmDialog = () => {
    // Reset state when opening
    setRecibeNombre('');
    setRecibeCC('');
    setRecibeFirma('');
    setIsConfirmDialogOpen(true);
  };
  
  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setRecibeFirma(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };


  const handleConfirmReception = async () => {
    let firmaFinal = '';
    if (signatureMethod === 'draw') {
        firmaFinal = signatureCanvasRef.current?.toDataURL() || '';
    } else {
        firmaFinal = recibeFirma;
    }

    if (!recibeNombre.trim() || !recibeCC.trim() || !firmaFinal) {
        toast({ title: "Datos incompletos", description: "El nombre, la cédula y la firma son requeridos.", variant: "destructive" });
        return;
    }

    setIsLoading(true);
    const result = await updateRemision(remisionId, { 
      estado: 'Recibido',
      recibeNombre,
      recibeCC,
      recibeFirma: firmaFinal,
    });
    setIsLoading(false);

    if (result.success) {
      toast({
        title: "Recepción Confirmada",
        description: `La remisión ha sido marcada como 'Recibido'.`,
      });
      setIsConfirmDialogOpen(false);
    } else {
      toast({
        title: "Error al Actualizar",
        description: result.error || "No se pudo actualizar el estado de la remisión.",
        variant: "destructive",
      });
    }
  };

  return (
    <>
        <Card className="mb-6">
            <CardHeader>
                <CardTitle>Gestión de Remisión</CardTitle>
                <CardDescription>Actualiza el estado de la remisión una vez que los elementos hayan sido recibidos por el destinatario.</CardDescription>
            </CardHeader>
            <CardContent>
                 <Button onClick={handleOpenConfirmDialog} disabled={isLoading}>
                    <Check className="mr-2 h-4 w-4" />
                    Marcar como Recibido y Firmar
                </Button>
            </CardContent>
        </Card>

        <AlertDialog open={isConfirmDialogOpen} onOpenChange={setIsConfirmDialogOpen}>
            <AlertDialogContent className="sm:max-w-lg">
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
                                  <SignatureCanvas ref={autorizaSignatureRef} className="w-full h-[150px] bg-white rounded-md" />
                               </div>
                               <Button type="button" variant="ghost" size="sm" onClick={() => autorizaSignatureRef.current?.clear()} className="mt-1">Limpiar</Button>
                            </TabsContent>
                             <TabsContent value="upload">
                                <div className="bg-muted border rounded-md p-1 mt-1 flex items-center justify-center h-[158px]">
                                {recibeFirma ? (
                                    <div className="relative">
                                    <Image src={recibeFirma} alt="Firma cargada" width={200} height={100} className="object-contain" />
                                    <Button variant="destructive" size="icon" className="absolute -top-2 -right-2 h-6 w-6 rounded-full" onClick={() => setRecibeFirma('')}><Trash2 className="h-3 w-3"/></Button>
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
    </>
  );
}
