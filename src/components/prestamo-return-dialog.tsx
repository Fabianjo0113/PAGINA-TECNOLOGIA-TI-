
"use client";

import { useState, useRef } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { updatePrestamoStatus } from '@/lib/actions';
import { type PrestamoEquipoData } from '@/lib/schema';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import SignatureCanvas, { type SignatureCanvasRef } from '@/components/signature-canvas';
import { useToast } from '@/hooks/use-toast';
import { Loader2, Save, Upload, Trash2, Pencil } from 'lucide-react';
import Image from 'next/image';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';

interface PrestamoReturnDialogProps {
    isOpen: boolean;
    onClose: () => void;
    onReturnSuccess: () => void;
    prestamo: PrestamoEquipoData & { id: string };
}

const returnSchema = z.object({
    observacionesDevolucion: z.string().optional(),
    recibidoPorNombre: z.string().min(1, "El nombre de quien recibe es requerido."),
    recibidoPorFirma: z.string().min(1, "La firma es requerida."),
});

type ReturnFormData = z.infer<typeof returnSchema>;

export function PrestamoReturnDialog({ isOpen, onClose, onReturnSuccess, prestamo }: PrestamoReturnDialogProps) {
    const [isLoading, setIsLoading] = useState(false);
    const { toast } = useToast();
    const signatureCanvasRef = useRef<SignatureCanvasRef>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [signatureMethod, setSignatureMethod] = useState<'draw' | 'upload'>('draw');
    const [uploadedSignature, setUploadedSignature] = useState<string | null>(null);

    const form = useForm<ReturnFormData>({
        resolver: zodResolver(returnSchema),
        defaultValues: {
            observacionesDevolucion: '',
            recibidoPorNombre: '',
            recibidoPorFirma: '',
        }
    });

    const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file) {
          const reader = new FileReader();
          reader.onloadend = () => {
            const result = reader.result as string;
            setUploadedSignature(result);
            form.setValue('recibidoPorFirma', result);
          };
          reader.readAsDataURL(file);
        }
      };

    const handleConfirmReturn = async (data: ReturnFormData) => {
        let firmaFinal = '';
        if (signatureMethod === 'draw') {
            firmaFinal = signatureCanvasRef.current?.toDataURL() || '';
        } else {
            firmaFinal = uploadedSignature || '';
        }

        if (!firmaFinal) {
            toast({ title: "Firma Requerida", description: "Por favor, proporciona una firma.", variant: "destructive" });
            return;
        }
        form.setValue('recibidoPorFirma', firmaFinal);

        // Re-validate before submitting
        const validationResult = await form.trigger();
        if (!validationResult) {
            return;
        }

        setIsLoading(true);
        const result = await updatePrestamoStatus(prestamo.id, 'Devuelto', {
            observacionesDevolucion: data.observacionesDevolucion,
            recibidoPorNombre: data.recibidoPorNombre,
            recibidoPorFirma: firmaFinal,
            fechaDevolucion: new Date(),
        });
        setIsLoading(false);

        if (result.success) {
            toast({ title: "Devolución Registrada", description: "El equipo ha sido marcado como devuelto." });
            onReturnSuccess();
        } else {
            toast({ title: "Error", description: result.error || "No se pudo registrar la devolución.", variant: "destructive" });
        }
    };

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Registrar Devolución de Equipo</DialogTitle>
                    <DialogDescription>
                        Confirma la devolución para el préstamo #{prestamo.consecutivo} del equipo {prestamo.equipoEntregadoSerial}.
                    </DialogDescription>
                </DialogHeader>
                <form onSubmit={form.handleSubmit(handleConfirmReturn)} className="space-y-4 py-4">
                    <div className="space-y-2">
                        <Label htmlFor="observacionesDevolucion">Observaciones de Devolución (Opcional)</Label>
                        <Textarea id="observacionesDevolucion" {...form.register('observacionesDevolucion')} placeholder="Ej: El equipo presenta un rayón en la tapa." />
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="recibidoPorNombre">Nombre de quien recibe</Label>
                        <Input id="recibidoPorNombre" {...form.register('recibidoPorNombre')} />
                        {form.formState.errors.recibidoPorNombre && <p className="text-sm text-destructive">{form.formState.errors.recibidoPorNombre.message}</p>}
                    </div>
                     <div className="space-y-2">
                         <Label>Firma de quien recibe</Label>
                         <Tabs defaultValue="draw" onValueChange={(v) => setSignatureMethod(v as any)} className="w-full">
                            <TabsList className="grid w-full grid-cols-2 h-9">
                              <TabsTrigger value="draw" className="text-xs px-2">Dibujar Firma</TabsTrigger>
                              <TabsTrigger value="upload" className="text-xs px-2">Subir Firma</TabsTrigger>
                            </TabsList>
                            <TabsContent value="draw">
                               <div className="bg-muted border rounded-md p-1 mt-1">
                                  <SignatureCanvas ref={signatureCanvasRef} className="w-full h-[150px] bg-white rounded-md" />
                               </div>
                               <Button type="button" variant="ghost" size="sm" onClick={() => signatureCanvasRef.current?.clear()} className="mt-1">Limpiar</Button>
                            </TabsContent>
                             <TabsContent value="upload">
                                <div className="bg-muted border rounded-md p-1 mt-1 flex items-center justify-center h-[158px]">
                                  {uploadedSignature ? (
                                    <div className="relative">
                                      <Image src={uploadedSignature} alt="Firma cargada" width={200} height={100} className="object-contain" />
                                      <Button variant="destructive" size="icon" className="absolute -top-2 -right-2 h-6 w-6 rounded-full" onClick={() => {setUploadedSignature(null); form.setValue('recibidoPorFirma', '');}}><Trash2 className="h-3 w-3"/></Button>
                                    </div>
                                  ) : (
                                    <Button type="button" variant="outline" onClick={() => fileInputRef.current?.click()} className="h-full">
                                      <Upload className="mr-2 h-4 w-4" />Subir imagen
                                    </Button>
                                  )}
                                  <input type="file" ref={fileInputRef} onChange={handleFileChange} accept="image/png, image/jpeg" className="hidden"/>
                                </div>
                              </TabsContent>
                         </Tabs>
                         {form.formState.errors.recibidoPorFirma && <p className="text-sm text-destructive">{form.formState.errors.recibidoPorFirma.message}</p>}
                    </div>

                    <DialogFooter>
                        <Button type="button" variant="ghost" onClick={onClose}>Cancelar</Button>
                        <Button type="submit" disabled={isLoading}>
                            {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                            Confirmar Devolución
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
