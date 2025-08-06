
"use client";

import { useForm, useFieldArray, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { InventarioEquipoSchema, type InventarioEquipoData } from '@/lib/schema';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Save, CalendarIcon, Loader2, Search, Trash2 } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { findInventarioBySerial } from '@/app/actions';
import { useToast } from '@/hooks/use-toast';
import { useRouter } from 'next/navigation';
import { useState, useEffect } from 'react';
import { regions as allRegions } from '@/lib/regional-data';

interface InventarioEquipoFormProps {
  initialData?: Partial<InventarioEquipoData>;
  onSubmit: (data: InventarioEquipoData) => Promise<void>;
  isLoading?: boolean;
  isEditing?: boolean;
}

const dependenciaOptions = [
  "Gerencia Regional", "Gerencia Exp Fidelizacion Cliente", "Gerencia Financiera",
  "Gerencia General", "Gerencia Mercadeo", "Gerencia Gestion del Riesgo",
  "Gerencia de Redes Integrales", "Interoperabilidad", "Dirección de acceso a los servicios",
  "Gerencia TI",
];

const auxiliaresPorRegional: Record<string, string> = {
    'ATLANTICO': 'Rafael Ricardo Buelvas Canoles',
    'SUCRE': 'Jose Gregorio Dominguez Madera',
    'BOLIVAR SUR': 'Fabian Jose Carbal Gonzalez',
    'BOLIVAR CENTRO': 'Kevin Andres Julio Ramos',
    'BOLIVAR NORTE': 'Luis Angel Chiquillo Ruiz',
    'CENTRAL': 'Ibrahim David Bello Espinosa / David Alberto Thomas Muñoz',
    'CORDOBA BAJO SINU': 'Jairo David Ayala Parra',
    'CORDOBA ALTO SINU': 'Jose David Velasquez Anaya',
    'MAGDALENA': 'Elkin Damian Gomez Fuentes',
};

const regionOptions = allRegions
  .filter(r => r.slug !== 'general')
  .flatMap(region =>
    region.subRegions
      ? region.subRegions.map(sub => ({ value: sub.name.toUpperCase(), label: sub.name }))
      : [{ value: region.name.toUpperCase(), label: region.name }]
  );


