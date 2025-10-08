

"use client";

import { useState, useRef } from 'react';
import { updateRemision, deleteRemision } from '@/lib/actions';
import type { RemisionData } from '@/lib/schema';
import { Button } from '@/components/ui/button';
import { useToast } from "@/hooks/use-toast";
import { Loader2, Check, Trash2 } from 'lucide-react';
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
  
  const { toast } = useToast();
  
  if (currentStatus === 'Recibido') {
    return null; // Don't show actions if already received
  }

  const handleOpenConfirmDialog = () => {
    // Reset state when opening
    setRecibeNombre('');
    setRecibeCC('');
    signatureCanvasRef.current?.clear();
    setIsConfirmDialogOpen(true);
  };

  const handleConfirmReception = async () => {
    const firmaRecibe = signatureCanvasRef.current?.toDataURL();

    if (!recibeNombre.trim() || !recibeCC.trim() || signatureCanvasRef.current?.isEmpty()) {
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
                        <div className="bg-gray-100 border rounded-md p-1">
                          <SignatureCanvas ref={signatureCanvasRef} className="w-full h-[150px] bg-white rounded-md" />
                        </div>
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
