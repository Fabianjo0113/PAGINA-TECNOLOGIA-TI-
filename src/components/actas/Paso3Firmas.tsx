"use client";
import React, { useRef } from 'react';
import { useActa } from '@/store/actaStore';
import SignatureCanvas from '@/components/signature-canvas';
import { subirFirmaPng } from '@/lib/actions/common';
import { Card, CardHeader, CardTitle, CardContent } from '../ui/card';
import { Textarea } from '../ui/textarea';
import { Checkbox } from '../ui/checkbox';
import { Label } from '../ui/label';
import { Input } from '../ui/input';
import { Button } from '../ui/button';
import { useToast } from '@/hooks/use-toast';
import { saveEntregaRetiroActa } from '@/lib/actions/actas-entrega-retiro';
import { SignatureField } from '../signature-field';
import { useForm, FormProvider } from 'react-hook-form';


function SignaturePad({ onSave }: { onSave: (dataUrl: string) => void }) {
    const ref = useRef<any>(null);
    return (
      <div className="space-y-2">
        <div className="h-36 border border-dashed rounded-xl overflow-hidden bg-white">
          <SignatureCanvas ref={ref} className="w-full h-full" />
        </div>
        <div className="flex gap-2">
          <Button type="button" variant="outline" size="sm" onClick={() => ref.current?.clear()}>Limpiar</Button>
          <Button type="button" size="sm" onClick={() => { if (ref.current && !ref.current.isEmpty()) onSave(ref.current.toDataURL('image/png')); }}>
            Guardar Firma
          </Button>
        </div>
      </div>
    );
}