export function InventarioEquipoForm({ initialData, onSubmit, isLoading = false, isEditing = false }: InventarioEquipoFormProps) {
  const form = useForm<InventarioEquipoData>({
    resolver: zodResolver(InventarioEquipoSchema),
    defaultValues: {
      nombreEquipo: '', numeroSerie: '', activoFijo: '', modelo: '', marca: '', tipoEquipo: '',
      estado: '', enServicio: false, responsable: '', cedula: '', cargo: '', dependencia: '',
      regional: '', ubicacion: '', auxiliarTI: '', precioCompra: 0,
      monitor: { marcaModelo: '', placa: '', serial: '', estado: '' },
      impresora: { marcaModelo: '', placa: '', serial: '', estado: '' },
      escaner: { marcaModelo: '', placa: '', serial: '', estado: '' },
      telefonoIp: { marcaModelo: '', placa: '', serial: '', estado: '' },
      otroDispositivo: { marcaModelo: '', placa: '', serial: '', estado: '' },
      ...initialData,
      fechaCompra: initialData?.fechaCompra ? new Date(initialData.fechaCompra) : undefined,
      fechaGarantia: initialData?.fechaGarantia ? new Date(initialData.fechaGarantia) : undefined,
    },
  });
  
  const { toast } = useToast();
  const router = useRouter();
  const [isSearching, setIsSearching] = useState(false);
  const regional = useWatch({ control: form.control, name: 'regional' });

  useEffect(() => {
    if (regional) {
        const auxiliar = auxiliaresPorRegional[regional.toUpperCase()];
        if (auxiliar) {
            form.setValue('auxiliarTI', auxiliar);
        } else {
             form.setValue('auxiliarTI', '');
        }
    }
  }, [regional, form]);


  const handleSearchBySerial = async () => {
    const serial = form.getValues('numeroSerie');
    if (!serial) {
        toast({ title: "Campo Vacío", description: "Por favor ingrese un número de serie para buscar.", variant: "destructive" });
        return;
    }
    
    setIsSearching(true);
    const result = await findInventarioBySerial(serial);
    setIsSearching(false);
    
    if (result) {
        toast({
            title: "Equipo Encontrado",
            description: `El serial '${serial}' ya existe. ¿Desea editarlo?`,
            action: <Button onClick={() => router.push(`/inventario/nuevo?editId=${result.id}`)}>Editar</Button>
        });
    } else {
        toast({
            title: "Equipo No Encontrado",
            description: `El serial '${serial}' está disponible para un nuevo registro.`
        });
    }
  };

  const clearAssociatedDevice = (device: 'monitor' | 'impresora' | 'escaner' | 'telefonoIp' | 'otroDispositivo') => {
    form.setValue(`${device}.marcaModelo`, '');
    form.setValue(`${device}.placa`, '');
    form.setValue(`${device}.serial`, '');
    form.setValue(`${device}.estado`, '');
  }

  const renderAssociatedDevice = (device: 'monitor' | 'impresora' | 'escaner' | 'telefonoIp' | 'otroDispositivo', title: string) => (
    <div className="space-y-4 p-4 border rounded-lg relative">
       <div className="flex justify-between items-center">
         <Label className="font-semibold">{title}</Label>
         <Button type="button" variant="ghost" size="icon" className="h-7 w-7" onClick={() => clearAssociatedDevice(device)}>
            <Trash2 className="h-4 w-4 text-destructive"/>
         </Button>
       </div>
       <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
         <FormField control={form.control} name={`${device}.marcaModelo`} render={({ field }) => (
            <FormItem><FormLabel>Marca/Modelo</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
         )} />
         <FormField control={form.control} name={`${device}.placa`} render={({ field }) => (
            <FormItem><FormLabel>Placa</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
         )} />
         <FormField control={form.control} name={`${device}.serial`} render={({ field }) => (
            <FormItem><FormLabel>Serial</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
         )} />
         <FormField control={form.control} name={`${device}.estado`} render={({ field }) => (
            <FormItem><FormLabel>Estado</FormLabel>
                <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl><SelectTrigger><SelectValue placeholder="Seleccionar estado" /></SelectTrigger></FormControl>
                    <SelectContent>
                      <SelectItem value="nuevo">Nuevo</SelectItem>
                      <SelectItem value="bueno">Bueno</SelectItem>
                      <SelectItem value="regular">Regular</SelectItem>
                      <SelectItem value="malo">Malo</SelectItem>
                    </SelectContent>
                </Select>
            <FormMessage /></FormItem>
         )} />
       </div>
    </div>
  )


  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>{isEditing ? 'Editar Equipo' : 'Detalles del Equipo'}</CardTitle>
            <CardDescription>Rellena los detalles del equipo.</CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              <FormField control={form.control} name="nombreEquipo" render={({ field }) => (
                <FormItem><FormLabel>Nombre del Equipo</FormLabel><FormControl><Input placeholder="Ej: PC de escritorio Dell Optiplex" {...field} /></FormControl><FormMessage /></FormItem>
              )} />
              <FormField control={form.control} name="activoFijo" render={({ field }) => (
                <FormItem><FormLabel>Activo Fijo</FormLabel><FormControl><Input placeholder="Número de activo fijo" {...field} /></FormControl><FormMessage /></FormItem>
              )} />
              <FormField control={form.control} name="numeroSerie" render={({ field }) => (
                 <FormItem>
                    <FormLabel>Número de Serie</FormLabel>
                    <div className="flex items-center gap-2">
                        <FormControl>
                            <Input placeholder="Número de serie del equipo" {...field} />
                        </FormControl>
                        <Button type="button" variant="outline" size="icon" onClick={handleSearchBySerial} disabled={isSearching}>
                            {isSearching ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
                        </Button>
                    </div>
                    <FormMessage />
                </FormItem>
              )} />
              <FormField control={form.control} name="modelo" render={({ field }) => (
                <FormItem><FormLabel>Modelo</FormLabel><FormControl><Input placeholder="Modelo específico del equipo" {...field} /></FormControl><FormMessage /></FormItem>
              )} />
              <FormField control={form.control} name="marca" render={({ field }) => (
                <FormItem><FormLabel>Marca</FormLabel><FormControl><Input placeholder="Ej: Dell, HP, Lenovo" {...field} /></FormControl><FormMessage /></FormItem>
              )} />
              <FormField control={form.control} name="tipoEquipo" render={({ field }) => (
                <FormItem><FormLabel>Tipo de Equipo</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl><SelectTrigger><SelectValue placeholder="Seleccionar tipo" /></SelectTrigger></FormControl>
                    <SelectContent>
                      <SelectItem value="escritorio">Escritorio</SelectItem>
                      <SelectItem value="portatil">Portátil</SelectItem>
                    </SelectContent>
                  </Select><FormMessage />
                </FormItem>
              )} />
              <FormField control={form.control} name="estado" render={({ field }) => (
                <FormItem><FormLabel>Estado</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl><SelectTrigger><SelectValue placeholder="Seleccionar estado" /></SelectTrigger></FormControl>
                    <SelectContent>
                      <SelectItem value="nuevo">Nuevo</SelectItem>
                      <SelectItem value="bueno">Bueno</SelectItem>
                      <SelectItem value="regular">Regular</SelectItem>
                      <SelectItem value="malo">Malo</SelectItem>
                      <SelectItem value="en_reparacion">En Reparación</SelectItem>
                    </SelectContent>
                  </Select><FormMessage />
                </FormItem>
              )} />
              <FormField control={form.control} name="enServicio" render={({ field }) => (
                <FormItem className="flex items-center space-x-2 pt-6"><FormControl><Switch checked={field.value} onCheckedChange={field.onChange} /></FormControl><Label>¿Está en servicio?</Label><FormMessage /></FormItem>
              )} />
          </CardContent>
        </Card>

        <Card>
            <CardHeader><CardTitle>Información de Asignación</CardTitle></CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              <FormField control={form.control} name="responsable" render={({ field }) => (
                <FormItem><FormLabel>Responsable</FormLabel><FormControl><Input placeholder="Nombre del responsable" {...field} /></FormControl><FormMessage /></FormItem>
              )} />
              <FormField control={form.control} name="cedula" render={({ field }) => (
                <FormItem><FormLabel>Cédula</FormLabel><FormControl><Input placeholder="Cédula del responsable" {...field} /></FormControl><FormMessage /></FormItem>
              )} />
              <FormField control={form.control} name="cargo" render={({ field }) => (
                <FormItem><FormLabel>Cargo</FormLabel><FormControl><Input placeholder="Cargo del responsable" {...field} /></FormControl><FormMessage /></FormItem>
              )} />
               <FormField control={form.control} name="dependencia" render={({ field }) => (
                <FormItem><FormLabel>Dependencia o Área</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl><SelectTrigger><SelectValue placeholder="Seleccionar dependencia" /></SelectTrigger></FormControl>
                    <SelectContent>
                      {dependenciaOptions.map(option => (
                        <SelectItem key={option} value={option}>{option}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select><FormMessage />
                </FormItem>
              )} />
              <FormField control={form.control} name="regional" render={({ field }) => (
                <FormItem><FormLabel>Regional</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl><SelectTrigger><SelectValue placeholder="Seleccionar regional" /></SelectTrigger></FormControl>
                    <SelectContent>
                      {regionOptions.map(option => (
                        <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField control={form.control} name="ubicacion" render={({ field }) => (
                <FormItem><FormLabel>Ubicación</FormLabel><FormControl><Input placeholder="Sede o área específica" {...field} /></FormControl><FormMessage /></FormItem>
              )} />
              <FormField control={form.control} name="auxiliarTI" render={({ field }) => (
                 <FormItem><FormLabel>Auxiliar TI</FormLabel><FormControl><Input placeholder="Nombre del auxiliar" {...field} disabled /></FormControl><FormMessage /></FormItem>
              )} />
            </CardContent>
        </Card>

        <Card>
            <CardHeader><CardTitle>Información de Compra</CardTitle></CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              <FormField control={form.control} name="precioCompra" render={({ field }) => (
                <FormItem><FormLabel>Precio de Compra</FormLabel><FormControl><Input type="number" step="0.01" placeholder="0.00" {...field} /></FormControl><FormMessage /></FormItem>
              )} />
              <FormField control={form.control} name="fechaCompra" render={({ field }) => (
                <FormItem><FormLabel>Fecha de Compra</FormLabel>
                  <Popover><PopoverTrigger asChild><FormControl><Button variant={"outline"} className="w-full justify-start text-left font-normal">{field.value ? format(new Date(field.value), "PPP", { locale: es }) : <span>Seleccionar fecha</span>}<CalendarIcon className="ml-auto h-4 w-4" /></Button></FormControl></PopoverTrigger>
                    <PopoverContent className="w-auto p-0"><Calendar mode="single" selected={field.value} onSelect={field.onChange} initialFocus /></PopoverContent>
                  </Popover><FormMessage />
                </FormItem>
              )} />
              <FormField control={form.control} name="fechaGarantia" render={({ field }) => (
                <FormItem><FormLabel>Fecha de Garantía</FormLabel>
                   <Popover><PopoverTrigger asChild><FormControl><Button variant={"outline"} className="w-full justify-start text-left font-normal">{field.value ? format(new Date(field.value), "PPP", { locale: es }) : <span>Seleccionar fecha</span>}<CalendarIcon className="ml-auto h-4 w-4" /></Button></FormControl></PopoverTrigger>
                    <PopoverContent className="w-auto p-0"><Calendar mode="single" selected={field.value} onSelect={field.onChange} initialFocus /></PopoverContent>
                  </Popover><FormMessage />
                </FormItem>
              )} />
            </CardContent>
        </Card>

        <Card>
            <CardHeader><CardTitle>Dispositivos Asociados</CardTitle><CardDescription>Información de periféricos vinculados al equipo principal.</CardDescription></CardHeader>
            <CardContent className="space-y-4">
              {renderAssociatedDevice('monitor', 'Monitor')}
              {renderAssociatedDevice('impresora', 'Impresora')}
              {renderAssociatedDevice('escaner', 'Escáner')}
              {renderAssociatedDevice('telefonoIp', 'Teléfono IP')}
              {renderAssociatedDevice('otroDispositivo', 'Otro Dispositivo')}
            </CardContent>
        </Card>
        
        <CardFooter className="flex justify-end p-0 pt-6">
          <Button type="submit" disabled={isLoading}>
            {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
            {isLoading ? (isEditing ? 'Guardando...' : 'Creando...') : (isEditing ? 'Guardar Cambios' : 'Guardar Equipo')}
          </Button>
        </CardFooter>
      </form>
    </Form>
  );
}
