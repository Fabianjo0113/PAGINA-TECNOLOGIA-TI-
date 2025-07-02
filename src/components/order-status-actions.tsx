
"use client";

import { useState } from 'react';
import { updateOrderStatus } from '@/app/actions';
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
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();
  const router = useRouter();

  const handleStatusChange = async (newStatus: OrderData['status']) => {
    if (newStatus === currentStatus) return;

    setIsLoading(true);
    const result = await updateOrderStatus(orderId, newStatus);
    setIsLoading(false);

    if (result.success) {
      toast({
        title: "Estado Actualizado",
        description: `El pedido ahora está en estado: ${statusTranslations[newStatus]}.`,
      });
      if (newStatus === 'shipped') {
        toast({
          title: "Redirigiendo...",
          description: "Preparando para crear la remisión de envío.",
        });
        router.push('/remisiones');
      }
    } else {
      toast({
        title: "Error al Actualizar",
        description: result.error || "No se pudo actualizar el estado del pedido.",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="flex items-center gap-4">
        <p className="text-sm font-medium">Cambiar estado:</p>
        <Select onValueChange={(value: OrderData['status']) => handleStatusChange(value)} defaultValue={currentStatus} disabled={isLoading}>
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
  );
}
