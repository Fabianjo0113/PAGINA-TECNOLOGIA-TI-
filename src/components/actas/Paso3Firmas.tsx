
"use client";
import React, { useRef, useState } from 'react';
import { useActa } from '@/store/actaStore';
import SignaturePad from '@/components/shared/SignaturePad';
import { subirFirmaPng } from '@/lib/actions/common';
import { Card, CardHeader, CardTitle, CardContent } from '../ui/card';
import { Textarea } from '../ui/textarea';
import { Checkbox } from '../ui/checkbox';
import { Label } from '../ui/label';
import { Input } from '../ui/input';
import { Button } from '../ui/button';
import { useToast } from '@/hooks/use-toast';
import { saveEntregaRetiroActa } from '@/lib/actions/actas-entrega-retiro';
import { Loader2 } from 'lucide-react';
import { useForm, FormProvider } from 'react-hook-form';
import { BotonSubirHTML } from '../BotonSubirHTML';
import CalendarioFluentCO from "@/components/ui/CalendarioFluentCO";

export default function Paso3Firmas(){
  const { data, patch, setEstado, actaId } = useActa();
  const { toast } = useToast();
  const [isFinalizing, setIsFinalizing] = useState(false);
  const form = useForm(); // Dummy form for provider

  function toggleSoft(s:string){
    const set = new Set([...(data.softwareInstalado||[])])
    set.has(s) ? set.delete(s) : set.add(s)
    patch({ softwareInstalado:[...set] })
  }

  async function onSaveSignature(quien:'soporte'|'colaborador'|'soporteOrigen'|'soporteDestino'|'nuevoResponsable', dataUrl:string){
    if (!actaId) {
        toast({ title: "Guardar Borrador Primero", description: "Es necesario guardar un borrador del acta antes de poder adjuntar las firmas.", variant: 'default' });
        return;
    }
    toast({ title: "Subiendo firma...", description: `Guardando firma para ${quien}.`});
    try {
        const url = await subirFirmaPng(actaId, quien, dataUrl);
        const firmas = { ...(data.firmas || {}) } as any;
        const keyMap = {
            'soporte': 'soporteURL',
            'colaborador': 'colaboradorURL',
            'soporteOrigen': 'soporteOrigenURL',
            'soporteDestino': 'soporteDestinoURL',
            'nuevoResponsable': 'nuevoResponsableURL'
        };
        firmas[keyMap[quien]] = url;
        patch({ firmas });
        toast({ title: "Firma Guardada", description: "La firma se ha subido y asociado al acta." });
    } catch (error: any) {
        toast({ title: "Error al subir firma", description: error.message, variant: 'destructive' });
    }
  }

  async function handleFinalize() {
    setIsFinalizing(true);
    try {
        setEstado('FIRMADA');
        const result = await saveEntregaRetiroActa(data as any); // The store data is already updated, just save it.
        if (result.id) {
             setEstado('CERRADA');
             toast({ title: "Acta Finalizada y Cerrada", description: `El acta ${result.consecutivoPlaceholder} ha sido guardada.` });
             // Optionally, redirect or update UI further
        } else {
            throw new Error(result.error || 'Error desconocido al finalizar el acta.');
        }
    } catch (e: any) {
      setEstado('EN_FIRMA');
      toast({ title: "Error", description: `No se pudo finalizar el acta: ${e.message}`, variant: 'destructive' });
    } finally {
      setIsFinalizing(false);
    }
  }

  return (
    <FormProvider {...form}>
      <div className="space-y-4">
        <Card>
          <CardHeader><CardTitle className="text-base">Observaciones</CardTitle></CardHeader>
          <CardContent>
            <Textarea value={data.observaciones||''} onChange={e=>patch({ observaciones:e.target.value })} placeholder="Condiciones, novedades, etc."/>
          </CardContent>
        </Card>

        {data.tipo!=='RETIRO' ? (
          <Card>
            <CardHeader><CardTitle className="text-base">Software instalado</CardTitle></CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-2 mb-2">
                {['Microsoft 365','Cisco AnyConnect 5.x','Google Chrome','Zoom','Adobe Reader', 'Teams', 'Power BI', 'AnyDesk'].map(x=>(
                  <div key={x} className="flex items-center space-x-2">
                    <Checkbox id={`sw-${x}`} checked={(data.softwareInstalado||[]).includes(x)} onCheckedChange={()=>toggleSoft(x)}/> 
                    <Label htmlFor={`sw-${x}`} className="text-xs">{x}</Label>
                  </div>
                ))}
              </div>
              <Textarea readOnly value={(data.softwareInstalado||[]).join(', ')} className="mt-2 bg-muted"/>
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

        {data.tipo === 'RETIRO' && (
          <Card>
            <CardHeader>
                <CardTitle className="text-base">Depreciación</CardTitle>
                <p className="text-xs text-muted-foreground">Vida útil 5 años. &lt;1 año: 100%. &gt;1 año: Valor equipo – ((Tiempo uso/Vida útil) * Valor equipo)</p>
            </CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-4 gap-3">
              <div><Label>Valor equipo ($)</Label><Input type="number" value={String(data.valorEquipo||'')} onChange={e=>patch({ valorEquipo:Number(e.target.value||0) })}/></div>
              <div><Label>Fecha de compra</Label><Input type="date" value={data.depreciacion?.fechaCompra||''} onChange={e=>patch({ depreciacion:{ ...(data.depreciacion||{}), fechaCompra:e.target.value } })}/></div>
              <div><Label>Años de uso</Label><Input type="number" step="0.1" value={String(data.depreciacion?.aniosUso||'')} onChange={e=>patch({ depreciacion:{ ...(data.depreciacion||{}), aniosUso:Number(e.target.value||0) } })}/></div>
              <div><Label>Resultado</Label><Input disabled placeholder="Se calcula al cerrar"/></div>
            </CardContent>
          </Card>
        )}

        <Card>
          <CardHeader><CardTitle className="text-base">Firmas y Fechas</CardTitle></CardHeader>
          <CardContent>
              {data.tipo === 'REUBICACION' ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  <div><Label className="block text-center font-semibold mb-2">Soporte Origen</Label><SignaturePad onSave={(d) => onSaveSignature('soporteOrigen', d)} /></div>
                  <div><Label className="block text-center font-semibold mb-2">Soporte Destino</Label><SignaturePad onSave={(d) => onSaveSignature('soporteDestino', d)} /></div>
                  <div><Label className="block text-center font-semibold mb-2">Nuevo Responsable</Label><SignaturePad onSave={(d) => onSaveSignature('nuevoResponsable', d)} /></div>
                </div>
              ) : (
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div><Label className="block text-center font-semibold mb-2">Soporte</Label><SignaturePad onSave={(d) => onSaveSignature('soporte', d)} /></div>
                    <div><Label className="block text-center font-semibold mb-2">Colaborador</Label><SignaturePad onSave={(d) => onSaveSignature('colaborador', d)} /></div>
                </div>
              )}
               <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
                  <div className="border rounded-lg">
                      <div className="px-3 py-2 border-b border-dashed border-slate-200">
                          <b>Fecha de entrega</b>
                      </div>
                      <div className="p-3">
                          <CalendarioFluentCO
                              value={data.firmas?.fechaEntrega ? new Date(data.firmas.fechaEntrega) : null}
                              onChange={(d) => patch({ firmas: { ...data.firmas, fechaEntrega: d ?? undefined } })}
                              placeholder="Selecciona fecha de entrega"
                          />
                      </div>
                  </div>
                  <div className="border rounded-lg">
                      <div className="px-3 py-2 border-b border-dashed border-slate-200">
                          <b>Fecha de firma</b>
                      </div>
                      <div className="p-3">
                           <CalendarioFluentCO
                              value={data.firmas?.fechaFirma ? new Date(data.firmas.fechaFirma) : null}
                              onChange={(d) => patch({ firmas: { ...data.firmas, fechaFirma: d ?? undefined } })}
                              placeholder="Selecciona fecha de firma"
                          />
                      </div>
                  </div>
              </div>
          </CardContent>
        </Card>
        
        <div className="flex justify-between items-center mt-4">
            <BotonSubirHTML />
            <Button onClick={handleFinalize} disabled={isFinalizing}>
                {isFinalizing && <Loader2 className="mr-2 h-4 w-4 animate-spin"/>}
                Finalizar y Generar PDF
            </Button>
        </div>
      </div>
    </FormProvider>
  );
}
