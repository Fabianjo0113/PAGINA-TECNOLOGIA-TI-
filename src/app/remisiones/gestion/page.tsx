
"use client";

import React, { useEffect, useMemo, useState, useRef } from 'react';
import { getRemisiones, updateRemision } from '@/lib/actions';
import type { RemisionData } from '@/lib/schema';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { Wrench, Package, Loader2, User, Clock, Truck, MapPin, Save } from 'lucide-react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Input } from '@/components/ui/input';
import { useToast } from "@/hooks/use-toast";
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Textarea } from '@/components/ui/textarea';
import { SignatureField } from '@/components/signature-field';


const statusColors: { [key in NonNullable<RemisionData['estado']>]: string } = {
  Pendiente: 'bg-yellow-100 text-yellow-800 border-yellow-300',
  Recibido: 'bg-green-100 text-green-800 border-green-300',
};

const receptionSchema = z.object({
  recibeNombre: z.string().min(1, "El nombre es requerido."),
  recibeCC: z.string().min(1, "La cédula es requerida."),
  observaciones: z.string().optional(),
  recibeFirma: z.string().min(1, "La firma es requerida."),
});
type ReceptionFormData = z.infer<typeof receptionSchema>;

// New component for the dialog content
function ConfirmReceptionDialog({
  remision,
  isOpen,
  onClose,
  onSuccess,
}: {
  remision: RemisionData & { id: string };
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}) {
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();
  const form = useForm<ReceptionFormData>({
    resolver: zodResolver(receptionSchema),
    defaultValues: {
      recibeNombre: '',
      recibeCC: '',
      observaciones: '',
      recibeFirma: '',
    },
  });

  const handleConfirm = async (data: ReceptionFormData) => {
    setIsLoading(true);
    const result = await updateRemision(remision.id, {
      estado: 'Recibido',
      recibeNombre: data.recibeNombre,
      recibeCC: data.recibeCC,
      recibeFirma: data.recibeFirma,
      observaciones: `${remision.observaciones || ''}\nObservaciones de recepción: ${data.observaciones || 'Sin observaciones.'}`.trim(),
    });
    setIsLoading(false);

    if (result.success) {
      toast({
        title: "Recepción Confirmada",
        description: `La remisión ha sido marcada como 'Recibido'.`,
      });
      onSuccess();
      onClose(); // Close dialog on success
    } else {
      toast({
        title: "Error al Actualizar",
        description: result.error || "No se pudo actualizar el estado de la remisión.",
        variant: "destructive",
      });
    }
  };
  
  useEffect(() => {
    // Reset form when dialog opens/closes or remision changes
    form.reset({
      recibeNombre: '',
      recibeCC: '',
      observaciones: '',
      recibeFirma: '',
    });
  }, [isOpen, remision, form]);


  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Confirmar Recepción</DialogTitle>
          <DialogDescription>
            Por favor, complete los datos de la persona que recibe para confirmar la entrega de la remisión #{remision.consecutivo}.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleConfirm)} className="space-y-4">
            <FormField control={form.control} name="recibeNombre" render={({ field }) => (
              <FormItem>
                <FormLabel>Nombre de quien recibe</FormLabel>
                <FormControl><Input {...field} /></FormControl>
                <FormMessage />
              </FormItem>
            )} />
            <FormField control={form.control} name="recibeCC" render={({ field }) => (
              <FormItem>
                <FormLabel>Cédula de quien recibe</FormLabel>
                <FormControl><Input {...field} /></FormControl>
                <FormMessage />
              </FormItem>
            )} />
            <FormField control={form.control} name="observaciones" render={({ field }) => (
              <FormItem>
                <FormLabel>Observaciones (Opcional)</FormLabel>
                <FormControl><Textarea {...field} placeholder="Ej: El paquete llegó en buen estado."/></FormControl>
                <FormMessage />
              </FormItem>
            )} />
            <FormField control={form.control} name="recibeFirma" render={({ field }) => (
              <FormItem>
                <SignatureField
                  label="Firma de quien recibe"
                  nameField={null}
                  signatureFieldName="recibeFirma"
                  isReadOnly={false}
                  isRequired
                />
                <FormMessage />
              </FormItem>
            )} />
            <DialogFooter>
              <Button type="button" variant="outline" onClick={onClose}>Cancelar</Button>
              <Button type="submit" disabled={isLoading}>
                {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Confirmar Recepción
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}


export default function GestionRemisionesPage() {
    const [remisiones, setRemisiones] = useState<(RemisionData & { id: string })[]>([]);
    const [loading, setLoading] = useState(true);
    const [selectedRemision, setSelectedRemision] = useState<(RemisionData & { id: string }) | null>(null);

    const fetchRemisiones = async () => {
        setLoading(true);
        const data = await getRemisiones();
        const pendingRemisiones = data.filter(r => r.estado === 'Pendiente');
        setRemisiones(pendingRemisiones);
        setLoading(false);
    }

    useEffect(() => {
        fetchRemisiones();
    }, []);

    const handleActionSuccess = () => {
      fetchRemisiones();
    };

    if (loading) {
        return (
            <div className="flex justify-center items-center h-64">
              <Loader2 className="h-8 w-8 animate-spin" />
          </div>
        );
    }

    return (
        <div className="w-full">
            <Card>
                <CardHeader>
                    <CardTitle>Gestión de Remisiones Pendientes</CardTitle>
                    <CardDescription>Confirma la recepción de las remisiones pendientes.</CardDescription>
                </CardHeader>
                <CardContent>
                    {remisiones.length === 0 ? (
                        <div className="text-center py-10">
                            <Package className="mx-auto h-12 w-12 text-muted-foreground" />
                            <p className="mt-4 text-muted-foreground">¡Todo al día! No hay remisiones pendientes.</p>
                        </div>
                    ) : (
                       <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                           {remisiones.map((remision) => (
                               <Card key={remision.id || remision.consecutivo} className="flex flex-col overflow-hidden shadow-sm hover:shadow-md transition-shadow">
                                   <CardContent className="p-4 flex-grow space-y-2">
                                        <div className="flex justify-between items-start">
                                            <p className="font-bold text-gray-800">{remision.consecutivo}</p>
                                            <Badge variant="outline" className={cn(statusColors[remision.estado || 'Pendiente'])}>
                                                {remision.estado}
                                            </Badge>
                                       </div>
                                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                            <User className="h-4 w-4 shrink-0" />
                                            <span className="font-medium truncate">{remision.entregaNombre || 'N/A'}</span>
                                        </div>
                                         <div className="flex items-start gap-2 text-xs text-muted-foreground">
                                            <MapPin className="h-4 w-4 shrink-0 mt-0.5" />
                                            <span className="truncate">{remision.origen} → {remision.destino}</span>
                                        </div>
                                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                           <Clock className="h-4 w-4 shrink-0" />
                                           <span>
                                                {remision.fechaSolicitud ? format(new Date(remision.fechaSolicitud), 'dd MMM, yyyy', { locale: es }) : 'N/A'}
                                           </span>
                                        </div>
                                   </CardContent>
                                   <div className="p-2 bg-primary">
                                        <Button size="sm" className="w-full bg-transparent hover:bg-primary/80 text-white shadow-none" onClick={() => setSelectedRemision(remision)}>
                                               <Wrench className="mr-2 h-4 w-4" />
                                               Gestionar
                                        </Button>
                                   </div>
                               </Card>
                           ))}
                       </div>
                    )}
                </CardContent>
            </Card>

            {selectedRemision && (
              <ConfirmReceptionDialog
                isOpen={!!selectedRemision}
                onClose={() => setSelectedRemision(null)}
                onSuccess={handleActionSuccess}
                remision={selectedRemision}
              />
            )}
        </div>
    );
}
