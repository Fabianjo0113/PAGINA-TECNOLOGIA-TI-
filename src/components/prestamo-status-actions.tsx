
"use client";

import { useState, useRef, useMemo, useEffect } from 'react';
import { updatePrestamoStatus, getUserProfile } from '@/lib/actions';
import type { PrestamoEquipoData } from '@/lib/schema';
import { Button } from '@/components/ui/button';
import { useToast } from "@/hooks/use-toast";
import { Loader2, ShieldCheck, ShieldX, Check, Upload, ArrowRight, ArrowLeft, PlusCircle } from 'lucide-react';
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
import { useFieldArray, useForm, FormProvider } from 'react-hook-form';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from './ui/form';


interface PrestamoStatusActionsProps {
  prestamoId: string;
  currentStatus: NonNullable<PrestamoEquipoData['status']>;
  onActionSuccess?: () => void;
}

const statusOrder: PrestamoEquipoData['status'][] = ['Pendiente', 'Aprobado', 'Entregado', 'Devuelto'];

export function PrestamoStatusActions({ prestamoId, currentStatus, onActionSuccess }: PrestamoStatusActionsProps) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [dialogContent, setDialogContent] = useState<'approve' | 'deliver' | 'return' | 'reject' | null>(null);
  const [prestamoDetails, setPrestamoDetails] = useState<PrestamoEquipoData | null>(null);

  const [rejectionReason, setRejectionReason] = useState('');
  const [signature, setSignature] = useState('');
  const [nombre, setNombre] = useState('');
  const [cedula, setCedula] = useState('');
  const [observacionesDevolucion, setObservacionesDevolucion] = useState('');
  
  const form = useForm({
    defaultValues: {
      equiposEntregados: [] as { tipo: string; marca: string; modelo: string; serial: string; placa: string }[]
    }
  });

  const { control, getValues, register } = form;
  const { fields, append, remove } = useFieldArray({
      control,
      name: "equiposEntregados"
  });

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
            setPrestamoDetails(details as PrestamoEquipoData);
            if (details && details.equipos && dialogContent === 'deliver') {
                const equiposParaEntregar = details.equipos
                    .filter(e => e.selected)
                    .flatMap(e => Array(e.cantidad || 1).fill({
                        tipo: e.tipo,
                        marca: '',
                        modelo: '',
                        serial: '',
                        placa: ''
                    }));
                form.reset({ equiposEntregados: equiposParaEntregar });
            }
        }
    }
    fetchPrestamoDetails();
  }, [isDialogOpen, prestamoId, dialogContent, form]);

  const isAdmin = useMemo(() => user?.email?.trim().toLowerCase() === 'soporteti.mutualser@gmail.com', [user]);

  if (!isAdmin) {
    return null; // Only admins can see these actions
  }
  
  const resetDialogState = () => {
    setRejectionReason('');
    setSignature('');
    setNombre('');
    setCedula('');
    setObservacionesDevolucion('');
    form.reset({ equiposEntregados: [] });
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
            result = await updatePrestamoStatus(prestamoId, 'Aprobado', { aprobadoPorNombre: nombre, aprobadoPorFirma: firmaFinal, fechaAprobacion: new Date() });
            break;
        case 'deliver':
            result = await updatePrestamoStatus(prestamoId, 'Entregado', { entregaFirma: firmaFinal, equiposEntregados: getValues('equiposEntregados') });
            break;
        case 'return':
            result = await updatePrestamoStatus(prestamoId, 'Devuelto', { devolucionFirma: firmaFinal, devueltoPorNombre: nombre, devueltoPorCedula: cedula, recibidoPorNombre: user?.displayName, recibidoPorFirma: firmaFinal, fechaDevolucion: new Date(), observacionesDevolucion });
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
      onActionSuccess?.();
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
          <AlertDialogContent className="max-w-3xl">
              <AlertDialogHeader>
                  <AlertDialogTitle>Confirmar Acción: {dialogContent?.charAt(0).toUpperCase() + (dialogContent?.slice(1) || '')}</AlertDialogTitle>
                  <AlertDialogDescription>
                    {dialogContent === 'reject' ? 'Por favor, especifica el motivo del rechazo.' : 'Se requiere firma y datos de la persona correspondiente.'}
                  </AlertDialogDescription>
              </AlertDialogHeader>
              <div className="py-4 space-y-4 max-h-[60vh] overflow-y-auto pr-2">
                {dialogContent === 'reject' && (
                    <div className="space-y-2">
                        <Label htmlFor="rejection-reason">Motivo del Rechazo</Label>
                        <Textarea id="rejection-reason" value={rejectionReason} onChange={(e) => setRejectionReason(e.target.value)} />
                    </div>
                )}
                
                {dialogContent === 'deliver' && (
                    <FormProvider {...form}>
                        <div className="space-y-4">
                            <Label className="font-semibold">Detallar Equipos a Entregar</Label>
                            {fields.map((field, index) => (
                                <div key={field.id} className="border p-3 rounded-lg space-y-2 relative">
                                     <Button type="button" variant="ghost" size="icon" className="absolute top-1 right-1 h-6 w-6" onClick={() => remove(index)}>
                                        <Trash2 className="h-4 w-4 text-destructive" />
                                    </Button>
                                     <p className="font-medium text-sm">Equipo #{index + 1}: {field.tipo}</p>
                                     <div className="grid grid-cols-2 gap-2">
                                         <FormField control={control} name={`equiposEntregados.${index}.marca`} render={({ field }) => (<FormItem><FormLabel className="text-xs">Marca</FormLabel><FormControl><Input {...field}/></FormControl></FormItem>)} />
                                         <FormField control={control} name={`equiposEntregados.${index}.modelo`} render={({ field }) => (<FormItem><FormLabel className="text-xs">Modelo</FormLabel><FormControl><Input {...field}/></FormControl></FormItem>)} />
                                         <FormField control={control} name={`equiposEntregados.${index}.serial`} render={({ field }) => (<FormItem><FormLabel className="text-xs">Serial</FormLabel><FormControl><Input {...field}/></FormControl></FormItem>)} />
                                         <FormField control={control} name={`equiposEntregados.${index}.placa`} render={({ field }) => (<FormItem><FormLabel className="text-xs">Placa</FormLabel><FormControl><Input {...field}/></FormControl></FormItem>)} />
                                     </div>
                                </div>
                            ))}
                            <Button type="button" variant="outline" size="sm" onClick={() => append({ tipo: '', marca: '', modelo: '', serial: '', placa: '' })}>
                                <PlusCircle className="mr-2 h-4 w-4" /> Agregar Otro Equipo
                            </Button>
                        </div>
                    </FormProvider>
                )}


                {(dialogContent === 'approve' || dialogContent === 'return') && (
                     <div className="space-y-2">
                        <Label htmlFor="nombre">Nombre</Label>
                        <Input id="nombre" value={nombre} onChange={(e) => setNombre(e.target.value)} />
                    </div>
                )}
                 {dialogContent === 'return' && (
                    <>
                        <div className="space-y-2">
                            <Label htmlFor="cedula">Cédula</Label>
                            <Input id="cedula" value={cedula} onChange={(e) => setCedula(e.target.value)} />
                        </div>
                         <div className="space-y-2">
                            <Label htmlFor="observacionesDevolucion">Observaciones de Devolución</Label>
                            <Textarea id="observacionesDevolucion" value={observacionesDevolucion} onChange={(e) => setObservacionesDevolucion(e.target.value)} placeholder="Ej: El equipo se devuelve en perfectas condiciones."/>
                        </div>
                    </>
                )}

                {(dialogContent === 'approve' || dialogContent === 'deliver' || dialogContent === 'return') && (
                  <div className="space-y-2">
                         <Label>Firma de {dialogContent === 'approve' ? 'quien autoriza' : dialogContent === 'deliver' ? 'quien recibe' : 'quien devuelve'}</Label>
                         <Tabs defaultValue="draw" onValueChange={(value) => setSignatureMethod(value as any)} className="w-full">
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
