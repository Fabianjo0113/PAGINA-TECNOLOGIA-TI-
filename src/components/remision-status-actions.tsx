
"use client";

import { useState } from 'react';
import { updateRemision } from '@/app/actions';
import type { RemisionData } from '@/lib/schema';
import { Button } from '@/components/ui/button';
import { useToast } from "@/hooks/use-toast";
import { Loader2 } from 'lucide-react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';


interface RemisionStatusActionsProps {
  remisionId: string;
  currentStatus: NonNullable<RemisionData['estado']>;
}

const allStatuses: NonNullable<RemisionData['status']>[] = ['Pendiente', 'Recibido'];

export function RemisionStatusActions({ remisionId, currentStatus }: RemisionStatusActionsProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [selectedStatus, setSelectedStatus] = useState<NonNullable<RemisionData['status']>>(currentStatus);
  const { toast } = useToast();

  const handleStatusChange = async () => {
    if (selectedStatus === currentStatus) return;

    setIsLoading(true);
    const result = await updateRemision(remisionId, { estado: selectedStatus });
    setIsLoading(false);

    if (result.success) {
      toast({
        title: "Estado Actualizado",
        description: `La remisión ahora está en estado: ${selectedStatus}.`,
      });
    } else {
      toast({
        title: "Error al Actualizar",
        description: result.error || "No se pudo actualizar el estado de la remisión.",
        variant: "destructive",
      });
      // Revert UI on failure
      setSelectedStatus(currentStatus);
    }
  };

  return (
    <Card className="mb-6">
        <CardHeader>
            <CardTitle>Gestión de Remisión</CardTitle>
            <CardDescription>Actualiza el estado de la remisión una vez que los elementos hayan sido recibidos.</CardDescription>
        </CardHeader>
        <CardContent>
            <div className="flex items-center gap-4">
                <p className="text-sm font-medium">Cambiar estado:</p>
                <Select 
                  onValueChange={(value: NonNullable<RemisionData['status']>) => setSelectedStatus(value)} 
                  value={selectedStatus}
                  disabled={isLoading || currentStatus === 'Recibido'}
                >
                    <SelectTrigger className="w-[180px]">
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
                 <Button onClick={handleStatusChange} disabled={isLoading || selectedStatus === currentStatus || currentStatus === 'Recibido'}>
                    {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Actualizar Estado
                </Button>
            </div>
        </CardContent>
    </Card>
  );
}
