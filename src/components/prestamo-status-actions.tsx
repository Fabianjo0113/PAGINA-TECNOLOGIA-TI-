
"use client";

import { useState, useRef, useEffect, useMemo } from 'react';
import { updatePrestamoStatus, getUserProfile } from '@/lib/actions';
import type { PrestamoEquipoData } from '@/lib/schema';
import { Button } from '@/components/ui/button';
import { useToast } from "@/hooks/use-toast";
import { Loader2, ShieldCheck, ShieldX, Check, Upload, ArrowRight, ArrowLeft } from 'lucide-react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import SignatureCanvas, { type SignatureCanvasRef } from '@/components/signature-canvas';
import { Input } from './ui/input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import type { User } from 'firebase/auth';
import Image from 'next/image';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { Trash2, Pencil } from 'lucide-react';
import { getPrestamoEquipo } from '@/lib/actions';


interface PrestamoStatusActionsProps {
  prestamoId: string;
  currentStatus: NonNullable<PrestamoEquipoData['status']>;
}

const statusOrder: PrestamoEquipoData['status'][] = ['Pendiente', 'Aprobado', 'Entregado', 'Devuelto'];

export function PrestamoStatusActions({ prestamoId, currentStatus }: PrestamoStatusActionsProps) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [dialogContent, setDialogContent] = useState<'approve' | 'deliver' | 'return' | 'reject' | null>(null);
  const [prestamoDetails, setPrestamoDetails] = useState<PrestamoEquipoData | null>(null);

  const [rejectionReason, setRejectionReason] = useState('');
  const [signature, setSignature] = useState('');
  const [nombre, setNombre] = useState('');
  const [cedula, setCedula] = useState('');
  const [equipoSerial, setEquipoSerial] = useState('');
  const [entregaObservaciones, setEntregaObservaciones] = useState('');


  const signatureCanvasRef = useRef<SignatureCanvasRef>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [signatureMethod, setSignatureMethod] = useState<'draw' | 'upload'>('draw');

  const { toast } = useToast();
  
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
        setUser(currentUser);
        if (currentUser) {
            const profile = await getUserProfile(currentUser.uid);
            if(profile && (dialogContent === 'approve' || dialogContent === 'return')) {
                setNombre(profile.displayName || currentUser.displayName || '');
            }
        }
    });
    return () => unsubscribe();
  }, [dialogContent]);

  useEffect(() => {
    async function fetchPrestamoDetails() {
        if (isDialogOpen && prestamoId) {
            const details = await getPrestamoEquipo(prestamoId);
            setPrestamoDetails(details);
        }
    }
    fetchPrestamoDetails();
  }, [isDialogOpen, prestamoId]);

  const isAdmin = useMemo(() => user?.email?.trim().toLowerCase() === 'soporteti.mutualser@gmail.com', [user]);

  if (!isAdmin) {
    return null; // Only admins can see these actions
  }
  
  const resetDialogState = () => {
    setRejectionReason('');
    setSignature('');
    setNombre('');
    setCedula('');
    setEquipoSerial('');
    setEntregaObservaciones('');
    signatureCanvasRef.current?.clear();
  };

  const openDialog = (type: 'approve' | 'deliver' | 'return' | 'reject') => {
    resetDialogState();
    if (user?.displayName) {
        if (type === 'approve' || type === 'return') {
            setNombre(user.displayName);
        }
    }
    setDialogContent(type);
    setIsDialogOpen(true);
  };
  
   const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => setSignature(reader.result as string);
      reader.readAsDataURL(file);
    }
  };
  
  const handleAction = async () => {
    let firmaFinal = '';
    if (signatureMethod === 'draw') {
        firmaFinal = signatureCanvasRef.current?.toDataURL() || '';
    } else {
        firmaFinal = signature;
    }

    if ((dialogContent === 'approve' || dialogContent === 'deliver' || dialogContent === 'return') && !firmaFinal) {
        toast({ title: "Firma Requerida", description: "Se requiere una firma para completar esta acción.", variant: "destructive" });
        return;
    }

    setIsLoading(true);
    let result;
    
    switch (dialogContent) {
        case 'approve':
            result = await updatePrestamoStatus(prestamoId, 'Aprobado', { aprobadoPorNombre: nombre, aprobadoPorFirma: firmaFinal });
            break;
        case 'deliver':
            result = await updatePrestamoStatus(prestamoId, 'Entregado', { entregaFirma: firmaFinal, equipoEntregadoSerial: equipoSerial, observacionesEntrega: entregaObservaciones });
            break;
        case 'return':
            result = await updatePrestamoStatus(prestamoId, 'Devuelto', { devolucionFirma: firmaFinal, devueltoPorNombre: nombre, devueltoPorCedula: cedula, recibidoPorNombre: user?.displayName, recibidoPorFirma: firmaFinal, fechaDevolucion: new Date() });
            break;
        case 'reject':
             if (!rejectionReason.trim()) {
                toast({ title: "Motivo Requerido", description: "Por favor, especifique el motivo del rechazo.", variant: "destructive" });
                setIsLoading(false);
                return;
            }
            result = await updatePrestamoStatus(prestamoId, 'Rechazado', { motivoRechazo: rejectionReason });
            break;
        default:
            setIsLoading(false);
            return;
    }

    setIsLoading(false);
    setIsDialogOpen(false);

    if (result.success) {
      toast({ title: "Estado Actualizado", description: `La solicitud ha sido actualizada.` });
    } else {
      toast({ title: "Error", description: result.error || "No se pudo actualizar el estado.", variant: "destructive" });
    }
  };

  const nextStatusIndex = statusOrder.indexOf(currentStatus) + 1;
  const nextStatus = nextStatusIndex < statusOrder.length ? statusOrder[nextStatusIndex] : null;

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle>Acciones de Gestión</CardTitle>
          <CardDescription>Gestiona el estado de esta solicitud de préstamo.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
            {currentStatus === 'Pendiente' && (
                <>
                    <Button onClick={() => openDialog('approve')} disabled={isLoading}>
                        <ShieldCheck className="mr-2 h-4 w-4" /> Aprobar
                    </Button>
                     <Button variant="destructive" onClick={() => openDialog('reject')} disabled={isLoading}>
                        <ShieldX className="mr-2 h-4 w-4" /> Rechazar
                    </Button>
                </>
            )}
            {currentStatus === 'Aprobado' && (
                <Button onClick={() => openDialog('deliver')} disabled={isLoading}>
                    <ArrowRight className="mr-2 h-4 w-4" /> Marcar como Entregado
                </Button>
            )}
            {currentStatus === 'Entregado' && (
                <Button onClick={() => openDialog('return')} disabled={isLoading}>
                    <ArrowLeft className="mr-2 h-4 w-4" /> Marcar como Devuelto
                </Button>
            )}
            {currentStatus === 'Rechazado' && (
                <p className="text-sm text-destructive">Esta solicitud fue rechazada.</p>
            )}
            {currentStatus === 'Devuelto' && (
                 <p className="text-sm text-green-600 flex items-center gap-2"><Check className="h-4 w-4"/> Préstamo completado y cerrado.</p>
            )}
        </CardContent>
      </Card>
      
      <AlertDialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <AlertDialogContent>
              <AlertDialogHeader>
                  <AlertDialogTitle>Confirmar Acción: {dialogContent?.charAt(0).toUpperCase() + (dialogContent?.slice(1) || '')}</AlertDialogTitle>
                  <AlertDialogDescription>
                    {dialogContent === 'reject' ? 'Por favor, especifica el motivo del rechazo.' : 'Se requiere firma y datos de la persona correspondiente.'}
                  </AlertDialogDescription>
              </AlertDialogHeader>
              <div className="py-4 space-y-4">
                {dialogContent === 'reject' && (
                    <div className="space-y-2">
                        <Label htmlFor="rejection-reason">Motivo del Rechazo</Label>
                        <Textarea id="rejection-reason" value={rejectionReason} onChange={(e) => setRejectionReason(e.target.value)} />
                    </div>
                )}
                
                {dialogContent === 'approve' && prestamoDetails && (
                    <div className="space-y-2">
                        <Label>Equipos Solicitados</Label>
                        <ul className="list-disc list-inside text-sm text-muted-foreground border p-2 rounded-md">
                           {prestamoDetails.equipos.map((eq, i) => (
                              <li key={i}>{eq.cantidad}x {eq.tipo} {eq.accesorios && `(${eq.accesorios})`}</li>
                            ))}
                        </ul>
                    </div>
                )}

                {(dialogContent === 'approve' || dialogContent === 'return') && (
                     <div className="space-y-2">
                        <Label htmlFor="nombre">Nombre</Label>
                        <Input id="nombre" value={nombre} onChange={(e) => setNombre(e.target.value)} />
                    </div>
                )}
                 {dialogContent === 'return' && (
                     <div className="space-y-2">
                        <Label htmlFor="cedula">Cédula</Label>
                        <Input id="cedula" value={cedula} onChange={(e) => setCedula(e.target.value)} />
                    </div>
                )}
                 {dialogContent === 'deliver' && (
                    <>
                        <div className="space-y-2">
                            <Label htmlFor="equipo-serial">Serial o Activo Fijo del Equipo</Label>
                            <Input id="equipo-serial" value={equipoSerial} onChange={(e) => setEquipoSerial(e.target.value)} placeholder="Ej: ABC-123" />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="entrega-observaciones">Observaciones de Entrega (Opcional)</Label>
                            <Textarea id="entrega-observaciones" value={entregaObservaciones} onChange={(e) => setEntregaObservaciones(e.target.value)} placeholder="Ej: Se entrega con cargador y maletín." />
                        </div>
                    </>
                )}

                {(dialogContent === 'approve' || dialogContent === 'deliver' || dialogContent === 'return') && (
                  <div className="space-y-2">
                         <Label>Firma de {dialogContent === 'approve' ? 'quien autoriza' : dialogContent === 'deliver' ? 'quien recibe' : 'quien devuelve'}</Label>
                         <Tabs defaultValue="draw" onValueChange={(v) => setSignatureMethod(v as any)} className="w-full">
                            <TabsList className="grid w-full grid-cols-2 h-9">
                              <TabsTrigger value="draw" className="text-xs px-2">Dibujar Firma</TabsTrigger>
                              <TabsTrigger value="upload" className="text-xs px-2">Subir Firma</TabsTrigger>
                            </TabsList>
                            <TabsContent value="draw">
                               <div className="bg-muted border rounded-md p-1 mt-1">
                                  <SignatureCanvas ref={signatureCanvasRef} className="w-full h-[150px] bg-white rounded-md" />
                               </div>
                            </TabsContent>
                             <TabsContent value="upload">
                                <div className="bg-muted border rounded-md p-1 mt-1 flex items-center justify-center h-[158px]">
                                  {signature ? (
                                    <div className="relative">
                                      <Image src={signature} alt="Firma cargada" width={200} height={100} className="object-contain" />
                                      <Button variant="destructive" size="icon" className="absolute -top-2 -right-2 h-6 w-6 rounded-full" onClick={() => setSignature('')}><Trash2 className="h-3 w-3"/></Button>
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
                )}
              </div>
              <AlertDialogFooter>
                  <AlertDialogCancel>Cancelar</AlertDialogCancel>
                  <AlertDialogAction onClick={handleAction} disabled={isLoading}>
                      {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                      Confirmar
                  </AlertDialogAction>
              </AlertDialogFooter>
          </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
