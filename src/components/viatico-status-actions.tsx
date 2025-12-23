

"use client";

import { useState, useRef, useMemo, useEffect } from 'react';
import { updateViaticoStatus } from '@/lib/actions/viaticos';
import { getUserProfile } from '@/lib/actions/users';
import type { ViaticosData } from '@/lib/schema';
import { Button } from '@/components/ui/button';
import { useToast } from "@/hooks/use-toast";
import { Loader2, UserCheck, ShieldCheck, ShieldX, Check, Upload, Save, Banknote, Ban } from 'lucide-react';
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
  const [dialogType, setDialogType] = useState<'approve' | 'reject' | 'cancel' | null>(null);

  const [reason, setReason] = useState("");
  const [selectedStatus, setSelectedStatus] = useState<ViaticosData['status']>(currentStatus);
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
        if (Array.isArray(profile?.role)) {
            setUserRole(profile?.role.join(', ') || '');
        } else {
            setUserRole(profile?.role || '');
        }
        setIsAdmin(profile?.role === 'admin');
        if (dialogType === 'approve') {
          setAutorizaNombre(profile?.displayName || currentUser.displayName || '');
        }
      }
    });
    return () => unsubscribe();
  }, [dialogType]);
  
  const canManage = useMemo(() => {
    if (!user) return false;
    if (isAdmin) return true;
    if (userRole && (userRole.includes('lider_proceso') || userRole.includes('financiero'))) return true;
    return false;
  }, [user, userRole, isAdmin]);

  const handleUpdateClick = () => {
    if (selectedStatus === currentStatus) return;

    if (selectedStatus === 'Rechazado') {
      setDialogType('reject');
      setIsDialogOpen(true);
    } else if (selectedStatus === 'Aprobado por Lider' || selectedStatus === 'Aprobado por Gerencia') {
        setDialogType('approve');
        setIsDialogOpen(true);
    } else if (selectedStatus === 'Anulado') {
        setDialogType('cancel');
        setIsDialogOpen(true);
    } else {
      handleConfirmUpdate(selectedStatus);
    }
  };

  const handleConfirmUpdate = async (status: ViaticosData['status'], reasonText?: string) => {
    setIsLoading(true);

    let firma = '';
    let nombre = '';

    if (status === 'Aprobado por Lider' || status === 'Aprobado por Gerencia') {
        firma = signatureMethod === 'draw' ? autorizaSignatureRef.current?.toDataURL() || '' : uploadedSignature || '';
        nombre = autorizaNombre;

        if (!nombre.trim() || !firma) {
            toast({ title: "Datos incompletos", description: "El nombre y la firma son requeridos para aprobar.", variant: "destructive" });
            setIsLoading(false);
            return;
        }
    }

    const result = await updateViaticoStatus(viaticoId, status, nombre, firma, reasonText);
    setIsLoading(false);
    setIsDialogOpen(false);
    
    setReason('');
    setUploadedSignature(null);
    autorizaSignatureRef.current?.clear();


    if (result.success) {
      toast({
        title: "Estado Actualizado",
        description: `La solicitud de viático ahora está en estado: ${status}.`,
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
    if (dialogType === 'reject' || dialogType === 'cancel') {
      const title = dialogType === 'reject' ? 'Confirmar Rechazo' : 'Confirmar Anulación';
      const description = dialogType === 'reject' ? 'Por favor, especifica el motivo del rechazo.' : 'Por favor, especifica el motivo de la anulación.';
      const actionText = dialogType === 'reject' ? 'Confirmar Rechazo' : 'Confirmar Anulación';
      const newStatus = dialogType === 'reject' ? 'Rechazado' : 'Anulado';

      return (
        <>
          <AlertDialogHeader>
              <AlertDialogTitle>{title}</AlertDialogTitle>
              <AlertDialogDescription>{description}</AlertDialogDescription>
          </AlertDialogHeader>
          <div className="py-4 space-y-2">
              <Label htmlFor="reason-text">Motivo</Label>
              <Textarea
                  id="reason-text"
                  placeholder="Escribe el motivo aquí..."
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
              />
          </div>
          <AlertDialogFooter>
              <AlertDialogCancel onClick={() => setReason("")}>Cancelar</AlertDialogCancel>
              <AlertDialogAction onClick={() => handleConfirmUpdate(newStatus, reason)} disabled={!reason.trim() || isLoading}>
                  {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                  {actionText}
              </AlertDialogAction>
          </AlertDialogFooter>
        </>
      );
    }

    if (dialogType === 'approve') {
      return (
        <>
          <AlertDialogHeader>
              <AlertDialogTitle>Aprobar Solicitud</AlertDialogTitle>
              <AlertDialogDescription>
                  Confirma tu nombre y agrega tu firma para aprobar esta solicitud.
              </AlertDialogDescription>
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
                          <TabsTrigger value="draw" className="text-xs px-2">Dibujar Firma</TabsTrigger>
                          <TabsTrigger value="upload" className="text-xs px-2">Subir Firma</TabsTrigger>
                      </TabsList>
                      <TabsContent value="draw">
                          <div className="bg-muted border rounded-md p-1 mt-1">
                          <SignatureCanvas ref={autorizaSignatureRef} className="w-full h-[150px] bg-white rounded-md" />
                          </div>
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
              <AlertDialogAction onClick={() => handleConfirmUpdate(selectedStatus)} disabled={isLoading || !autorizaNombre.trim()}>
                  {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                  Confirmar Aprobación
              </AlertDialogAction>
          </AlertDialogFooter>
        </>
      );
    }
    return null;
  };

  const isFinalState = currentStatus === 'Rechazado' || currentStatus === 'Pagado' || currentStatus === 'Anulado';
  const canBeCancelled = ['Aprobado por Lider', 'Aprobado por Gerencia', 'Programado'].includes(currentStatus);

  if (!canManage) {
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
        <div className="flex-grow space-y-2">
            <Label>Gestión de la Solicitud</Label>
            <div className="flex items-center gap-2">
                <Select 
                  onValueChange={(value: NonNullable<ViaticosData['status']>) => setSelectedStatus(value)} 
                  defaultValue={currentStatus} 
                  disabled={isLoading || isFinalState}
                >
                    <SelectTrigger className="w-[180px]">
                        <SelectValue placeholder="Seleccionar estado" />
                    </SelectTrigger>
                    <SelectContent>
                        {allStatuses.map(status => (
                            <SelectItem 
                                key={status} 
                                value={status} 
                                disabled={
                                    (status !== 'Rechazado' && status !== 'Anulado' && statusOrder.indexOf(status) < statusOrder.indexOf(currentStatus)) ||
                                    (status === 'Anulado' && !canBeCancelled)
                                }
                            >
                                {status}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
                
                <Button onClick={handleUpdateClick} disabled={isLoading || isFinalState || selectedStatus === currentStatus}>
                    {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Actualizar Estado
                </Button>
                {currentStatus === 'Aprobado por Gerencia' && isAdmin && (
                    <Button onClick={() => handleConfirmUpdate('Pagado')} disabled={isLoading}>
                        <Banknote className="mr-2 h-4 w-4"/> Marcar como Pagado
                    </Button>
                )}
            </div>
        </div>

        <AlertDialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <AlertDialogContent>
                {renderDialogContent()}
            </AlertDialogContent>
        </AlertDialog>
    </>
  );
}

    
