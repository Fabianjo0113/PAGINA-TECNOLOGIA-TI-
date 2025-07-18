
"use client";

import { useState, useEffect } from 'react';
import { updateOrderStatus, getUserProfile } from '@/app/actions';
import type { OrderData } from '@/lib/schema';
import { Button } from '@/components/ui/button';
import { useToast } from "@/hooks/use-toast";
import { Loader2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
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
import { auth } from '@/lib/firebase';
import type { User } from 'firebase/auth';

interface OrderStatusActionsProps {
  orderId: string;
  currentStatus: OrderData['status'];
}

const statusTranslations: Record<OrderData['status'], string> = {
  pending: 'Pendiente',
  processing: 'Procesando',
  shipped: 'Despachado',
  delivered: 'Entregado',
  cancelled: 'Cancelado',
};

const allStatuses: OrderData['status'][] = ['pending', 'processing', 'shipped', 'delivered', 'cancelled'];

export function OrderStatusActions({ orderId, currentStatus }: OrderStatusActionsProps) {
  const [user, setUser] = useState<User | null>(null);
  const [dispatcherProfile, setDispatcherProfile] = useState<{ name: string; cedula: string }>({ name: '', cedula: '' });
  const [isLoading, setIsLoading] = useState(false);
  const [isCancelDialogOpen, setIsCancelDialogOpen] = useState(false);
  const [cancellationReason, setCancellationReason] = useState("");
  const { toast } = useToast();
  const router = useRouter();

  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged(async (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        const profile = await getUserProfile(currentUser.uid);
        setDispatcherProfile({
            name: profile?.displayName || currentUser.displayName || 'N/A',
            cedula: profile?.documentoIdentidad || 'N/A'
        });
      }
    });
    return () => unsubscribe();
  }, []);

  const handleStatusChange = async (newStatus: OrderData['status']) => {
    if (newStatus === currentStatus) return;

    if (newStatus === 'cancelled') {
      setIsCancelDialogOpen(true);
      return;
    }

    setIsLoading(true);
    const result = await updateOrderStatus(orderId, newStatus, dispatcherProfile);
    setIsLoading(false);

    if (result.success) {
      toast({
        title: "Estado Actualizado",
        description: `El pedido ahora está en estado: ${statusTranslations[newStatus]}.`,
      });
       if (result.remisionId) {
        toast({
          title: "Remisión Creada",
          description: "Redirigiendo para editar la remisión...",
        });
        router.push(`/remisiones/${result.remisionId}/edit`);
      }
    } else {
      toast({
        title: "Error al Actualizar",
        description: result.error || "No se pudo actualizar el estado del pedido.",
        variant: "destructive",
      });
    }
  };
  
  const handleConfirmCancellation = async () => {
    setIsLoading(true);
    const result = await updateOrderStatus(orderId, 'cancelled', dispatcherProfile, cancellationReason);
    setIsLoading(false);
    setIsCancelDialogOpen(false);
    setCancellationReason("");

    if (result.success) {
        toast({
            title: "Pedido Cancelado",
            description: "El pedido ha sido marcado como cancelado.",
        });
    } else {
        toast({
            title: "Error al Cancelar",
            description: result.error || "No se pudo cancelar el pedido.",
            variant: "destructive",
        });
    }
  };

  return (
    <>
        <div className="flex items-center gap-4">
            <p className="text-sm font-medium">Cambiar estado:</p>
            <Select 
              onValueChange={(value: OrderData['status']) => handleStatusChange(value)} 
              defaultValue={currentStatus} 
              disabled={isLoading || currentStatus === 'cancelled' || currentStatus === 'delivered'}
            >
                <SelectTrigger className="w-[180px]">
                    <SelectValue placeholder="Seleccionar estado" />
                </SelectTrigger>
                <SelectContent>
                    {allStatuses.map(status => (
                    <SelectItem key={status} value={status}>
                        {statusTranslations[status]}
                    </SelectItem>
                    ))}
                </SelectContent>
            </Select>
            {isLoading && <Loader2 className="h-5 w-5 animate-spin" />}
        </div>

        <AlertDialog open={isCancelDialogOpen} onOpenChange={setIsCancelDialogOpen}>
            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle>¿Confirmar cancelación?</AlertDialogTitle>
                    <AlertDialogDescription>
                        Por favor, ingresa el motivo de la cancelación. Esta acción no se puede deshacer.
                    </AlertDialogDescription>
                </AlertDialogHeader>
                <div className="py-4 space-y-2">
                    <Label htmlFor="cancellation-reason">Motivo de la cancelación</Label>
                    <Textarea
                        id="cancellation-reason"
                        placeholder="Escribe el motivo aquí..."
                        value={cancellationReason}
                        onChange={(e) => setCancellationReason(e.target.value)}
                    />
                </div>
                <AlertDialogFooter>
                    <AlertDialogCancel onClick={() => setCancellationReason("")}>Cancelar</AlertDialogCancel>
                    <AlertDialogAction onClick={handleConfirmCancellation} disabled={!cancellationReason.trim() || isLoading}>
                        {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                        Confirmar Cancelación
                    </AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    </>
  );
}

      