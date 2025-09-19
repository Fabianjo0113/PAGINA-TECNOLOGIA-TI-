
"use client";

import { useState, useRef, useMemo, useEffect } from 'react';
import { updateViaticoStatus, getUserProfile } from '@/lib/actions';
import type { ViaticosData } from '@/lib/schema';
import { Button } from '@/components/ui/button';
import { useToast } from "@/hooks/use-toast";
import { Loader2, UserCheck, ShieldCheck, ShieldX, Check, Upload } from 'lucide-react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import SignatureCanvas, { type SignatureCanvasRef } from '@/components/signature-canvas';
import { Input } from './ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import Image from 'next/image';
import { auth } from '@/lib/firebase';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { onAuthStateChanged, type User } from 'firebase/auth';

const ADMIN_EMAIL = 'soporteti.mutualser@gmail.com';

interface ViaticoStatusActionsProps {
  viaticoId: string;
  currentStatus: NonNullable<ViaticosData['status']>;
  onActionSuccess?: () => void;
}

const statusColors: { [key in NonNullable<ViaticosData['status']>]: string } = {
  Pendiente: 'bg-yellow-100 text-yellow-800 border-yellow-200',
  Aprobado: 'bg-blue-100 text-blue-800 border-blue-200',
  Rechazado: 'bg-red-100 text-red-800 border-red-200',
  Pagado: 'bg-green-100 text-green-800 border-green-200',
};

const allStatuses: NonNullable<ViaticosData['status']>[] = ['Pendiente', 'Aprobado', 'Rechazado', 'Pagado'];

