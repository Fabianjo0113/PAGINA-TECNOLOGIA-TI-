
"use client";

import { useState } from 'react';
import { updateOrderStatus } from '@/app/actions';
import type { OrderData } from '@/lib/schema';
import { Button } from '@/components/ui/button';
import { useToast } from "@/hooks/use-toast";
import { Loader2, ArrowRight } from 'lucide-react';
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

const statusTransitions: Record<string, { next: OrderData['status'], label: string }[]> = {
  pending: [{ next: 'processing', label: 'Marcar como Procesando' }],
  processing: [{ next: 'shipped', label: 'Marcar como Despachado' }],
  shipped: [{ next: 'delivered', label: 'Marcar como Entregado' }],
  delivered: [],
  cancelled: [],
};

const allStatuses: OrderData['status'][] = ['pending', 'processing', 'shipped', 'delivered', 'cancelled'];

export function OrderStatusActions({ orderId, currentStatus }: OrderStatusActionsProps) {
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  const handleStatusChange = async (newStatus: OrderData['status']) => {
    if (newStatus === currentStatus) return;

    setIsLoading(true);
    const result = await updateOrderStatus(orderId, newStatus);
    setIsLoading(false);

    if (result.success) {
      toast({
        title: "Estado Actualizado",
        description: `El pedido ahora está en estado: ${newStatus}.`,
      });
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
              <SelectItem key={status} value={status} className="capitalize">{status}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        {isLoading && <Loader2 className="h-5 w-5 animate-spin" />}
    </div>
  );
}
