
"use client";

import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { FileText, MapPin, CalendarIcon, Computer, Receipt, FilePenLine, ListChecks, MessageSquare, PlusCircle, Trash2 } from 'lucide-react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { cn } from '@/lib/utils';
import { Textarea } from '@/components/ui/textarea';

interface Item {
    id: number;
    serial: string;
    cantidad: number;
    descripcion: string;
}

export default function RemisionesPage() {
  const [date, setDate] = useState<Date | undefined>(new Date("2025-06-25T00:00:00"));
  const [items, setItems] = useState<Item[]>([{ id: 1, serial: '', cantidad: 1, descripcion: '' }]);
  const [nextId, setNextId] = useState(2);

  const handleAddItem = () => {
    setItems([...items, { id: nextId, serial: '', cantidad: 1, descripcion: '' }]);
    setNextId(nextId + 1);
  };

  const handleRemoveItem = (idToRemove: number) => {
    if (items.length > 1) {
        setItems(items.filter(item => item.id !== idToRemove));
    }
  };

  const handleItemChange = (id: number, field: keyof Omit<Item, 'id'>, value: string | number) => {
    setItems(items.map(item => item.id === id ? { ...item, [field]: value } : item));
  };


  return (
    <div className="w-full space-y-8">
        <h1 className="text-3xl font-bold">Remisiones</h1>
        
        <Card className="w-full">
            <CardHeader>
                <CardTitle className="flex items-center font-semibold" style={{color: 'hsl(var(--primary))'}}>
                    <FileText className="mr-2 h-5 w-5" />
                    Información General
                </CardTitle>
            </CardHeader>
            <CardContent className="space-y-8 pt-2">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-6 items-start">
                    {/* Left Column */}
                    <div className="space-y-6">
                        <div className="space-y-2">
                            <Label htmlFor="consecutivo">Consecutivo</Label>
                            <Input id="consecutivo" value="REM-027" disabled className="bg-lime-50/50 border-stone-200" />
                            <p className="text-xs text-muted-foreground">
                                Número sugerido. El consecutivo final se asigna al generar la remisión.
                            </p>
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="origen" className="flex items-center gap-1.5 text-slate-600">
                                <MapPin className="h-4 w-4" /> Oficina Origen
                            </Label>
                            <Input id="origen" placeholder="Ej: EL CARMEN DE BOLIVAR" />
                        </div>
                    </div>
                    {/* Right Column */}
                    <div className="space-y-6">
                        <div className="space-y-2">
                            <Label htmlFor="fechaSolicitud">Fecha Solicitud</Label>
                            <Popover>
                                <PopoverTrigger asChild>
                                <Button
                                    id="fechaSolicitud"
                                    variant={"outline"}
                                    className={cn(
                                    "w-full justify-start text-left font-normal",
                                    !date && "text-muted-foreground"
                                    )}
                                >
                                    <CalendarIcon className="mr-2 h-4 w-4" />
                                    {date ? format(date, "dd 'de' MMMM 'de' yyyy", { locale: es }) : <span>Seleccione una fecha</span>}
                                </Button>
                                </PopoverTrigger>
                                <PopoverContent className="w-auto p-0">
                                <Calendar
                                    mode="single"
                                    selected={date}
                                    onSelect={setDate}
                                    initialFocus
                                    locale={es}
                                />
                                </PopoverContent>
                            </Popover>
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="destino" className="flex items-center gap-1.5 text-slate-600">
                                <MapPin className="h-4 w-4" /> Destino
                            </Label>
                            <Input id="destino" placeholder="Ej: CONCEPCION CARTAGENA" className="border-primary ring-offset-2 ring-primary focus-visible:ring-1" />
                        </div>
                    </div>
                </div>
            
                <div className="space-y-4 pt-4">
                    <Label className="font-semibold">Tipos de Ítems en Remisión (Seleccione uno o más):</Label>
                    <div className="space-y-3 pl-1">
                    <div className="flex items-center space-x-3">
                        <Checkbox id="equipos" />
                        <Label htmlFor="equipos" className="font-normal flex items-center gap-2 cursor-pointer text-slate-700">
                        <Computer className="h-4 w-4 text-slate-500" />
                        Equipos de Oficina
                        </Label>
                    </div>
                    <div className="flex items-center space-x-3">
                        <Checkbox id="facturas" />
                        <Label htmlFor="facturas" className="font-normal flex items-center gap-2 cursor-pointer text-slate-700">
                        <Receipt className="h-4 w-4 text-slate-500" />
                        Facturas
                        </Label>
                    </div>
                    <div className="flex items-center space-x-3">
                        <Checkbox id="otros" />
                        <Label htmlFor="otros" className="font-normal flex items-center gap-2 cursor-pointer text-slate-700">
                        <FilePenLine className="h-4 w-4 text-slate-500" />
                        Otros
                        </Label>
                    </div>
                    </div>
                </div>
            </CardContent>
        </Card>

        <Card>
            <CardHeader>
                <CardTitle className="flex items-center font-semibold" style={{color: 'hsl(var(--primary))'}}>
                    <ListChecks className="mr-2 h-5 w-5" />
                    Listado de Elementos
                </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
                {items.map((item, index) => (
                    <div key={item.id} className="border p-4 rounded-md relative space-y-4 bg-gray-50/50">
                        <div className="flex justify-between items-center">
                            <Label className="font-semibold text-base text-gray-700">Elemento {index + 1}</Label>
                            {items.length > 1 && (
                                <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleRemoveItem(item.id)}>
                                    <Trash2 className="h-4 w-4 text-destructive" />
                                </Button>
                            )}
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <div className="md:col-span-2 space-y-2">
                                <Label htmlFor={`serial-${item.id}`}>Serial/No.Parte/Documento</Label>
                                <Input id={`serial-${item.id}`} value={item.serial} onChange={(e) => handleItemChange(item.id, 'serial', e.target.value)} placeholder="Serial o identificación" />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor={`cantidad-${item.id}`}>Cantidad</Label>
                                <Input id={`cantidad-${item.id}`} type="number" value={item.cantidad} onChange={(e) => handleItemChange(item.id, 'cantidad', parseInt(e.target.value) || 0)} min="1" />
                            </div>
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor={`descripcion-${item.id}`}>Descripción</Label>
                            <Textarea id={`descripcion-${item.id}`} value={item.descripcion} onChange={(e) => handleItemChange(item.id, 'descripcion', e.target.value)} placeholder="Descripción detallada del elemento" />
                        </div>
                    </div>
                ))}
                <Button variant="outline" onClick={handleAddItem}>
                    <PlusCircle className="mr-2 h-4 w-4" />
                    Agregar Elemento
                </Button>
            </CardContent>
        </Card>

        <Card>
            <CardHeader>
                <CardTitle className="flex items-center font-semibold" style={{color: 'hsl(var(--primary))'}}>
                    <MessageSquare className="mr-2 h-5 w-5" />
                    Observaciones
                </CardTitle>
            </CardHeader>
            <CardContent>
                <Textarea placeholder="Observaciones adicionales sobre la remisión" rows={4} />
            </CardContent>
        </Card>

        <div className="flex justify-end">
            <Button size="lg">Generar Remisión</Button>
        </div>
    </div>
  );
}
