"use client";

import { useState, useRef, useMemo, useEffect } from 'react';
import { gestionarEstadoViatico } from '@/lib/actions/viaticos';
import { getUserProfile } from '@/lib/actions/users';
import type { ViaticosData } from '@/lib/schema';
import { Button } from '@/components/ui/button';
import { useToast } from "@/hooks/use-toast";
import { Loader2, UserCheck, ShieldCheck, ShieldX, Check, Upload, Save, Banknote, Ban, Calendar } from 'lucide-react';
import Image from 'next/image';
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
import { Input } from './ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./ui/tabs";
import { auth } from '@/lib/firebase';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { Trash2, Pencil } from 'lucide-react';
import { useForm, FormProvider } from 'react-hook-form';
import { SignatureField } from './signature-field';
import { format, addDays } from 'date-fns';
import { es } from 'date-fns/locale';
import { DatePicker } from './ui/date-picker';


interface ViaticoStatusActionsProps {
  viaticoId: string;
  currentStatus: NonNullable<ViaticosData['status']>;
  onActionSuccess?: () => void;
}

const statusColors: Record<string, string> = {
  'Pendiente': 'bg-yellow-100 text-yellow-800 border-yellow-200',
  'Aprobado (Pendiente)': 'bg-orange-100 text-orange-800 border-orange-200',
  'Aprobado por Lider': 'bg-blue-100 text-blue-800 border-blue-200',
  'Aprobado por Gerencia': 'bg-sky-100 text-sky-800 border-sky-200',
  'Rechazado': 'bg-red-100 text-red-800 border-red-200',
  'Programado': 'bg-purple-100 text-purple-800 border-purple-200',
  'Pagado': 'bg-green-100 text-green-800 border-green-200',
  'Anulado': 'bg-gray-100 text-gray-800 border-gray-200',
};


const statusOrder: ViaticosData['status'][] = ['Pendiente', 'Aprobado por Lider', 'Aprobado por Gerencia', 'Programado', 'Pagado'];

const TimelineDisplay = ({ currentStatus, viatico }: { currentStatus: NonNullable<ViaticosData['status']>, viatico: ViaticosData }) => {
    const steps = [
        { label: 'Aprobado', date: viatico.fechaAprobadoLider || viatico.fechaAprobadoGerencia, status: ['Aprobado por Lider', 'Aprobado por Gerencia', 'Programado', 'Pagado'] },
        { label: 'Causado', date: viatico.fechaProgramado, status: ['Programado', 'Pagado'] },
        { label: 'Programado', date: viatico.fechaProgramadaPago, status: ['Programado', 'Pagado'] },
        { label: 'Pagado', date: viatico.fechaPagado, status: ['Pagado'] }
    ];
    
    if (currentStatus === 'Anulado' || currentStatus === 'Rechazado') {
        return (
            <div className="banner-anulado">
                ⛔ SOLICITUD {currentStatus.toUpperCase()} - Motivo: {viatico.rejectionReason || 'No especificado'}
            </div>
        )
    }

    return (
        <div className="timeline-contable">
            {steps.map((step, index) => {
                const isActive = step.status.includes(currentStatus);
                const isCompleted = isActive || (statusOrder.indexOf(currentStatus) > statusOrder.indexOf(step.status[0]));
                
                return (
                    <React.Fragment key={step.label}>
                        <div className={cn("step", isCompleted && "completed", isActive && "active")}>
                            <div className="icon-circle">{isCompleted ? '✅' : '⏳'}</div>
                            <div className="step-label">{step.label}</div>
                            <div className="step-date">{step.date ? format(new Date(step.date), 'dd MMM', { locale: es }) : '--'}</div>
                        </div>
                        {index < steps.length - 1 && <div className={cn("connector", isCompleted && "completed")}></div>}
                    </React.Fragment>
                )
            })}
        </div>
    );
};


