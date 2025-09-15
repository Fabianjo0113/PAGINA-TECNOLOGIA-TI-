
"use client";

import { useState, useEffect } from 'react';
import { getInventarioEquipo, updateInventarioEquipo } from '@/lib/actions';
import { InventarioEquipoForm } from '@/components/inventario-equipo-form';
import type { InventarioEquipoData } from '@/lib/schema';
import { useToast } from "@/hooks/use-toast";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from '@/components/ui/button';
import { Loader2, Save, ListCollapse } from 'lucide-react';
import { auth } from '@/lib/firebase';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from './ui/scroll-area';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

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
      if (!inventoryId || !auth.currentUser?.email) {
          toast({ title: "Error", description: "No se pudo identificar al usuario.", variant: "destructive" });
          return;
      }
      setIsSaving(true);
      const result = await updateInventarioEquipo(inventoryId, data, auth.currentUser.email);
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
      <DialogContent className="max-w-4xl h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle>Detalle del Equipo</DialogTitle>
          <DialogDescription>
            Visualiza, edita o revisa el historial del equipo de inventario.
          </DialogDescription>
        </DialogHeader>
        <div className="flex-grow overflow-hidden">
            {isLoading ? (
                <div className="flex justify-center items-center h-full">
                    <Loader2 className="h-8 w-8 animate-spin text-primary" />
                </div>
            ) : itemData ? (
                 <Tabs defaultValue="details" className="h-full flex flex-col">
                    <TabsList className="shrink-0">
                      <TabsTrigger value="details">Detalles</TabsTrigger>
                      <TabsTrigger value="history">Historial de Cambios</TabsTrigger>
                    </TabsList>
                    <TabsContent value="details" className="flex-grow overflow-hidden">
                      <ScrollArea className="h-full pr-6">
                        <InventarioEquipoForm 
                          initialData={itemData} 
                          onSubmit={handleSave} 
                          isLoading={isSaving}
                          isEditing={true}
                        />
                      </ScrollArea>
                    </TabsContent>
                    <TabsContent value="history" className="flex-grow overflow-hidden">
                      <ScrollArea className="h-full pr-6">
                        <div className="space-y-4">
                          {(itemData.historial || []).slice().reverse().map((entry, index) => (
                            <div key={index} className="flex gap-4">
                              <div className="flex flex-col items-center">
                                <div className="bg-primary text-primary-foreground rounded-full h-8 w-8 flex items-center justify-center">
                                  <ListCollapse className="h-4 w-4" />
                                </div>
                                {index < (itemData.historial?.length || 0) - 1 && (
                                  <div className="w-px h-full bg-border flex-grow"></div>
                                )}
                              </div>
                              <div>
                                <p className="font-semibold">{entry.descripcion}</p>
                                <p className="text-sm text-muted-foreground">{entry.usuario}</p>
                                <p className="text-xs text-muted-foreground">{format(new Date(entry.fecha), "PPPp", { locale: es })}</p>
                              </div>
                            </div>
                          ))}
                           {(!itemData.historial || itemData.historial.length === 0) && (
                                <p className="text-center text-muted-foreground p-8">No hay historial de cambios para este equipo.</p>
                           )}
                        </div>
                      </ScrollArea>
                    </TabsContent>
                </Tabs>
            ) : (
                <div className="text-center text-muted-foreground p-8">No se pudo cargar la información del equipo.</div>
            )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
