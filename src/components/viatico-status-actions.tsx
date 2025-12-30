
"use client";

import { useState, useRef, useMemo, useEffect } from 'react';
import { updateViaticoStatus } from '@/lib/actions/viaticos';
import { getUserProfile } from '@/lib/actions/users';
import type { ViaticosData } from '@/lib/schema';
import { Button } from '@/components/ui/button';
import { useToast } from "@/hooks/use-toast";
import { Loader2, UserCheck, ShieldCheck, ShieldX, Check, Upload, Save, Banknote, Ban } from 'lucide-react';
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./ui/tabs";
import Image from 'next/image';
import { auth } from '@/lib/firebase';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { Trash2, Pencil } from 'lucide-react';

const COORDINADOR_SOPORTE_ROLE = 'COORDINADOR DE SOPORTE';

interface ViaticoStatusActionsProps {
  viaticoId: string;
  currentStatus: NonNullable<ViaticosData['status']>;
  onActionSuccess?: () => void;
}

const statusColors: { [key in NonNullable<ViaticosData['status']>]: string } = {
  'Pendiente': 'bg-yellow-100 text-yellow-800 border-yellow-200',
  'Aprobado (Pendiente)': 'bg-orange-100 text-orange-800 border-orange-200',
  'Aprobado por Lider': 'bg-blue-100 text-blue-800 border-blue-200',
  'Aprobado por Gerencia': 'bg-sky-100 text-sky-800 border-sky-200',
  'Rechazado': 'bg-red-100 text-red-800 border-red-200',
  'Anulado': 'bg-gray-100 text-gray-800 border-gray-200',
  'Programado': 'bg-purple-100 text-purple-800 border-purple-200',
  'Pagado': 'bg-green-100 text-green-800 border-green-200',
};

const allStatuses: NonNullable<ViaticosData['status']>[] = ['Pendiente', 'Aprobado por Lider', 'Aprobado por Gerencia', 'Programado', 'Pagado', 'Rechazado', 'Anulado'];
const statusOrder: ViaticosData['status'][] = ['Pendiente', 'Aprobado por Lider', 'Aprobado por Gerencia', 'Programado', 'Pagado'];