export function ViaticoStatusActions({ viaticoId, currentStatus, onActionSuccess }: ViaticoStatusActionsProps) {
  const [user, setUser] = useState<User | null>(null);
  const [userRoles, setUserRoles] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [dialogType, setDialogType] = useState<'approve' | 'reject' | 'cancel' | 'pay' | null>(null);

  const [reason, setReason] = useState('');
  const [fechaProgramadaPago, setFechaProgramadaPago] = useState<Date | undefined>();
  
  const form = useForm({
    defaultValues: {
      firmaAutorizaNombre: '',
      firmaAutorizaFirma: '',
    }
  });

  const { control, getValues, setValue } = form;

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
        setUserRoles(roles);
        
        const displayName = profile?.displayName || currentUser.displayName || '';
        setValue('firmaAutorizaNombre', displayName);
      }
    });
    return () => unsubscribe();
  }, [setValue]);
  
  const canManage = useMemo(() => {
    if (!user) return false;
    return userRoles.includes('admin') || userRoles.includes('lider_proceso') || userRoles.includes('financiero');
  }, [user, userRoles]);

  const resetDialogState = () => {
    setReason('');
    setValue('firmaAutorizaFirma', '');
    if(user?.displayName) setValue('firmaAutorizaNombre', user.displayName);
    setFechaProgramadaPago(undefined);
  };

  const openDialog = (type: 'approve' | 'reject' | 'cancel' | 'pay') => {
    resetDialogState();
    if (user?.displayName) {
        setValue('firmaAutorizaNombre', user.displayName);
    }
    setDialogType(type);
    setIsDialogOpen(true);
  };
  
  const handleAction = async () => {
    if (!user) {
        toast({ title: "Error", description: "Debes estar autenticado para realizar esta acción.", variant: "destructive" });
        return;
    }

    let statusToUpdate: ViaticosData['status'] = 'Pendiente';
    let details: any = {};
    
    switch (dialogType) {
        case 'approve':
            const firma = getValues('firmaAutorizaFirma');
            const nombre = getValues('firmaAutorizaNombre');
            if (!nombre.trim() || !firma) {
                toast({ title: "Datos incompletos", description: "El nombre y la firma son requeridos.", variant: "destructive" });
                return;
            }
            if (currentStatus === 'Pendiente') statusToUpdate = 'Aprobado por Lider';
            else if (currentStatus === 'Aprobado por Lider') statusToUpdate = 'Aprobado por Gerencia';
            else {
                 toast({ title: "Acción no válida", description: "No se puede aprobar desde el estado actual.", variant: "default" });
                 return;
            }
            details = { firma: firma };
            break;
        case 'reject':
             if (!reason.trim()) {
                toast({ title: "Motivo Requerido", description: "Por favor, especifique el motivo del rechazo.", variant: "destructive" });
                return;
            }
            statusToUpdate = 'Rechazado';
            details = { motivo: reason };
            break;
        case 'cancel':
            if (!reason.trim()) {
                toast({ title: "Motivo Requerido", description: "Por favor, especifique el motivo de la anulación.", variant: "destructive" });
                return;
            }
            statusToUpdate = 'Anulado';
            details = { motivo: reason };
            break;
        case 'pay':
            statusToUpdate = 'Pagado';
            break;
        default:
            return;
    }
    
    setIsLoading(true);
    const result = await gestionarEstadoViatico(viaticoId, statusToUpdate, user.uid, details);
    
    let toastTitle = 'Estado Actualizado';
    if (result.success) {
      switch(statusToUpdate) {
        case 'Aprobado por Lider':
        case 'Aprobado por Gerencia':
          toastTitle = 'Solicitud Aprobada';
          break;
        case 'Rechazado':
          toastTitle = 'Solicitud Rechazada';
          break;
        case 'Anulado':
          toastTitle = 'Solicitud Anulada';
          break;
        case 'Pagado':
            toastTitle = 'Viático Pagado';
            break;
      }
      toast({ title: toastTitle, description: `La solicitud ha sido actualizada a: ${statusToUpdate}.` });
      if (onActionSuccess) onActionSuccess();
    } else {
      toast({ title: "Error", description: result.error || "No se pudo actualizar el estado.", variant: "destructive" });
    }

    setIsLoading(false);
    setIsDialogOpen(false);
    setIsConfirmOpen(false);
  };

  const handleInitialConfirm = () => {
    if (dialogType === 'reject' || dialogType === 'cancel') {
        if (!reason.trim()) {
            toast({ title: "Motivo Requerido", description: "Por favor, especifique el motivo.", variant: "destructive" });
            return;
        }
    }
     if (dialogType === 'approve') {
        const firma = getValues('firmaAutorizaFirma');
        if (!firma) {
            toast({ title: "Firma Requerida", description: "La firma es obligatoria para aprobar.", variant: "destructive" });
            return;
        }
     }
    setIsDialogOpen(false);
    setIsConfirmOpen(true);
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
    <FormProvider {...form}>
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
         {(currentStatus === 'Aprobado por Gerencia' || currentStatus === 'Programado') && userRoles.includes('financiero') && (
            <Button onClick={() => openDialog('pay')} disabled={isLoading}>
                <Banknote className="mr-2 h-4 w-4"/> Marcar como Pagado
            </Button>
        )}
      </div>
      <AlertDialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <AlertDialogContent className="max-w-md p-0 overflow-hidden">
                {dialogType === 'approve' && (
                  <>
                    <AlertDialogHeader className="bg-primary text-primary-foreground p-6 rounded-t-lg">
                        <AlertDialogTitle>Aprobar Solicitud</AlertDialogTitle>
                        <AlertDialogDescription className="text-primary-foreground/90">Confirma tu nombre y agrega tu firma para autorizar este viático.</AlertDialogDescription>
                    </AlertDialogHeader>
                    <div className="p-6">
                      <SignatureField
                        label=""
                        nameFieldName="firmaAutorizaNombre"
                        signatureFieldName="firmaAutorizaFirma"
                        control={control}
                        isRequired={true}
                      />
                    </div>
                  </>
                )}
                {(dialogType === 'reject' || dialogType === 'cancel') && (
                  <>
                    <AlertDialogHeader className="p-6">
                        <AlertDialogTitle>Confirmar {dialogType === 'reject' ? 'Rechazo' : 'Anulación'}</AlertDialogTitle>
                        <AlertDialogDescription>Por favor, especifica el motivo.</AlertDialogDescription>
                    </AlertDialogHeader>
                    <div className="px-6 pb-6 space-y-2">
                        <Label htmlFor="reason-text">Motivo</Label>
                        <Textarea id="reason-text" value={reason} onChange={(e) => setReason(e.target.value)} />
                    </div>
                  </>
                )}
                 {dialogType === 'pay' && (
                    <AlertDialogHeader className="p-6">
                        <AlertDialogTitle>Confirmar Pago</AlertDialogTitle>
                        <AlertDialogDescription>¿Estás seguro de que deseas marcar esta solicitud como pagada? Esta acción es irreversible.</AlertDialogDescription>
                    </AlertDialogHeader>
                 )}
              <AlertDialogFooter className="p-6 pt-0 bg-background sm:justify-between">
                  <AlertDialogCancel>Cancelar</AlertDialogCancel>
                  <AlertDialogAction onClick={handleInitialConfirm}>
                      Confirmar
                  </AlertDialogAction>
              </AlertDialogFooter>
          </AlertDialogContent>
      </AlertDialog>
      
      <AlertDialog open={isConfirmOpen} onOpenChange={setIsConfirmOpen}>
        <AlertDialogContent>
            <AlertDialogHeader>
                <AlertDialogTitle>¿Estás realmente seguro?</AlertDialogTitle>
                <AlertDialogDescription>
                    Esta acción cambiará el estado de la solicitud de viático.
                </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
                <AlertDialogCancel onClick={() => setIsDialogOpen(true)}>Volver</AlertDialogCancel>
                <AlertDialogAction onClick={handleAction} disabled={isLoading}>
                    {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin"/>}
                    Sí, confirmar acción
                </AlertDialogAction>
            </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </FormProvider>
  );
}
