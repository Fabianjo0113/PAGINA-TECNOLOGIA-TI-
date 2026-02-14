"use client";
import * as React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Trash2, PlusCircle, Search } from 'lucide-react';

type Item = {
  id: string;
  placa?: string;
  serial?: string;
  dispositivo?: string;
  marca?: string;
  modelo?: string;
  usuarioActual?: string;
  sedeActual?: string;
};

export default function MaintenanceItems({
  items,
  onChange,
  onLookup,
}: {
  items: Item[];
  onChange: (next: Item[]) => void;
  /** Busca en inventario por placa/serial y devuelve los datos del activo */
  onLookup: (query: { placa?: string; serial?: string }) => Promise<Partial<Item> | null>;
}) {
  const add = () => onChange([...items, { id: crypto.randomUUID(), dispositivo: "" }]);
  const remove = (id: string) => onChange(items.filter(x => x.id !== id));
  const patch = (id: string, p: Partial<Item>) =>
    onChange(items.map(x => (x.id === id ? { ...x, ...p } : x)));

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>Equipos / Dispositivos a intervenir</CardTitle>
        <Button onClick={add} type="button">
            <PlusCircle className="mr-2 h-4 w-4" />
            Agregar equipo
        </Button>
      </CardHeader>
      <CardContent className="space-y-4">
        {items.length === 0 && (
          <div className="text-center text-muted-foreground py-8">
            <p>No has agregado equipos.</p>
            <p>Usa el botón “＋ Agregar equipo o dispositivo”.</p>
          </div>
        )}

        {items.map((it, idx) => (
          <Card key={it.id} className="p-4 bg-muted/50">
            <div className="flex justify-between items-center mb-4">
              <h4 className="font-bold">#{idx + 1} · {it.dispositivo || "Nuevo Equipo"}</h4>
              <Button type="button" variant="ghost" size="icon" className="text-destructive" onClick={() => remove(it.id)}>
                  <Trash2 className="h-4 w-4" />
              </Button>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4 items-end">
              <div className="space-y-1">
                <Label htmlFor={`placa-${it.id}`}>Placa</Label>
                <Input id={`placa-${it.id}`} value={it.placa || ""} onChange={e => patch(it.id, { placa: e.target.value })} placeholder="Ej: 019917" />
              </div>
              <div className="space-y-1">
                <Label htmlFor={`serial-${it.id}`}>Serial</Label>
                <Input id={`serial-${it.id}`} value={it.serial || ""} onChange={e => patch(it.id, { serial: e.target.value })} placeholder="Ej: CN0F1X..." />
              </div>
              <Button
                  type="button"
                  variant="outline"
                  onClick={async () => {
                    const data = await onLookup({ placa: it.placa, serial: it.serial });
                    if (data) patch(it.id, data);
                  }}
                >
                  <Search className="mr-2 h-4 w-4" />
                  Buscar
                </Button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <div className="space-y-1">
                <Label htmlFor={`dispositivo-${it.id}`}>Dispositivo</Label>
                <Select value={it.dispositivo || ""} onValueChange={value => patch(it.id, { dispositivo: value })}>
                    <SelectTrigger id={`dispositivo-${it.id}`}><SelectValue placeholder="Seleccione..." /></SelectTrigger>
                    <SelectContent>
                        <SelectItem value="Escritorio">Escritorio</SelectItem>
                        <SelectItem value="Portátil">Portátil</SelectItem>
                        <SelectItem value="Monitor">Monitor</SelectItem>
                        <SelectItem value="Impresora">Impresora</SelectItem>
                        <SelectItem value="Escáner">Escáner</SelectItem>
                        <SelectItem value="Otro">Otro</SelectItem>
                    </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label htmlFor={`marca-${it.id}`}>Marca</Label>
                <Input id={`marca-${it.id}`} value={it.marca || ""} onChange={e => patch(it.id, { marca: e.target.value })} />
              </div>
              <div className="space-y-1">
                <Label htmlFor={`modelo-${it.id}`}>Modelo</Label>
                <Input id={`modelo-${it.id}`} value={it.modelo || ""} onChange={e => patch(it.id, { modelo: e.target.value })} />
              </div>
              <div className="space-y-1">
                <Label htmlFor={`usuario-${it.id}`}>Usuario actual</Label>
                <Input id={`usuario-${it.id}`} value={it.usuarioActual || ""} onChange={e => patch(it.id, { usuarioActual: e.target.value })} />
              </div>
              <div className="space-y-1">
                <Label htmlFor={`sede-${it.id}`}>Sede actual</Label>
                <Input id={`sede-${it.id}`} value={it.sedeActual || ""} onChange={e => patch(it.id, { sedeActual: e.target.value })} />
              </div>
            </div>
          </Card>
        ))}
      </CardContent>
    </Card>
  );
}