export function ViaticoStatusActions({ viaticoId, currentStatus, onActionSuccess }: ViaticoStatusActionsProps) {
  const [user, setUser] = useState<User | null>(null);
  const [userRole, setUserRole] = useState<string | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [dialogType, setDialogType] = useState<'approve' | 'reject' | 'cancel' | 'pay' | null>(null);

  const [reason, setReason] = useState("");
  
  const autorizaSignatureRef = useRef<SignatureCanvasRef>(null);
  const [autorizaNombre, setAutorizaNombre] = useState('');
  
  const [signatureMethod, setSignatureMethod] = useState<'draw' | 'upload'>('draw');
  const [uploadedSignature, setUploadedSignature] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { toast } = useToast();
  
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        const profile = await getUserProfile(currentUser.uid);
        let roles: string[] = [];
        if (Array.isArray(profile?.role)) {
            roles = profile?.role;
        } else if (profile?.role) {
            roles = [profile.role];
        }
        setUserRole(roles.join(', '));
        setIsAdmin(roles.includes('admin'));
        
        if (profile?.displayName) {
          setAutorizaNombre(profile.displayName);
        } else if (currentUser.displayName) {
          setAutorizaNombre(currentUser.displayName);
        }
      }
    });
    return () => unsubscribe();
  }, []);
  
  const canManage = useMemo(() => {
    if (!user) return false;
    if (isAdmin) return true;
    if (userRole && (userRole.includes('lider_proceso') || userRole.includes('financiero'))) return true;
    return false;
  }, [user, userRole, isAdmin]);

  const resetDialogState = () => {
    setReason('');
    setUploadedSignature(null);
    autorizaSignatureRef.current?.clear();
  };

  const openDialog = (type: 'approve' | 'reject' | 'cancel' | 'pay') => {
    resetDialogState();
    if (user?.displayName && type === 'approve') {
      setAutorizaNombre(user.displayName);
    }
    setDialogType(type);
    setIsDialogOpen(true);
  };
  
  const handleAction = async () => {
    let statusToUpdate: ViaticosData['status'] | undefined;
    let details: any = {};
    
    switch (dialogType) {
        case 'approve':
            const firma = signatureMethod === 'draw' ? autorizaSignatureRef.current?.toDataURL() || '' : uploadedSignature || '';
            if (!autorizaNombre.trim() || !firma) {
                toast({ title: "Datos incompletos", description: "El nombre y la firma son requeridos.", variant: "destructive" });
                return;
            }
            // Logic to determine next approval step
            if (currentStatus === 'Pendiente') {
                statusToUpdate = 'Aprobado por Lider';
            } else if (currentStatus === 'Aprobado por Lider') {
                statusToUpdate = 'Aprobado por Gerencia';
            } else {
                 toast({ title: "Acción no válida", description: "El viático ya ha pasado esta etapa de aprobación.", variant: "default" });
                 setIsDialogOpen(false);
                 return;
            }
            details = { firmaAutorizaNombre: autorizaNombre, firmaAutorizaFirma: firma };
            break;
        case 'reject':
             if (!reason.trim()) {
                toast({ title: "Motivo Requerido", description: "Por favor, especifique el motivo del rechazo.", variant: "destructive" });
                setIsLoading(false);
                return;
            }
            statusToUpdate = 'Rechazado';
            details = { rejectionReason: reason };
            break;
        case 'cancel':
            if (!reason.trim()) {
                toast({ title: "Motivo Requerido", description: "Por favor, especifique el motivo de la anulación.", variant: "destructive" });
                return;
            }
            statusToUpdate = 'Anulado';
            details = { rejectionReason: reason };
            break;
        case 'pay':
            statusToUpdate = 'Pagado';
            break;
    }
    
    if (!statusToUpdate) return;
    
    setIsLoading(true);
    const result = await updateViaticoStatus(viaticoId, statusToUpdate, details.firmaAutorizaNombre, details.firmaAutorizaFirma, details.rejectionReason);
    setIsLoading(false);
    setIsDialogOpen(false);

    if (result.success) {
      toast({ title: "Estado Actualizado", description: `La solicitud ha sido actualizada.` });
      onActionSuccess?.();
    } else {
      toast({ title: "Error", description: result.error || "No se pudo actualizar el estado.", variant: "destructive" });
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

  const renderDialogContent = () => {
    switch(dialogType){
        case 'reject':
        case 'cancel':
             return (
                <>
                  <AlertDialogHeader>
                      <AlertDialogTitle>Confirmar {dialogType === 'reject' ? 'Rechazo' : 'Anulación'}</AlertDialogTitle>
                      <AlertDialogDescription>Por favor, especifica el motivo.</AlertDialogDescription>
                  </AlertDialogHeader>
                  <div className="py-4 space-y-2">
                      <Label htmlFor="reason-text">Motivo</Label>
                      <Textarea id="reason-text" value={reason} onChange={(e) => setReason(e.target.value)} />
                  </div>
                  <AlertDialogFooter>
                      <AlertDialogCancel>Cancelar</AlertDialogCancel>
                      <AlertDialogAction onClick={handleAction} disabled={isLoading || !reason.trim()}>
                          {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                          Confirmar
                      </AlertDialogAction>
                  </AlertDialogFooter>
                </>
              );
        case 'approve':
             return (
                <>
                  <AlertDialogHeader>
                      <AlertDialogTitle>Aprobar Solicitud</AlertDialogTitle>
                      <AlertDialogDescription>Confirma tu nombre y agrega tu firma.</AlertDialogDescription>
                  </AlertDialogHeader>
                   <div className="py-4 space-y-4">
                        <div className="space-y-2">
                            <Label htmlFor="autorizaNombre">Nombre de quien autoriza</Label>
                            <Input id="autorizaNombre" value={autorizaNombre} onChange={(e) => setAutorizaNombre(e.target.value)} />
                        </div>
                        <div className="space-y-2">
                            <Label>Firma</Label>
                            <Tabs defaultValue="draw" onValueChange={(v) => setSignatureMethod(v as any)} className="w-full">
                                <TabsList className="grid w-full grid-cols-2 h-9">
                                    <TabsTrigger value="draw" className="text-xs px-2">Dibujar</TabsTrigger>
                                    <TabsTrigger value="upload" className="text-xs px-2">Subir</TabsTrigger>
                                </TabsList>
                                <TabsContent value="draw"><div className="bg-muted border rounded-md p-1 mt-1"><SignatureCanvas ref={autorizaSignatureRef} className="w-full h-[150px] bg-white rounded-md" /></div><Button type="button" variant="ghost" size="sm" onClick={() => autorizaSignatureRef.current?.clear()} className="mt-1">Limpiar</Button></TabsContent>
                                <TabsContent value="upload"><div className="bg-muted border rounded-md p-1 mt-1 flex items-center justify-center h-[158px]">{uploadedSignature ? (<div className="relative"><Image src={uploadedSignature} alt="Firma cargada" width={200} height={100} className="object-contain" /><Button variant="destructive" size="icon" className="absolute -top-2 -right-2 h-6 w-6 rounded-full" onClick={() => setUploadedSignature(null)}><Trash2 className="h-3 w-3"/></Button></div>) : (<Button type="button" variant="outline" onClick={() => fileInputRef.current?.click()} className="h-full"><Upload className="mr-2 h-4 w-4" />Subir imagen</Button>)}<input type="file" ref={fileInputRef} onChange={handleFileChange} accept="image/png, image/jpeg" className="hidden"/></div></TabsContent>
                            </Tabs>
                        </div>
                    </div>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancelar</AlertDialogCancel>
                        <AlertDialogAction onClick={handleAction} disabled={isLoading || !autorizaNombre.trim()}>
                            {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            Confirmar Aprobación
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </>
              );
         case 'pay':
             return (
                <>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Confirmar Pago</AlertDialogTitle>
                        <AlertDialogDescription>
                            ¿Estás seguro de que deseas marcar esta solicitud de viático como pagada? Esta acción es irreversible.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancelar</AlertDialogCancel>
                        <AlertDialogAction onClick={handleAction} disabled={isLoading}>
                            {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            Sí, marcar como Pagado
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </>
             );
        default: return null;
    }
  };

  const isFinalState = ['Rechazado', 'Pagado', 'Anulado'].includes(currentStatus);

  if (!canManage) {
    return (
        <div className="flex items-center gap-2">
            <Label>Estado:</Label>
            <Badge variant="outline" className={cn("text-base", statusColors[currentStatus])}>
              {currentStatus}
            </Badge>
        </div>
    );
  }

  return (
    <>
      <div className="flex flex-wrap gap-2">
        {['Pendiente', 'Aprobado por Lider'].includes(currentStatus) && (
            <Button onClick={() => openDialog('approve')} disabled={isLoading}>
                <ShieldCheck className="mr-2 h-4 w-4" /> Aprobar
            </Button>
        )}
        <Button variant="destructive" onClick={() => openDialog('reject')} disabled={isLoading || isFinalState}>
            <ShieldX className="mr-2 h-4 w-4" /> Rechazar
        </Button>
         <Button variant="outline" onClick={() => openDialog('cancel')} disabled={isLoading || isFinalState}>
            <Ban className="mr-2 h-4 w-4" /> Anular
        </Button>
         {currentStatus === 'Aprobado por Gerencia' && isAdmin && (
            <Button onClick={() => openDialog('pay')} disabled={isLoading}>
                <Banknote className="mr-2 h-4 w-4"/> Marcar como Pagado
            </Button>
        )}
      </div>
      <AlertDialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <AlertDialogContent className="max-w-md">
            {renderDialogContent()}
          </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
