
"use client";

import { useState } from 'react';
import { deleteInventarioEquipo } from '@/lib/actions';
import { useToast } from "@/hooks/use-toast";
import { Button } from '@/components/ui/button';
import { Trash2, Loader2 } from 'lucide-react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { useRouter } from 'next/navigation';

interface DeleteInventarioButtonProps {
  equipoId: string;
  equipoName: string;
}

export function DeleteInventarioButton({ equipoId, equipoName }: DeleteInventarioButtonProps) {
  const { toast } = useToast();
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);

  const handleDelete = async () => {
    setIsLoading(true);
    const result = await deleteInventarioEquipo(equipoId);
    setIsLoading(false);

    if (result.success) {
      toast({
        title: "Equipo Eliminado",
        description: `El equipo "${equipoName}" ha sido eliminado.`,
      });
      setIsOpen(false);
      // Re-trigger data fetch on parent page by refreshing
      router.refresh();
    } else {
      toast({
        title: "Error al Eliminar",
        description: result.error || "No se pudo eliminar el equipo.",
        variant: "destructive",
      });
    }
  };

  return (
    <AlertDialog open={isOpen} onOpenChange={setIsOpen}>
      <AlertDialogTrigger asChild>
        <Button variant="destructive" size="icon" disabled={isLoading}>
          {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>¿Estás seguro?</AlertDialogTitle>
          <AlertDialogDescription>
            Esta acción no se puede deshacer. Esto eliminará permanentemente el equipo
            <span className="font-bold"> {equipoName}</span> de la base de datos.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancelar</AlertDialogCancel>
          <AlertDialogAction onClick={handleDelete} className="bg-destructive hover:bg-destructive/90">
            {isLoading ? 'Eliminando...' : 'Sí, eliminar'}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
