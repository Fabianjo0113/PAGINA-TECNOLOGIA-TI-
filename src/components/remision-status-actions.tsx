
"use client";

import { useState } from 'react';
import { deleteRemision } from '@/lib/actions';
import { Button } from '@/components/ui/button';
import { useToast } from "@/hooks/use-toast";
import { Loader2, Trash2 } from 'lucide-react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

interface RemisionStatusActionsProps {
  remisionId: string;
  onActionSuccess?: () => void;
}

export function RemisionStatusActions({ remisionId, onActionSuccess }: RemisionStatusActionsProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const { toast } = useToast();

  const handleDelete = async () => {
    setIsLoading(true);
    const result = await deleteRemision(remisionId);
    setIsLoading(false);
    setIsDeleteDialogOpen(false);

    if (result.success) {
      toast({ title: "Remisión Eliminada", description: "La remisión ha sido eliminada permanentemente." });
      if (onActionSuccess) onActionSuccess();
    } else {
      toast({ title: "Error al Eliminar", description: result.error || "No se pudo eliminar la remisión.", variant: "destructive" });
    }
  };

  return (
    <>
      <Button variant="destructive" onClick={() => setIsDeleteDialogOpen(true)} disabled={isLoading}>
        <Trash2 className="mr-2 h-4 w-4" />
        Eliminar Remisión
      </Button>

       <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
          <AlertDialogContent>
              <AlertDialogHeader>
                  <AlertDialogTitle>¿Estás seguro de eliminar esta remisión?</AlertDialogTitle>
                  <AlertDialogDescription>
                      Esta acción no se puede deshacer. Se eliminará permanentemente la remisión.
                  </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                  <AlertDialogCancel>Cancelar</AlertDialogCancel>
                  <AlertDialogAction onClick={handleDelete} disabled={isLoading} className="bg-destructive hover:bg-destructive/90">
                      {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                      Eliminar
                  </AlertDialogAction>
              </AlertDialogFooter>
          </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
