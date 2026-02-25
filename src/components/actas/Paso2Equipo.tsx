
"use client";
import React from 'react';
import { useActa } from '@/store/actaStore';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Label } from '../ui/label';
import { Input } from '../ui/input';
import { Checkbox } from '../ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { Textarea } from '../ui/textarea';

export default function Paso2Equipo() {
  const { data, patch } = useActa();
  const tipo = data.tipo;

  const setPortatil = (k: 'placa' | 'marca' | 'sn' | 'modelo' | 'procesador' | 'ram' | 'disco' | 'so', v: string) => {
    patch({
      equipo: {
        ...(data.equipo || { portatil: {placa:'',marca:'',sn:'',modelo:''} }),
        portatil: {
          ...(data.equipo?.portatil || {}),
          [k]: v
        }
      }
    });
  };

  function toggle(listKey:'asignados'|'trasladados', item:string){
    const currentList = data.equipo?.perifericos?.[listKey] || [];
    const newSet = new Set(currentList);
    if (newSet.has(item)) {
      newSet.delete(item);
    } else {
      newSet.add(item);
    }
    patch({
      equipo: {
        ...(data.equipo || { portatil:{placa:'',marca:'',sn:'',modelo:''} }),
        perifericos: {
          ...(data.equipo?.perifericos || {}),
          [listKey]: Array.from(newSet)
        }
      }
    });
  }
  
  const handleReubicacionChange = (origenDestino: 'origen' | 'destino', field: keyof (typeof data.reubicacion.origen), value: string) => {
    patch({
        reubicacion: {
            ...(data.reubicacion || { origen: {}, destino: {}, checklist: {} as any }),
            [origenDestino]: {
                ...(data.reubicacion?.[origenDestino] || {}),
                [field]: value,
            },
        },
    });
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader><CardTitle className="text-base">Equipo principal</CardTitle></CardHeader>
        <CardContent className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <div><Label>Placa</Label><Input value={data.equipo?.portatil.placa||''} onChange={e=>setPortatil('placa',e.target.value)}/></div>
          <div><Label>Marca</Label><Input value={data.equipo?.portatil.marca||''} onChange={e=>setPortatil('marca',e.target.value)}/></div>
          <div><Label>Serial (S/N)</Label><Input value={data.equipo?.portatil.sn||''} onChange={e=>setPortatil('sn',e.target.value)}/></div>
          <div><Label>Modelo</Label><Input value={data.equipo?.portatil.modelo||''} onChange={e=>setPortatil('modelo',e.target.value)}/></div>
          <div><Label>Procesador</Label><Input value={data.equipo?.portatil.procesador||''} onChange={e=>setPortatil('procesador',e.target.value)}/></div>
          <div><Label>RAM</Label><Input value={data.equipo?.portatil.ram||''} onChange={e=>setPortatil('ram',e.target.value)}/></div>
          <div><Label>Disco Duro</Label><Input value={data.equipo?.portatil.disco||''} onChange={e=>setPortatil('disco',e.target.value)}/></div>
          <div><Label>Sistema Operativo</Label><Input value={data.equipo?.portatil.so||''} onChange={e=>setPortatil('so',e.target.value)}/></div>
        </CardContent>
      </Card>

      {tipo==='ENTREGA' && (
        <Card>
          <CardHeader><CardTitle className="text-base">Periféricos asignados</CardTitle></CardHeader>
          <CardContent className="grid grid-cols-2 md:grid-cols-3 gap-3">
            {['Mouse','Teclado','Monitor','Base','Guaya','Maletín'].map(x=>(
              <div key={x} className="flex items-center space-x-2">
                <Checkbox id={`check-${x}`} checked={(data.equipo?.perifericos?.asignados||[]).includes(x)} onCheckedChange={()=>toggle('asignados',x)}/> 
                <Label htmlFor={`check-${x}`}>{x}</Label>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {tipo==='RETIRO' && (
        <>
          <Card>
            <CardHeader><CardTitle className="text-base">Checklist de devolución</CardTitle></CardHeader>
            <CardContent className="grid grid-cols-2 md:grid-cols-3 gap-3">
              {['mouse','teclado','cargador','maletin','base','guaya'].map(k=>(
                <div key={k} className="flex items-center space-x-2">
                  <Checkbox id={`check-dev-${k}`}
                    checked={Boolean((data.retiro?.devolucion||{})[k])}
                    onCheckedChange={checked=>{
                      const dev={...(data.retiro?.devolucion||{})}; (dev as any)[k]=!!checked;
                      patch({ retiro:{ ...(data.retiro||{}), devolucion:dev } })
                    }}/> 
                  <Label htmlFor={`check-dev-${k}`} className="capitalize">{k}</Label>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="text-base">Estado del equipo</CardTitle></CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label>Condición</Label>
                <Select value={data.retiro?.condicion||'Operativo'}
                        onValueChange={v=>patch({ retiro:{ ...(data.retiro||{}), condicion:v as any } })}>
                  <SelectTrigger><SelectValue/></SelectTrigger>
                  <SelectContent><SelectItem value="Operativo">Operativo</SelectItem><SelectItem value="Con fallas">Con fallas</SelectItem><SelectItem value="Irreparable">Irreparable</SelectItem></SelectContent>
                </Select>
              </div>
              <div>
                <Label>Backup realizado</Label>
                <Select value={String(data.retiro?.backup??true)}
                        onValueChange={v=>patch({ retiro:{ ...(data.retiro||{}), backup:(v==='true') } })}>
                  <SelectTrigger><SelectValue/></SelectTrigger>
                  <SelectContent><SelectItem value="true">Sí</SelectItem><SelectItem value="false">No</SelectItem></SelectContent>
                </Select>
              </div>
              <div className="md:col-span-2">
                <Label>Observaciones de técnico</Label>
                <Textarea value={data.retiro?.observacionesTecnico||''} onChange={e=>patch({ retiro:{ ...(data.retiro||{}), observacionesTecnico:e.target.value } })}/>
              </div>
            </CardContent>
          </Card>
        </>
      )}

      {tipo==='REUBICACION' && (
        <div className="space-y-4">
            <Card>
                <CardHeader><CardTitle className="text-base">Datos de Origen</CardTitle></CardHeader>
                <CardContent className="grid grid-cols-1 md:grid-cols-4 gap-3">
                     <div><Label>Regional Origen</Label><Input value={data.reubicacion?.origen?.regional || ''} onChange={e=>handleReubicacionChange('origen', 'regional', e.target.value)}/></div>
                     <div><Label>Sede Origen</Label><Input value={data.reubicacion?.origen?.sede || ''} onChange={e=>handleReubicacionChange('origen', 'sede', e.target.value)}/></div>
                     <div><Label>Piso</Label><Input value={data.reubicacion?.origen?.piso || ''} onChange={e=>handleReubicacionChange('origen', 'piso', e.target.value)}/></div>
                     <div><Label>Puesto</Label><Input value={data.reubicacion?.origen?.puesto || ''} onChange={e=>handleReubicacionChange('origen', 'puesto', e.target.value)}/></div>
                    <div className="md:col-span-4"><Label>Responsable actual</Label><Input value={data.reubicacion?.origen?.responsable || ''} onChange={e=>handleReubicacionChange('origen', 'responsable', e.target.value)}/></div>
                </CardContent>
            </Card>
            <Card>
                <CardHeader><CardTitle className="text-base">Datos de Destino</CardTitle></CardHeader>
                <CardContent className="grid grid-cols-1 md:grid-cols-4 gap-3">
                     <div><Label>Regional Destino</Label><Input value={data.reubicacion?.destino?.regional || ''} onChange={e=>handleReubicacionChange('destino', 'regional', e.target.value)}/></div>
                     <div><Label>Sede Destino</Label><Input value={data.reubicacion?.destino?.sede || ''} onChange={e=>handleReubicacionChange('destino', 'sede', e.target.value)}/></div>
                     <div><Label>Piso</Label><Input value={data.reubicacion?.destino?.piso || ''} onChange={e=>handleReubicacionChange('destino', 'piso', e.target.value)}/></div>
                     <div><Label>Puesto</Label><Input value={data.reubicacion?.destino?.puesto || ''} onChange={e=>handleReubicacionChange('destino', 'puesto', e.target.value)}/></div>
                    <div className="md:col-span-4"><Label>Nuevo responsable</Label><Input value={data.reubicacion?.destino?.responsable || ''} onChange={e=>handleReubicacionChange('destino', 'responsable', e.target.value)}/></div>
                </CardContent>
            </Card>
            <Card>
                <CardHeader><CardTitle className="text-base">Periféricos trasladados</CardTitle></CardHeader>
                <CardContent className="grid grid-cols-2 md:grid-cols-3 gap-3">
                    {['Mouse','Teclado','Monitor','Base','Guaya','Maletín'].map(x=>(
                    <div key={x} className="flex items-center space-x-2">
                        <Checkbox id={`check-traslado-${x}`} checked={(data.equipo?.perifericos?.trasladados||[]).includes(x)} onCheckedChange={()=>toggle('trasladados',x)}/>
                        <Label htmlFor={`check-traslado-${x}`}>{x}</Label>
                    </div>
                    ))}
                </CardContent>
            </Card>
        </div>
      )}
    </div>
  )
}
