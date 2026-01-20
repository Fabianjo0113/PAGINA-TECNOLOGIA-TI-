

"use client";

import React, { useEffect, useMemo, useState, useCallback } from 'react';
import { useForm, useFieldArray, FormProvider } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { InventarioEquipoSchema, type InventarioEquipoData } from '@/lib/schema';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from "@/hooks/use-toast";
import { saveInventarioEquipo, updateInventarioEquipo, getInventarioEquipos as fetchInventarioEquipos } from '@/lib/actions/inventory';
import { Loader2, Save, PlusCircle, Trash2, Settings, Pencil, Laptop, Monitor, Printer, Scan, Cpu, HardDrive, MemoryStick, MapPin, Building, User, Calendar, ShieldCheck, Info, Package, X } from 'lucide-react';
import { regions } from '@/lib/regional-data';
import { DatePicker } from '@/components/ui/date-picker';
import { Card, CardHeader, CardTitle, CardContent, CardDescription, CardFooter } from './ui/card';
import { regionalData } from '@/lib/nomenclatura-data';
import { dependenciaOptions } from '@/lib/options';
import { ScrollArea } from './ui/scroll-area';
import { equipoTipos, equipoMarcas, equipoEstados, sistemaOperativoOptions, processorOptions, memoryOptions } from '@/lib/schema';
import { Dialog, DialogContent, DialogTrigger, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from './ui/dialog';
import { cn } from '@/lib/utils';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { Combobox } from './ui/combobox';


interface InventarioFormProps {
    initialData?: Partial<InventarioEquipoData> & { id?: string };
    onSuccess: () => void;
    onCancel?: () => void; // Make cancel optional
    readOnly?: boolean;
    userId?: string;
}

type ModelsByBrandByType = Record<string, Record<string, string[]>>;


const CatalogManager = ({ open, tiposDeEquipo, modelsByBrand, onSave, onCancel }: { open: boolean, tiposDeEquipo: string[], modelsByBrand: ModelsByBrandByType, onSave: (newTipos: string[], newModels: ModelsByBrandByType) => void, onCancel: () => void }) => {
    const [localTipos, setLocalTipos] = useState(tiposDeEquipo);
    const [localModels, setLocalModels] = useState(modelsByBrand);

    const [selectedTipo, setSelectedTipo] = useState<string | null>(null);
    const [selectedMarca, setSelectedMarca] = useState<string | null>(null);

    const [newTipo, setNewTipo] = useState('');
    const [newMarca, setNewMarca] = useState('');
    const [newModelo, setNewModelo] = useState('');

    const [editingItem, setEditingItem] = useState<{ type: 'tipo' | 'marca' | 'modelo', value: string } | null>(null);
    const [editText, setEditText] = useState('');

    useEffect(() => {
        if(open) {
            setLocalTipos(tiposDeEquipo);
            setLocalModels(modelsByBrand);
        }
    }, [tiposDeEquipo, modelsByBrand, open]);
    
    useEffect(() => {
        if (selectedTipo && !localModels[selectedTipo]) {
            setSelectedMarca(null);
        }
    }, [selectedTipo, localModels]);
    
    const handleEditClick = (type: 'tipo' | 'marca' | 'modelo', value: string) => {
        setEditingItem({ type, value });
        setEditText(value);
    };

    const handleSaveEdit = () => {
        if (!editingItem) return;

        const { type, value: oldValue } = editingItem;
        const newValue = editText.trim().toUpperCase();

        if (!newValue || newValue === oldValue) {
            setEditingItem(null);
            return;
        }

        if (type === 'tipo') {
            setLocalTipos(prev => prev.map(t => t === oldValue ? newValue : t));
            setLocalModels(prev => {
                const newModels = { ...prev };
                if (newModels[oldValue]) {
                    newModels[newValue] = newModels[oldValue];
                    delete newModels[oldValue];
                }
                return newModels;
            });
            if (selectedTipo === oldValue) setSelectedTipo(newValue);
        } else if (type === 'marca' && selectedTipo) {
            setLocalModels(prev => {
                const newTipoModels = { ...prev[selectedTipo] };
                if (newTipoModels[oldValue]) {
                    newTipoModels[newValue] = newTipoModels[oldValue];
                    delete newTipoModels[oldValue];
                }
                return { ...prev, [selectedTipo]: newTipoModels };
            });
            if(selectedMarca === oldValue) setSelectedMarca(newValue);
        } else if (type === 'modelo' && selectedTipo && selectedMarca) {
            setLocalModels(prev => ({
                ...prev,
                [selectedTipo]: {
                    ...prev[selectedTipo],
                    [selectedMarca]: prev[selectedTipo][selectedMarca].map(m => m === oldValue ? newValue : m).sort()
                }
            }));
        }

        setEditingItem(null);
    };
    
    const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            handleSaveEdit();
        } else if (e.key === 'Escape') {
            e.preventDefault();
            setEditingItem(null);
        }
    };


    const handleAdd = (type: 'tipo' | 'marca' | 'modelo') => {
        if (type === 'tipo') {
            const tipoToAdd = newTipo.trim().toUpperCase();
            if (tipoToAdd && !localTipos.includes(tipoToAdd)) {
                setLocalTipos(prev => [...prev, tipoToAdd].sort());
                setNewTipo('');
            }
        } else if (type === 'marca' && selectedTipo) {
            const marcaToAdd = newMarca.trim().toUpperCase();
            if (marcaToAdd && (!localModels[selectedTipo] || !localModels[selectedTipo][marcaToAdd])) {
                setLocalModels(prev => ({
                    ...prev,
                    [selectedTipo]: { ...prev[selectedTipo], [marcaToAdd]: [] }
                }));
                setNewMarca('');
            }
        } else if (type === 'modelo' && selectedTipo && selectedMarca) {
            const modeloToAdd = newModelo.trim().toUpperCase();
            if (modeloToAdd && !localModels[selectedTipo]?.[selectedMarca]?.includes(modeloToAdd)) {
                setLocalModels(prev => ({
                    ...prev,
                    [selectedTipo]: {
                        ...prev[selectedTipo],
                        [selectedMarca]: [...(prev[selectedTipo]?.[selectedMarca] || []), modeloToAdd].sort()
                    }
                }));
                setNewModelo('');
            }
        }
    };

    const handleRemove = (type: 'tipo' | 'marca' | 'modelo', value: string) => {
        if (type === 'tipo') {
            setLocalTipos(prev => prev.filter(t => t !== value));
            setLocalModels(prev => {
                const newModels = {...prev};
                delete newModels[value];
                return newModels;
            });
            if (selectedTipo === value) {
                setSelectedTipo(null);
                setSelectedMarca(null);
            }
        } else if (type === 'marca' && selectedTipo) {
            setLocalModels(prev => {
                const newTipoModels = {...prev[selectedTipo]};
                delete newTipoModels[value];
                return { ...prev, [selectedTipo]: newTipoModels };
            });
            if(selectedMarca === value) setSelectedMarca(null);
        } else if (type === 'modelo' && selectedTipo && selectedMarca) {
            setLocalModels(prev => ({
                ...prev,
                [selectedTipo]: {
                    ...prev[selectedTipo],
                    [selectedMarca]: prev[selectedTipo]?.[selectedMarca]?.filter(m => m !== value) || []
                }
            }));
        }
    };
    
     const handleSave = () => {
        onSave(localTipos, localModels);
    };


    return (
        <>
            <DialogHeader>
                <DialogTitle>Gestionar Catálogo de Equipos</DialogTitle>
                <DialogDescription>Añade, edita o elimina tipos, marcas y modelos de equipos.</DialogDescription>
            </DialogHeader>
            <div className="grid grid-cols-3 gap-4 py-4 h-[60vh]">
                
                <div className="flex flex-col border rounded-lg h-full overflow-hidden">
                    <h3 className="font-semibold text-center p-2 border-b bg-muted text-sm flex-shrink-0">Tipos de Equipo</h3>
                    <div className="p-2 border-b flex-shrink-0">
                        <div className="flex gap-1">
                            <Input value={newTipo} onChange={e => setNewTipo(e.target.value)} placeholder="Nuevo tipo..." className="h-8" />
                            <Button type="button" size="sm" onClick={() => handleAdd('tipo')}>Añadir</Button>
                        </div>
                    </div>
                    <ScrollArea className="flex-grow">
                        <div className="p-1">
                            {localTipos.map((tipo) => (
                                <div key={tipo} className={cn("flex items-center justify-between p-2 rounded-md cursor-pointer", selectedTipo === tipo ? "bg-primary/10" : "hover:bg-muted/50")} onClick={() => { setSelectedTipo(tipo); setSelectedMarca(null);}}>
                                    {editingItem?.type === 'tipo' && editingItem.value === tipo ? (
                                        <Input value={editText} onChange={(e) => setEditText(e.target.value)} onKeyDown={handleInputKeyDown} onBlur={handleSaveEdit} autoFocus className="h-7"/>
                                    ) : (
                                        <span className="text-sm">{tipo}</span>
                                    )}
                                    <div className="flex items-center">
                                        <Button variant="ghost" size="icon" className="h-6 w-6" onClick={(e) => { e.stopPropagation(); handleEditClick('tipo', tipo)}}><Pencil className="h-3 w-3"/></Button>
                                        <Button variant="ghost" size="icon" className="h-6 w-6" onClick={(e) => {e.stopPropagation(); handleRemove('tipo', tipo)}}><Trash2 className="h-3 w-3 text-destructive"/></Button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </ScrollArea>
                </div>
                
                
                <div className="flex flex-col border rounded-lg h-full overflow-hidden">
                     <h3 className="font-semibold text-center p-2 border-b bg-muted text-sm flex-shrink-0">Marcas ({selectedTipo || 'N/A'})</h3>
                     <div className="p-2 border-b flex-shrink-0">
                        {selectedTipo && (
                            <div className="flex gap-1">
                                <Input value={newMarca} onChange={e => setNewMarca(e.target.value)} placeholder="Nueva marca..." className="h-8" />
                                <Button type="button" size="sm" onClick={() => handleAdd('marca')}>Añadir</Button>
                            </div>
                        )}
                     </div>
                     <ScrollArea className="flex-grow">
                        <div className="p-1">
                            {selectedTipo && Object.keys(localModels[selectedTipo] || {}).map((marca) => (
                                <div key={marca} className={cn("flex items-center justify-between p-2 rounded-md cursor-pointer", selectedMarca === marca ? "bg-primary/10" : "hover:bg-muted/50")} onClick={() => setSelectedMarca(marca)}>
                                    {editingItem?.type === 'marca' && editingItem.value === marca ? (
                                        <Input value={editText} onChange={(e) => setEditText(e.target.value)} onKeyDown={handleInputKeyDown} onBlur={handleSaveEdit} autoFocus className="h-7"/>
                                    ) : (
                                        <span className="text-sm">{marca}</span>
                                    )}
                                    <div className="flex items-center">
                                        <Button variant="ghost" size="icon" className="h-6 w-6" onClick={(e) => { e.stopPropagation(); handleEditClick('marca', marca)}}><Pencil className="h-3 w-3"/></Button>
                                        <Button variant="ghost" size="icon" className="h-6 w-6" onClick={(e) => {e.stopPropagation(); handleRemove('marca', marca)}}><Trash2 className="h-3 w-3 text-destructive"/></Button>
                                    </div>
                                </div>
                            ))}
                        </div>
                     </ScrollArea>
                </div>
                
                
                 <div className="flex flex-col border rounded-lg h-full overflow-hidden">
                     <h3 className="font-semibold text-center p-2 border-b bg-muted text-sm flex-shrink-0">Modelos ({selectedMarca || 'N/A'})</h3>
                     <div className="p-2 border-b flex-shrink-0">
                        {selectedTipo && selectedMarca && (
                            <div className="flex gap-1">
                                <Input value={newModelo} onChange={e => setNewModelo(e.target.value)} placeholder="Nuevo modelo..." className="h-8" />
                                <Button type="button" size="sm" onClick={() => handleAdd('modelo')}>Añadir</Button>
                            </div>
                        )}
                     </div>
                     <ScrollArea className="flex-grow">
                        <div className="p-1">
                            {selectedTipo && selectedMarca && (localModels[selectedTipo]?.[selectedMarca] || []).map((modelo) => (
                                <div key={modelo} className="flex items-center justify-between p-2 hover:bg-muted/50 rounded-md">
                                    {editingItem?.type === 'modelo' && editingItem.value === modelo ? (
                                        <Input value={editText} onChange={(e) => setEditText(e.target.value)} onKeyDown={handleInputKeyDown} onBlur={handleSaveEdit} autoFocus className="h-7"/>
                                    ) : (
                                        <span className="text-sm">{modelo}</span>
                                    )}
                                    <div className="flex items-center">
                                        <Button variant="ghost" size="icon" className="h-6 w-6" onClick={(e) => { e.stopPropagation(); handleEditClick('modelo', modelo)}}><Pencil className="h-3 w-3"/></Button>
                                        <Button variant="ghost" size="icon" className="h-6 w-6" onClick={(e) => {e.stopPropagation(); handleRemove('modelo', modelo)}}><Trash2 className="h-3 w-3 text-destructive"/></Button>
                                    </div>
                                </div>
                            ))}
                        </div>
                     </ScrollArea>
                </div>
            </div>
            <DialogFooter>
                <Button type="button" variant="outline" onClick={onCancel}>Cancelar</Button>
                <Button type="button" onClick={handleSave}>Guardar Catálogo</Button>
            </DialogFooter>
        </>
    );
};


export function InventarioForm({ initialData, onSuccess, onCancel, readOnly = false, userId }: InventarioFormProps) {
    const { toast } = useToast();
    const [isLoading, setIsLoading] = React.useState(false);
    const [isCatalogManagerOpen, setIsCatalogManagerOpen] = useState(false);
    const [modelsByBrand, setModelsByBrand] = useState<ModelsByBrandByType>({});
    const [tiposDeEquipo, setTiposDeEquipo] = useState<string[]>([]);
    const isEditing = !!initialData?.id;

    const form = useForm<InventarioEquipoData>({
        resolver: zodResolver(InventarioEquipoSchema),
        defaultValues: { ...initialData },
    });
    
    useEffect(() => {
        const dataToSet: Partial<InventarioEquipoData> = {
            tipo: '', marca: '', modelo: '', serial: '', placa: '', nombreEquipo: '', nombre: '',
            usuarioAsignado: '', cedula: '', regional: '', ubicacion: '', area: '',
            estado: 'Activo', fechaCompra: undefined, fechaGarantia: undefined, memoria: '',
            discoDuro: '', sistemaOperativo: '', processorType: '', dispositivosAdicionales: [],
            observaciones: '', ultimoLogin: '', ultimoArranque: '', ultimoEscaneo: '',
            fechaInstalacion: '', notas: '', ip: '',
            macAddress: '', activoFijo: '', anydesk: '',
            ...initialData,
        };

        const convertToDate = (date: any) => (date && new Date(date).toString() !== 'Invalid Date' ? new Date(date) : undefined);

        dataToSet.fechaCompra = convertToDate(dataToSet.fechaCompra);
        dataToSet.fechaGarantia = convertToDate(dataToSet.fechaGarantia);
        
        form.reset(dataToSet as any);
        
        // Explicitly set values for comboboxes after reset
        if (initialData) {
            form.setValue('regional', initialData.regional || '');
            form.setValue('ubicacion', initialData.ubicacion || '');
            form.setValue('area', initialData.area || '');
            form.setValue('tipo', initialData.tipo || '');
            form.setValue('marca', initialData.marca || '');
            form.setValue('modelo', initialData.modelo || '');
        }

    }, [initialData, form]);

    useEffect(() => {
        async function fetchModelsAndTypes() {
             try {
                const equipos = await fetchInventarioEquipos();
                const groupedModels: ModelsByBrandByType = {};
                const typesSet = new Set<string>();

                equipos.forEach(equipo => {
                    const processDevice = (tipo?: string, marca?: string, modelo?: string) => {
                        if (!tipo || !marca || !modelo) return;
                        const tipoKey = tipo.trim().toUpperCase();
                        const marcaKey = marca.trim().toUpperCase();
                        const modeloValue = modelo.trim().toUpperCase();
                        typesSet.add(tipoKey);
                        if (!groupedModels[tipoKey]) groupedModels[tipoKey] = {};
                        if (!groupedModels[tipoKey][marcaKey]) groupedModels[tipoKey][marcaKey] = [];
                        if (!groupedModels[tipoKey][marcaKey].includes(modeloValue)) {
                            groupedModels[tipoKey][marcaKey].push(modeloValue);
                        }
                    };
                    processDevice(equipo.tipo, equipo.marca, equipo.modelo);
                    (equipo.dispositivosAdicionales || []).forEach(d => processDevice(d.tipo, d.marca, d.modelo));
                });
                setModelsByBrand(groupedModels);
                setTiposDeEquipo(Array.from(typesSet).sort());
            } catch (error) {
                console.error("Failed to fetch inventory data for catalog:", error);
            }
        }
        fetchModelsAndTypes();
    }, []);

    const { control, watch, setValue } = form;
    const { fields, append, remove } = useFieldArray({ control, name: "dispositivosAdicionales" });

    const municipioOptions = useMemo(() => [...new Set(regionalData.map(item => item.municipio.trim()))].sort().map(m => ({ label: m, value: m })), []);
    const regionOptions = useMemo(() => {
      const uniqueRegions = new Set<string>();
      regions.forEach(region => {
          if (region.subRegions) {
              region.subRegions.forEach(sub => uniqueRegions.add(sub.name));
          } else if (region.slug !== 'general') {
              uniqueRegions.add(region.name);
          }
      });
      return Array.from(uniqueRegions).sort().map(name => ({ label: name, value: name }));
    }, []);
    
    const tipoEquipo = watch(`tipo`)?.toUpperCase() || '';
    const marcaEquipo = watch(`marca`)?.toUpperCase() || '';
    const availableBrands = tipoEquipo ? Object.keys(modelsByBrand[tipoEquipo] || {}) : [];
    const availableModels = tipoEquipo && marcaEquipo ? modelsByBrand[tipoEquipo]?.[marcaEquipo] || [] : [];
    
    const handleSaveCatalog = (newTipos: string[], newModels: ModelsByBrandByType) => {
        setTiposDeEquipo(newTipos);
        setModelsByBrand(newModels);
        toast({ title: 'Catálogo Actualizado', description: 'Los cambios se han guardado temporalmente.' });
        setIsCatalogManagerOpen(false);
    };

    const onSubmit = async (data: InventarioEquipoData) => {
        setIsLoading(true);
        if (!data.nombreEquipo) {
            data.nombreEquipo = `${data.tipo || 'Equipo'} ${data.marca || ''} ${data.modelo || ''}`.trim();
        }
        
        let result;
        if (isEditing) {
            if (!userId) {
                toast({ title: "Error", description: "No se pudo identificar al usuario para la actualización.", variant: "destructive" });
                setIsLoading(false);
                return;
            }
            result = await updateInventarioEquipo(initialData!.id!, data, userId);
        } else {
            result = await saveInventarioEquipo(data, userId);
        }

        if (result.success || result.id) {
            toast({ title: `Equipo ${isEditing ? 'Actualizado' : 'Registrado'}`, description: result.message || `El equipo ha sido ${isEditing ? 'actualizado' : 'registrado'} con éxito.` });
            onSuccess();
        } else {
            toast({ title: "Error", description: result.error || `No se pudo ${isEditing ? 'actualizar' : 'registrar'} el equipo`, variant: "destructive" });
        }
        setIsLoading(false);
    };
    
    const osOptions = useMemo(() => sistemaOperativoOptions.map(o => ({label: o, value: o})), []);
    const procOptions = useMemo(() => processorOptions.map(o => ({label: o, value: o})), []);
    const tiposOptions = useMemo(() => tiposDeEquipo.map(o => ({label:o, value: o})), [tiposDeEquipo]);
    const brandsOptions = useMemo(() => availableBrands.map(o => ({label:o, value: o})), [availableBrands]);
    const modelsOptions = useMemo(() => availableModels.map(m => ({label: m, value: m})), [availableModels]);

    if (isEditing) {
      return (
        <FormProvider {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-0">
                <Tabs defaultValue="asignacion" className="h-full p-6">
                    <TabsList className="grid w-full grid-cols-4">
                        <TabsTrigger value="asignacion"><User className="mr-2 h-4 w-4" /> Asignación</TabsTrigger>
                        <TabsTrigger value="hardware"><HardDrive className="mr-2 h-4 w-4"/>Hardware</TabsTrigger>
                        <TabsTrigger value="perifericos"><Package className="mr-2 h-4 w-4"/>Periféricos</TabsTrigger>
                        <TabsTrigger value="red_estado"><ShieldCheck className="mr-2 h-4 w-4"/>Red y Estado</TabsTrigger>
                    </TabsList>
                    <TabsContent value="asignacion" className="mt-4">
                        <Card>
                          <CardHeader><CardTitle className="flex items-center gap-2"><User />Información de Usuario</CardTitle></CardHeader>
                            <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <FormField control={control} name="usuarioAsignado" render={({ field }) => ( <FormItem><FormLabel>Usuario Asignado</FormLabel><FormControl><Input {...field} /></FormControl></FormItem> )} />
                                    <FormField control={control} name="cedula" render={({ field }) => ( <FormItem><FormLabel>Cédula</FormLabel><FormControl><Input {...field} /></FormControl></FormItem> )} />
                            </CardContent>
                        </Card>
                         <Card className="mt-4">
                            <CardHeader><CardTitle className="flex items-center gap-2"><MapPin />Ubicación Geográfica</CardTitle></CardHeader>
                            <CardContent className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                <FormField control={control} name="regional" render={({ field }) => ( <FormItem><FormLabel>Regional</FormLabel><Combobox key={initialData?.regional || 'regional'} options={regionOptions} value={field.value} onChange={field.onChange} placeholder="Seleccionar..." /></FormItem> )} />
                                <FormField control={control} name="ubicacion" render={({ field }) => ( <FormItem><FormLabel>Sede/Municipio</FormLabel><Combobox key={initialData?.ubicacion || 'ubicacion'} options={municipioOptions} value={field.value} onChange={field.onChange} placeholder="Seleccionar..." useInternalSearch/></FormItem> )} />
                                <FormField control={control} name="area" render={({ field }) => ( <FormItem><FormLabel>Área/Dependencia</FormLabel><Combobox key={initialData?.area || 'area'} options={dependenciaOptions} value={field.value} onChange={field.onChange} placeholder="Seleccionar..." /></FormItem> )} />
                            </CardContent>
                         </Card>
                    </TabsContent>
                    <TabsContent value="hardware" className="mt-4">
                        <Card>
                          <CardHeader className="flex flex-row items-center justify-between">
                            <CardTitle className="flex items-center gap-2"><HardDrive /> Hardware Principal</CardTitle>
                             <Dialog open={isCatalogManagerOpen} onOpenChange={setIsCatalogManagerOpen}>
                                <DialogTrigger asChild>
                                    <Button type="button" variant="outline" size="sm"><Settings className="mr-2 h-4 w-4"/>Catálogo</Button>
                                </DialogTrigger>
                                <DialogContent className="max-w-4xl">
                                    <CatalogManager open={isCatalogManagerOpen} tiposDeEquipo={tiposDeEquipo} modelsByBrand={modelsByBrand} onSave={handleSaveCatalog} onCancel={() => setIsCatalogManagerOpen(false)} />
                                </DialogContent>
                            </Dialog>
                          </CardHeader>
                          <CardContent className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                <FormField control={control} name="nombreEquipo" render={({ field }) => ( <FormItem><FormLabel>Nombre del Equipo</FormLabel><FormControl><Input {...field} className="font-bold"/></FormControl></FormItem> )} />
                                <FormField control={control} name="placa" render={({ field }) => ( <FormItem><FormLabel>Placa</FormLabel><FormControl><Input {...field} /></FormControl></FormItem> )}/>
                                <FormField control={control} name="serial" render={({ field }) => ( <FormItem><FormLabel>Serial</FormLabel><FormControl><Input {...field} /></FormControl></FormItem> )}/>
                          </CardContent>
                        </Card>
                         <Card className="mt-4">
                             <CardHeader><CardTitle className="flex items-center gap-2"><Cpu/> Especificaciones</CardTitle></CardHeader>
                             <CardContent className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                                <FormField control={control} name="tipo" render={({ field: tipoField }) => ( <FormItem><FormLabel>Tipo</FormLabel><Combobox options={tiposOptions} value={tipoField.value || ''} onChange={(value) => { tipoField.onChange(value); setValue(`marca`, ''); setValue(`modelo`, ''); }} placeholder="Seleccionar..."/></FormItem> )}/>
                                <FormField control={control} name="marca" render={({ field: marcaField }) => ( <FormItem><FormLabel>Marca</FormLabel><Combobox options={brandsOptions} value={marcaField.value || ''} onChange={(value) => { marcaField.onChange(value); setValue(`modelo`, ''); }} placeholder="Seleccionar..." disabled={!tipoEquipo}/></FormItem> )}/>
                                <FormField control={control} name="modelo" render={({ field: modeloField }) => ( <FormItem><FormLabel>Modelo</FormLabel><Combobox options={modelsOptions} value={modeloField.value || ''} onChange={modeloField.onChange} placeholder="Seleccionar..." disabled={!marcaEquipo}/></FormItem> )}/>
                                <FormField control={control} name="processorType" render={({ field }) => ( <FormItem><FormLabel>Procesador</FormLabel><Combobox options={procOptions} value={field.value || ''} onChange={field.onChange} placeholder="Seleccionar..." /></FormItem> )}/>
                                <FormField control={control} name="memoria" render={({ field }) => ( <FormItem><FormLabel>Memoria RAM</FormLabel><Select onValueChange={field.onChange} value={field.value}><FormControl><SelectTrigger><SelectValue placeholder="Seleccionar..." /></SelectTrigger></FormControl><SelectContent>{memoryOptions.map(o => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent></Select></FormItem> )}/>
                                <FormField control={control} name="discoDuro" render={({ field }) => ( <FormItem><FormLabel>Disco Duro</FormLabel><FormControl><Input {...field} /></FormControl></FormItem> )}/>
                                <FormField control={control} name="sistemaOperativo" render={({ field }) => ( <FormItem><FormLabel>Sistema Operativo</FormLabel><Combobox options={osOptions} value={field.value || ''} onChange={field.onChange} placeholder="Seleccionar..." /></FormItem> )}/>
                             </CardContent>
                         </Card>
                    </TabsContent>
                    <TabsContent value="perifericos" className="mt-4">
                       <Card>
                          <CardHeader>
                            <CardTitle className="flex items-center gap-2"><Package/> Dispositivos Adicionales</CardTitle>
                             <CardDescription>Añade monitores, impresoras, y otros periféricos asociados a este equipo.</CardDescription>
                          </CardHeader>
                          <CardContent className="space-y-4">
                            {fields.map((field, index) => {
                                const dispositivoTipo = watch(`dispositivosAdicionales.${index}.tipo`)?.toUpperCase() || '';
                                const dispositivoMarca = watch(`dispositivosAdicionales.${index}.marca`)?.toUpperCase() || '';
                                const availableDeviceBrands = dispositivoTipo ? Object.keys(modelsByBrand[dispositivoTipo] || {}) : [];
                                const availableDeviceModels = dispositivoTipo && dispositivoMarca ? modelsByBrand[dispositivoTipo]?.[dispositivoMarca] || [] : [];
                                const devBrandsOptions = availableDeviceBrands.map(o => ({label:o, value: o}));
                                const devModelsOptions = availableDeviceModels.map(m => ({label: m, value: m}));

                                return (
                                <div key={field.id} className="border p-4 rounded-lg bg-muted/50 relative space-y-2">
                                     <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-2 items-end">
                                        <FormField control={control} name={`dispositivosAdicionales.${index}.tipo`} render={({ field: tipoField }) => (<FormItem><FormLabel className="text-xs">Tipo</FormLabel><Combobox options={tiposOptions} value={tipoField.value || ''} onChange={(value) => { tipoField.onChange(value); setValue(`dispositivosAdicionales.${index}.marca`, ''); setValue(`dispositivosAdicionales.${index}.modelo`, ''); }}/></FormItem>)} />
                                        <FormField control={control} name={`dispositivosAdicionales.${index}.marca`} render={({ field: marcaField }) => (<FormItem><FormLabel className="text-xs">Marca</FormLabel><Combobox options={devBrandsOptions} value={marcaField.value || ''} onChange={(value) => { marcaField.onChange(value); setValue(`dispositivosAdicionales.${index}.modelo`, ''); }} disabled={!dispositivoTipo}/></FormItem>)} />
                                        <FormField control={control} name={`dispositivosAdicionales.${index}.modelo`} render={({ field: modeloField }) => (<FormItem><FormLabel className="text-xs">Modelo</FormLabel><Combobox options={devModelsOptions} value={modeloField.value || ''} onChange={modeloField.onChange} disabled={!dispositivoMarca}/></FormItem>)} />
                                        <FormField control={control} name={`dispositivosAdicionales.${index}.serial`} render={({ field }) => (<FormItem><FormLabel className="text-xs">Serial</FormLabel><FormControl><Input {...field} /></FormControl></FormItem>)}/>
                                        <FormField control={control} name={`dispositivosAdicionales.${index}.placa`} render={({ field }) => (<FormItem><FormLabel className="text-xs">Placa</FormLabel><FormControl><Input {...field} /></FormControl></FormItem>)}/>
                                    </div>
                                    <Button type="button" variant="ghost" size="icon" className="absolute top-1 right-1 h-6 w-6" onClick={() => remove(index)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                                </div>
                                )
                            })}
                            <Button type="button" variant="outline" size="sm" onClick={() => append({ tipo: '', marca: '', modelo: '', serial: '', placa: '' })}><PlusCircle className="mr-2 h-4 w-4"/>Añadir dispositivo</Button>
                          </CardContent>
                       </Card>
                    </TabsContent>
                    <TabsContent value="red_estado" className="mt-4">
                        <Card>
                           <CardHeader><CardTitle className="flex items-center gap-2"><ShieldCheck/> Estado y Adquisición</CardTitle></CardHeader>
                            <CardContent className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                                <FormField control={control} name="ip" render={({ field }) => ( <FormItem><FormLabel>Dirección IP</FormLabel><FormControl><Input {...field} /></FormControl></FormItem> )}/>
                                <FormField control={control} name="macAddress" render={({ field }) => ( <FormItem><FormLabel>Dirección MAC</FormLabel><FormControl><Input {...field} /></FormControl></FormItem> )}/>
                                <FormField control={control} name="anydesk" render={({ field }) => ( <FormItem><FormLabel>AnyDesk ID</FormLabel><FormControl><Input {...field} /></FormControl></FormItem> )}/>
                                <FormField control={control} name="estado" render={({ field }) => ( <FormItem><FormLabel>Estado</FormLabel><Select onValueChange={field.onChange} value={field.value}><FormControl><SelectTrigger><SelectValue placeholder="Seleccionar..." /></SelectTrigger></FormControl><SelectContent>{equipoEstados.map(o => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent></Select></FormItem> )} />
                                <FormField control={control} name="fechaCompra" render={({ field }) => ( <FormItem className="flex flex-col"><FormLabel>Fecha de Compra</FormLabel><DatePicker date={field.value || undefined} setDate={field.onChange} /></FormItem> )} />
                                <FormField control={control} name="fechaGarantia" render={({ field }) => ( <FormItem className="flex flex-col"><FormLabel>Vencimiento Garantía</FormLabel><DatePicker date={field.value || undefined} setDate={field.onChange} /></FormItem> )} />
                            </CardContent>
                        </Card>
                        <Card className="mt-4">
                           <CardHeader><CardTitle className="flex items-center gap-2"><Info /> Notas</CardTitle></CardHeader>
                            <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
                               <FormField control={form.control} name="observaciones" render={({ field }) => ( <FormItem><FormLabel>Observaciones</FormLabel><FormControl><Textarea {...field} /></FormControl></FormItem> )}/>
                               <FormField control={form.control} name="notas" render={({ field }) => ( <FormItem><FormLabel>Notas Internas (No visible al usuario)</FormLabel><FormControl><Textarea {...field} /></FormControl></FormItem> )}/>
                            </CardContent>
                        </Card>
                    </TabsContent>
                </Tabs>
                <CardFooter className="flex justify-between items-center">
                  <Button type="button" variant="ghost" onClick={() => form.reset(initialData || {})}>
                    Limpiar Campos
                  </Button>
                  <div className="flex gap-2">
                    {onCancel && <Button type="button" variant="outline" onClick={onCancel}>Cancelar</Button>}
                    <Button type="submit" disabled={isLoading}>
                        {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                        {isEditing ? 'Actualizar Equipo' : 'Registrar Equipo'}
                    </Button>
                  </div>
                </CardFooter>
            </form>
        </FormProvider>
    );
    }
    
    // New Asset Form
    return (
        <div className="animate-[floatUp_0.3s_ease-out] relative bg-background rounded-xl">
             <Button type="button" variant="ghost" size="icon" onClick={onCancel} className="absolute top-4 right-4 h-8 w-8 text-muted-foreground"><X className="h-5 w-5"/></Button>
            <DialogHeader className="p-8 pb-6 text-left">
                <DialogTitle className="text-2xl">Registrar Nuevo Activo</DialogTitle>
                <DialogDescription>Ingresa los datos del equipo físico.</DialogDescription>
            </DialogHeader>
            <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)}>
                    <CardContent className="p-8 pt-0 grid grid-cols-2 gap-x-4 gap-y-3">
                         <FormField control={form.control} name="placa" render={({ field }) => (<FormItem className="col-span-1"><FormLabel className="text-xs">PLACA / ID *</FormLabel><FormControl><Input placeholder="Ej: 14502" {...field} className="input-glass" /></FormControl><FormMessage /></FormItem>)} />
                         <FormField control={form.control} name="serial" render={({ field }) => (<FormItem className="col-span-1"><FormLabel className="text-xs">SERIAL *</FormLabel><FormControl><Input placeholder="Ej: CN-0H..." {...field} className="input-glass" /></FormControl><FormMessage /></FormItem>)} />
                         <FormField control={form.control} name="tipo" render={({ field }) => (<FormItem className="col-span-1"><FormLabel className="text-xs">TIPO</FormLabel><Select onValueChange={field.onChange} value={field.value}><FormControl><SelectTrigger className="input-glass"><SelectValue placeholder="Selecciona..." /></SelectTrigger></FormControl><SelectContent>{['Torre / PC', 'Portatil', 'Todo en Uno', 'Monitor', 'Impresora'].map(o => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent></Select><FormMessage /></FormItem>)} />
                         <FormField control={form.control} name="marca" render={({ field }) => (<FormItem className="col-span-1"><FormLabel className="text-xs">MARCA</FormLabel><FormControl><Input placeholder="Ej: Dell" {...field} className="input-glass" /></FormControl><FormMessage /></FormItem>)} />
                         <FormField control={form.control} name="modelo" render={({ field }) => (<FormItem className="col-span-2"><FormLabel className="text-xs">MODELO</FormLabel><FormControl><Input placeholder="Ej: Optiplex 3020" {...field} className="input-glass" /></FormControl><FormMessage /></FormItem>)} />
                         <FormField control={form.control} name="usuarioAsignado" render={({ field }) => (<FormItem className="col-span-2"><FormLabel className="text-xs">RESPONSABLE INICIAL</FormLabel><FormControl><Input placeholder="Nombre completo (O dejar vacío si va a Bodega)" {...field} className="input-glass" /></FormControl><FormMessage /></FormItem>)} />
                         <FormField control={form.control} name="estado" render={({ field }) => (<FormItem className="col-span-1"><FormLabel className="text-xs">ESTADO</FormLabel><Select onValueChange={field.onChange} defaultValue="EN BODEGA"><FormControl><SelectTrigger className="input-glass"><SelectValue /></SelectTrigger></FormControl><SelectContent><SelectItem value="ASIGNADO">✅ Asignado</SelectItem><SelectItem value="EN BODEGA">📦 En Bodega</SelectItem></SelectContent></Select><FormMessage /></FormItem>)} />
                         <FormField control={form.control} name="ubicacion" render={({ field }) => (<FormItem className="col-span-1"><FormLabel className="text-xs">SEDE</FormLabel><FormControl><Input placeholder="Ej: Administrativa" {...field} className="input-glass" /></FormControl><FormMessage /></FormItem>)} />
                    </CardContent>
                    <CardFooter className="p-8 pt-2">
                         <Button type="submit" disabled={isLoading} className="w-full h-12 bg-blue-600 hover:bg-blue-700 text-base font-bold">
                            {isLoading ? <Loader2 className="mr-2 h-5 w-5 animate-spin" /> : '💾'}
                            GUARDAR EQUIPO
                        </Button>
                    </CardFooter>
                </form>
            </Form>
        </div>
    );
}

