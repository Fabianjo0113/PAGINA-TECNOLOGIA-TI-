
"use client";

import { useState, useEffect } from 'react';
import { getInventarioEquipo, updateInventarioEquipo } from '@/app/actions';
import { InventarioEquipoForm } from '@/components/inventario-equipo-form';
import type { InventarioEquipoData } from '@/lib/schema';
import { useToast } from "@/hooks/use-toast";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from '@/components/ui/button';
import { Loader2, Save } from 'lucide-react';

interface InventarioDetailModalProps {
  inventoryId: string | null;
  isOpen: boolean;
  onClose: () => void;
  onSave: () => void;
}

export function InventarioDetailModal({ inventoryId, isOpen, onClose, onSave }: InventarioDetailModalProps) {
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [itemData, setItemData] = useState<InventarioEquipoData | null>(null);

  useEffect(() => {
    async function fetchItem() {
      if (inventoryId) {
        setIsLoading(true);
        const item = await getInventarioEquipo(inventoryId);
        setItemData(item);
        setIsLoading(false);
      }
    }
    if (isOpen) {
      fetchItem();
    }
  }, [inventoryId, isOpen]);
  
  const handleSave = async (data: InventarioEquipoData) => {
      if (!inventoryId) return;
      setIsSaving(true);
      const result = await updateInventarioEquipo(inventoryId, data);
      setIsSaving(false);
      if (result.success) {
        toast({ title: "Equipo Actualizado", description: "Los cambios se han guardado correctamente." });
        onSave();
      } else {
        toast({ title: "Error", description: result.error || "No se pudo actualizar el equipo.", variant: "destructive" });
      }
  };


  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle>Detalle del Equipo</DialogTitle>
          <DialogDescription>
            Visualiza y edita la información del equipo de inventario.
          </DialogDescription>
        </DialogHeader>
        <div className="flex-grow overflow-y-auto pr-6 -mr-6">
            {isLoading ? (
                <div className="flex justify-center items-center h-full">
                    <Loader2 className="h-8 w-8 animate-spin text-primary" />
                </div>
            ) : itemData ? (
                 <InventarioEquipoForm 
                    initialData={itemData} 
                    onSubmit={handleSave} 
                    isLoading={isSaving}
                    isEditing={true}
                 />
            ) : (
                <div className="text-center text-muted-foreground p-8">No se pudo cargar la información del equipo.</div>
            )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