export default function Paso3Firmas(){
  const { data, patch, setEstado, actaId } = useActa()
  const { toast } = useToast();

  async function onSave(quien: 'soporte' | 'colaborador' | 'soporteOrigen' | 'soporteDestino' | 'nuevoResponsable', dataUrl: string) {
    if (!actaId) {
        toast({ title: "Guardar Borrador", description: "Guarda un borrador primero para poder adjuntar firmas.", variant: 'default' });
        return;
    }
    try {
        const url = await subirFirmaPng(actaId, quien, dataUrl);
        const firmas = { ...(data.firmas || {}) } as any;
        firmas[`${quien}URL`] = url;
        patch({ firmas });
        toast({ title: "Firma Guardada", description: "La firma se ha subido correctamente." });
    } catch (error: any) {
        toast({ title: "Error al subir firma", description: error.message, variant: 'destructive' });
    }
  }

  async function handleFinalize() {
    try {
        setEstado('FIRMADA');
        // This would be replaced with the actual finalization logic
        // For now, it simulates saving and getting a PDF URL
        const result = await saveEntregaRetiroActa(data as any);
        if (result.id) {
             setEstado('CERRADA');
             toast({ title: "Acta Finalizada y Cerrada", description: `El acta ${result.consecutivoPlaceholder} ha sido guardada.` });
        } else {
            throw new Error(result.error || 'Error desconocido al finalizar');
        }
    } catch (e: any) {
      setEstado('EN_FIRMA');
      toast({ title: "Error", description: `No se pudo finalizar el acta: ${e.message}`, variant: 'destructive' });
    }
  }
  
  const form = useForm(); // Dummy form for provider

  return (
    <FormProvider {...form}>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card>
          <CardHeader><CardTitle className="text-base">Observaciones</CardTitle></CardHeader>
          <CardContent>
            <Textarea value={data.observacionesActa||''} onChange={e=>patch({ observacionesActa:e.target.value })} placeholder="Condiciones, novedades, etc."/>
          </CardContent>
        </Card>

        {data.tipoActa!=='RETIRO' ? (
          <Card>
            <CardHeader><CardTitle className="text-base">Software instalado</CardTitle></CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-2 mb-2">
                {['Microsoft 365','Cisco AnyConnect 5.x','Google Chrome','Zoom','Adobe Reader'].map(x=>{
                  const selected = new Set(data.softwareInstalado||[])
                  const checked = selected.has(x)
                  return (
                    <div key={x} className="flex items-center space-x-2">
                      <Checkbox id={`sw-${x}`} checked={checked} onCheckedChange={()=>{
                        checked? selected.delete(x) : selected.add(x)
                        patch({ softwareInstalado:[...selected] })
                      }}/> 
                      <Label htmlFor={`sw-${x}`} className="text-xs">{x}</Label>
                    </div>
                  )
                })}
              </div>
              <Textarea readOnly value={(data.softwareInstalado||[]).join(', ')}/>
            </CardContent>
          </Card>
        ):(
          <Card>
            <CardHeader><CardTitle className="text-base">Software instalado (opcional)</CardTitle></CardHeader>
            <CardContent>
                <Textarea value={(data.softwareInstalado||[]).join(', ')} onChange={e=>patch({ softwareInstalado: e.target.value.split(',').map(x=>x.trim()).filter(Boolean) })}/>
            </CardContent>
          </Card>
        )}
      </div>

      {data.tipoActa==='RETIRO' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
          <Card>
            <CardHeader>
                <CardTitle className="text-base">Depreciación</CardTitle>
                <CardDescription className="text-xs">Vida útil 5 años. &lt;1 año: 100%. &gt;1 año: Valor equipo – ((Tiempo uso/Vida útil) * Valor equipo)</CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div><Label>Valor equipo ($)</Label><Input type="number" value={String(data.valorTotalEquipo||'')} onChange={e=>patch({ valorTotalEquipo:Number(e.target.value||0) })}/></div>
              <div><Label>Fecha compra</Label><Input type="date" value={data.retiro?.fechaCompraEquipo||''} onChange={e=>patch({ retiro:{ ...(data.retiro||{}), fechaCompraEquipo:e.target.value } })}/></div>
              <div><Label>Años de uso</Label><Input type="number" step="0.1" value={String(data.retiro?.aniosUsoEquipo||'')} onChange={e=>patch({ retiro:{ ...(data.retiro||{}), aniosUsoEquipo:Number(e.target.value||0) } })}/></div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle className="text-base">Firmas</CardTitle></CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <SignatureField label="Soporte" signatureFieldName="entregadoPorFirma" nameFieldName="entregadoPorNombre" control={form.control} />
              <SignatureField label="Colaborador" signatureFieldName="recibidoPorFirma" nameFieldName="recibidoPorNombre" control={form.control} />
            </CardContent>
          </Card>
        </div>
      ) : data.tipoActa==='REUBICACION' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
          <Card>
            <CardHeader><CardTitle className="text-base">Confirmaciones</CardTitle><CardDescription>Se requieren dos firmas.</CardDescription></CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-3">
               <SignatureField label="Soporte Origen" signatureFieldName="reubicacion.firmaSoporteOrigen" nameFieldName="reubicacion.nombreSoporteOrigen" control={form.control} />
               <SignatureField label="Soporte Destino" signatureFieldName="reubicacion.firmaSoporteDestino" nameFieldName="reubicacion.nombreSoporteDestino" control={form.control} />
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle className="text-base">Firmas adicionales</CardTitle><CardDescription>Si cambia el responsable.</CardDescription></CardHeader>
            <CardContent>
                <SignatureField label="Nuevo responsable" signatureFieldName="reubicacion.firmaNuevoResponsable" nameFieldName="reubicacion.nombreNuevoResponsable" control={form.control} />
            </CardContent>
          </Card>
        </div>
      ) : (
        <Card className="mt-4">
          <CardHeader><CardTitle className="text-base">Firmas</CardTitle></CardHeader>
          <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <SignatureField label="Soporte" signatureFieldName="entregadoPorFirma" nameFieldName="entregadoPorNombre" control={form.control}/>
            <SignatureField label="Colaborador" signatureFieldName="recibidoPorFirma" nameFieldName="recibidoPorNombre" control={form.control}/>
          </CardContent>
        </Card>
      )}

      <div className="flex justify-end mt-4">
        <Button onClick={handleFinalize}>Finalizar y Generar PDF</Button>
      </div>
    </FormProvider>
  )
}