export function ViaticoStatusActions({ viaticoId, currentStatus, onActionSuccess }: ViaticoStatusActionsProps) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [rejectionReason, setRejectionReason] = useState("");
  const [selectedStatus, setSelectedStatus] = useState<ViaticosData['status']>(currentStatus);
  const autorizaSignatureRef = useRef<SignatureCanvasRef>(null);
  const [autorizaNombre, setAutorizaNombre] = useState('');
  
  const [signatureMethod, setSignatureMethod] = useState<'draw' | 'upload'>('draw');
  const [uploadedSignature, setUploadedSignature] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { toast } = useToast();
  
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        setAutorizaNombre(currentUser.displayName || '');
      }
    });
    return () => unsubscribe();
  }, []);
  
  const isAdmin = useMemo(() => user?.email?.trim().toLowerCase() === ADMIN_EMAIL.toLowerCase(), [user]);


  const handleStatusChange = async () => {
    if (selectedStatus === currentStatus) return;

    if (selectedStatus === 'Rechazado') {
      setIsDialogOpen(true);
      return;
    }
    
    setIsLoading(true);
    let firmaAutorizaFirma = '';
    
    if (signatureMethod === 'draw') {
        firmaAutorizaFirma = autorizaSignatureRef.current?.toDataURL() || '';
    } else {
        firmaAutorizaFirma = uploadedSignature || '';
    }

    if (selectedStatus === 'Aprobado' && firmaAutorizaFirma.trim() === '') {
        toast({ title: "Firma Requerida", description: "Se requiere la firma del superior inmediato para aprobar la solicitud.", variant: "destructive" });
        setIsLoading(false);
        return;
    }

    const result = await updateViaticoStatus(viaticoId, selectedStatus!, autorizaNombre, firmaAutorizaFirma);
    setIsLoading(false);

    if (result.success) {
      toast({
        title: "Estado Actualizado",
        description: `La solicitud de viático ahora está en estado: ${selectedStatus}.`,
      });
      onActionSuccess?.();
    } else {
      toast({
        title: "Error al Actualizar",
        description: result.error || "No se pudo actualizar el estado.",
        variant: "destructive",
      });
    }
  };
  
  const handleConfirmRejection = async () => {
    setIsLoading(true);
    const result = await updateViaticoStatus(viaticoId, 'Rechazado', '', '', rejectionReason);
    setIsLoading(false);
    setIsDialogOpen(false);
    setRejectionReason("");

    if (result.success) {
        toast({
            title: "Solicitud Rechazada",
            description: "La solicitud de viático ha sido marcada como rechazada.",
        });
        onActionSuccess?.();
    } else {
        toast({
            title: "Error al Rechazar",
            description: result.error || "No se pudo rechazar la solicitud.",
            variant: "destructive",
        });
    }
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

  const isFinalState = currentStatus === 'Aprobado' || currentStatus === 'Rechazado' || currentStatus === 'Pagado';

  if (!isAdmin) {
    return (
        <div className="flex items-center gap-2">
            <Label>Estado de la Solicitud:</Label>
            <Badge variant="outline" className={cn("text-base", statusColors[currentStatus])}>
              {currentStatus}
            </Badge>
        </div>
    );
  }

  return (
    <>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
                <Label>Gestión de la Solicitud</Label>
                <div className="flex items-center gap-2">
                    <Select 
                      onValueChange={(value: NonNullable<ViaticosData['status']>) => setSelectedStatus(value)} 
                      defaultValue={currentStatus} 
                      disabled={isLoading || isFinalState}
                    >
                        <SelectTrigger className="w-full">
                            <SelectValue placeholder="Seleccionar estado" />
                        </SelectTrigger>
                        <SelectContent>
                            {allStatuses.map(status => (
                            <SelectItem key={status} value={status}>
                                {status}
                            </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                    
                    <Button onClick={handleStatusChange} disabled={isLoading || isFinalState || selectedStatus === currentStatus}>
                        {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        Actualizar
                    </Button>
                </div>
            </div>

            <div className="space-y-2">
                <Label>Firma Superior Inmediato</Label>
                <div className="flex items-center gap-2">
                    <Input 
                        placeholder="Nombre de quien autoriza" 
                        value={autorizaNombre} 
                        onChange={(e) => setAutorizaNombre(e.target.value)}
                        disabled={isLoading || isFinalState}
                        className="flex-grow"
                    />
                    <Tabs defaultValue="draw" onValueChange={(value) => setSignatureMethod(value as any)} className="w-[200px]">
                      <TabsList className="grid w-full grid-cols-2 h-9">
                        <TabsTrigger value="draw" className="text-xs px-2">Dibujar</TabsTrigger>
                        <TabsTrigger value="upload" className="text-xs px-2">Subir</TabsTrigger>
                      </TabsList>
                      <TabsContent value="draw">
                        <div className="bg-muted border rounded-md p-1">
                           <SignatureCanvas ref={autorizaSignatureRef} className="w-full h-[50px] bg-white rounded-sm" />
                        </div>
                      </TabsContent>
                       <TabsContent value="upload">
                        <div className="bg-muted border rounded-md p-1 flex items-center justify-center h-[58px]">
                          {uploadedSignature ? (
                            <Image src={uploadedSignature} alt="Firma cargada" width={150} height={50} className="object-contain" />
                          ) : (
                            <Button type="button" size="sm" variant="outline" onClick={() => fileInputRef.current?.click()} className="h-full">
                              <Upload className="mr-2 h-3 w-3" />Subir
                            </Button>
                          )}
                          <input type="file" ref={fileInputRef} onChange={handleFileChange} accept="image/png, image/jpeg" className="hidden"/>
                        </div>
                      </TabsContent>
                    </Tabs>
                </div>
            </div>
        </div>

        <AlertDialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle>¿Confirmar rechazo?</AlertDialogTitle>
                    <AlertDialogDescription>
                        Por favor, ingresa el motivo del rechazo. Esta acción no se puede deshacer.
                    </AlertDialogDescription>
                </AlertDialogHeader>
                <div className="py-4 space-y-2">
                    <Label htmlFor="rejection-reason">Motivo del rechazo</Label>
                    <Textarea
                        id="rejection-reason"
                        placeholder="Escribe el motivo aquí..."
                        value={rejectionReason}
                        onChange={(e) => setRejectionReason(e.target.value)}
                    />
                </div>
                <AlertDialogFooter>
                    <AlertDialogCancel onClick={() => setRejectionReason("")}>Cancelar</AlertDialogCancel>
                    <AlertDialogAction onClick={handleConfirmRejection} disabled={!rejectionReason.trim() || isLoading}>
                        {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                        Confirmar Rechazo
                    </AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    </>
  );
}
