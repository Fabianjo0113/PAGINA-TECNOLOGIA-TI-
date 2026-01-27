
"use client";

import React, { useRef, useState, useEffect, useCallback, useMemo } from 'react';
import { useForm, Controller, UseFormReturn, useFieldArray, FormProvider, useFormContext, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { InventarioEquipoSchema, type InventarioEquipoData, hardwareSoftwareTasksList, conectividadTasksList, capacitacionTasksList, evidenciasTasksList, sanitizeTaskKey, equipoMarcas } from '@/lib/schema';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Eye, Save, Trash2, CalendarIcon, PlusCircle, Loader2, Search, Check, X, Pencil, FileSignature, ArrowRight, ArrowLeft, Settings, Laptop, Monitor, Printer, Scan, Cpu as CpuIcon, ClipboardList, ShieldCheck, HeartPulse, Package, FileText } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useToast } from "@/hooks/use-toast";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { cn } from '@/lib/utils';
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue, SelectLabel } from "@/components/ui/select";
import { findLatestActaByCedula, findInventarioBySerial, getInventarioEquipos, findLatestActaByCedula as getActasByCedula, getInventarioEquiposByCedula } from '@/lib/actions/actas';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { SignatureField } from './signature-field';
import { MantenimientoPreview } from './acta/mantenimiento-preview';
import { regionalData } from '@/lib/nomenclatura-data';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from './ui/accordion';
import { Progress } from './ui/progress';
import { Dialog, DialogContent, DialogTrigger, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogClose } from './ui/dialog';
import { ScrollArea } from './ui/scroll-area';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "./ui/alert-dialog";
import { DatePicker } from './ui/date-picker';
import { Combobox } from './ui/combobox';
import { useInventory } from '@/contexts/inventory-context';


interface ActaFormProps {
  initialData?: Partial<ActaData>;
  readOnly?: boolean;
  onSaveDraft?: (data: ActaData, status: 'Borrador') => Promise<void>;
  onFinalize?: (data: ActaData, status: 'Finalizado') => Promise<void>;
  isLoading?: boolean;
  userNameForSignature?: string;
  actaId?: string; // Add actaId to handle updates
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
                <DialogClose asChild><Button type="button" variant="outline">Cancelar</Button></DialogClose>
                <Button type="button" onClick={handleSave}>Guardar Catálogo</Button>
            </DialogFooter>
        </>
    );
};

const tiposEquipoDisponibles = [
    { id: 'CPU', label: 'CPU', icon: CpuIcon },
    { id: 'LAPTOP', label: 'Laptop', icon: Laptop },
    { id: 'MONITOR', label: 'Monitor', icon: Monitor },
    { id: 'IMPRESORA', label: 'Impresora', icon: Printer },
    { id: 'ESCANER', label: 'Escaner', icon: Scan },
];


const Step1 = ({ form, handleSearchByCedula, handleSearchBySerial, isSearching, modelsByBrand, setModelsByBrand, tiposDeEquipo, setTiposDeEquipo }: { form: UseFormReturn<ActaData>, handleSearchByCedula: () => void, handleSearchBySerial: (index: number) => void, isSearching: boolean, modelsByBrand: ModelsByBrandByType, setModelsByBrand: React.Dispatch<React.SetStateAction<ModelsByBrandByType>>, tiposDeEquipo: string[], setTiposDeEquipo: React.Dispatch<React.SetStateAction<string[]>> }) => {
    const { control, watch, setValue, getValues, reset } = form;
    const { fields, append, remove, replace } = useFieldArray({ control, name: "equipos" });
    const [isCatalogManagerOpen, setIsCatalogManagerOpen] = useState(false);
    const { toast } = useToast();
    const [isAlertOpen, setIsAlertOpen] = useState(false);
    
    const equiposSeleccionados = watch('equipos') || [];
    const [activeTab, setActiveTab] = useState(equiposSeleccionados.length > 0 ? equiposSeleccionados[0].tipo : '');

    useEffect(() => {
        if (equiposSeleccionados.length > 0 && !equiposSeleccionados.find(e => e.tipo === activeTab)) {
            setActiveTab(equiposSeleccionados[0]?.tipo || '');
        }
    }, [equiposSeleccionados, activeTab]);

    const handleClearForm = () => {
        const firmaEntrega = getValues('firmaEntregaNombre');
        reset({ ...ActaDataSchema.parse({}), firmaEntregaNombre: firmaEntrega });
        replace([]);
        toast({ title: "Formulario Limpiado", description: "Puedes ingresar nuevos datos." });
        setIsAlertOpen(false);
    };
    
    const handleTipoSelection = (tipo: string, isSelected: boolean) => {
        const currentEquipos = getValues('equipos') || [];
        if (isSelected) {
            if (!currentEquipos.some(e => e.tipo === tipo)) {
                append({ tipo, marca: '', modelo: '', serial: '', placa: '' });
                if (!activeTab || currentEquipos.length === 0) {
                    setActiveTab(tipo);
                }
            }
        } else {
            const indexToRemove = currentEquipos.findIndex(e => e.tipo === tipo);
            if (indexToRemove > -1) {
                if (activeTab === tipo) {
                    const newActiveIndex = indexToRemove > 0 ? indexToRemove - 1 : (currentEquipos.length > 1 ? 0 : -1);
                    setActiveTab(newActiveIndex !== -1 ? currentEquipos[newActiveIndex].tipo : '');
                }
                remove(indexToRemove);
            }
        }
    };
    
    const municipioOptions = useMemo(() => {
        const uniqueMunicipios = [...new Set(regionalData.map(item => item.municipio.trim()))];
        return uniqueMunicipios.sort().map(m => ({ label: m, value: m }));
    }, []);

    const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
        if (event.key === 'Enter') {
          event.preventDefault();
          handleSearchByCedula();
        }
    };
    
    const handleSaveCatalog = (newTipos: string[], newModels: ModelsByBrandByType) => {
        setTiposDeEquipo(newTipos);
        setModelsByBrand(newModels);
        toast({ title: 'Catálogo Actualizado', description: 'Los cambios se han guardado temporalmente. Se aplicarán al guardar el acta.'});
        setIsCatalogManagerOpen(false);
    };
    
    return (
      <div className="space-y-6">
        <div className="data-header">
            <div className="data-item">
                <Label>Fecha</Label>
                <span>{getValues('fechaMantenimiento') ? format(new Date(getValues('fechaMantenimiento')!), 'PPP', {locale: es}) : 'N/A'}</span>
            </div>
            <div className="data-item">
                <Label>Cédula</Label>
                <span>{watch('cedula') || 'N/A'}</span>
            </div>
             <div className="data-item">
                <Label>Usuario</Label>
                <span>{watch('nombreUsuario') || 'N/A'}</span>
            </div>
            <div className="data-item">
                <Label>Sede</Label>
                <span>{watch('sede') || 'N/A'}</span>
            </div>
        </div>

        <div className="fila-configuracion">
            <div className="grupo-input">
                <Label>Cédula del Usuario</Label>
                <div className="flex items-center gap-2">
                    <FormField control={control} name="cedula" render={({ field }) => ( <Input {...field} value={field.value || ''} onKeyDown={handleKeyDown} className="input-redondo" /> )}/>
                    <Button type="button" variant="outline" size="icon" onClick={handleSearchByCedula} disabled={isSearching} className="h-11 w-11">{isSearching ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}</Button>
                    <AlertDialog open={isAlertOpen} onOpenChange={setIsAlertOpen}>
                        <AlertDialogTrigger asChild>
                             <Button type="button" variant="outline" size="icon" className="h-11 w-11"><Trash2 className="h-4 w-4" /></Button>
                        </AlertDialogTrigger>
                         <AlertDialogContent>
                            <AlertDialogHeader><AlertDialogTitle>¿Estás seguro?</AlertDialogTitle><AlertDialogDescription>Esta acción limpiará todos los datos del formulario.</AlertDialogDescription></AlertDialogHeader>
                            <AlertDialogFooter><AlertDialogCancel>Cancelar</AlertDialogCancel><AlertDialogAction onClick={handleClearForm}>Sí, limpiar</AlertDialogAction></AlertDialogFooter>
                        </AlertDialogContent>
                    </AlertDialog>
                </div>
            </div>
             <div className="grupo-input">
                <Label>Fecha de Mantenimiento</Label>
                 <FormField control={control} name="fechaMantenimiento" render={({ field }) => ( <DatePicker date={field.value ? new Date(field.value) : undefined} setDate={field.onChange} /> )}/>
            </div>
        </div>
        
        <Card>
            <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle>Equipos del Mantenimiento</CardTitle>
                 <Dialog open={isCatalogManagerOpen} onOpenChange={setIsCatalogManagerOpen}>
                    <DialogTrigger asChild>
                        <Button type="button" variant="outline" size="sm"><Settings className="mr-2 h-4 w-4"/>Catálogo</Button>
                    </DialogTrigger>
                    <DialogContent className="max-w-4xl">
                        <CatalogManager open={isCatalogManagerOpen} tiposDeEquipo={tiposDeEquipo} modelsByBrand={modelsByBrand} onSave={handleSaveCatalog} onCancel={() => setIsCatalogManagerOpen(false)} />
                    </DialogContent>
                </Dialog>
            </CardHeader>
            <CardContent>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
                    {tiposEquipoDisponibles.map(tipoInfo => {
                        const isSelected = !!watch('equipos')?.some(e => e.tipo === tipoInfo.id);
                        return (
                             <label key={tipoInfo.id} className={cn("tarjeta-selector", isSelected && "selected")}>
                                <input type="checkbox" checked={isSelected} onChange={(e) => handleTipoSelection(tipoInfo.id, e.target.checked)} />
                                <div className="contenido-tarjeta"><div className="icono-flotante">{React.createElement(tipoInfo.icon)}</div><span className="titulo-tarjeta">{tipoInfo.label}</span><div className="check-estado">✓</div></div>
                            </label>
                        )
                    })}
                </div>

                {fields.length > 0 && <div className="mt-6">
                    <Tabs
                        orientation="vertical"
                        value={activeTab}
                        onValueChange={setActiveTab}
                        className="flex flex-col md:flex-row gap-4 h-full"
                    >
                        <TabsList className="flex md:flex-col justify-start h-auto p-2 border-b md:border-b-0 md:border-r bg-muted/50 rounded-lg w-full md:w-56">
                            {equiposSeleccionados.map((equipo, index) => {
                                const Icon = tiposEquipoDisponibles.find(i => i.id === equipo.tipo)?.icon || Package;
                                return (
                                <TabsTrigger key={index} value={equipo.tipo} className="justify-start w-full gap-2 text-sm">
                                    <Icon className="h-4 w-4"/> {equipo.tipo}
                                </TabsTrigger>
                            )})}
                        </TabsList>
                        <div className="flex-1">
                            {equiposSeleccionados.map((field, index) => {
                                const tipoEquipo = watch(`equipos.${index}.tipo`)?.toUpperCase() || '';
                                const marcaEquipo = watch(`equipos.${index}.marca`)?.toUpperCase() || '';
                                const availableBrands = tipoEquipo ? Object.keys(modelsByBrand[tipoEquipo] || {}) : [];
                                const availableModels = tipoEquipo && marcaEquipo ? modelsByBrand[tipoEquipo]?.[marcaEquipo] || [] : [];
                                const tiposOptions = tiposDeEquipo.map(o => ({label:o, value: o}));
                                const brandsOptions = availableBrands.map(o => ({label:o, value: o}));
                                const modelsOptions = availableModels.map(o => ({label: o, value: o}));

                                return (
                                <TabsContent key={index} value={field.tipo} className="m-0">
                                    <div className="space-y-4">
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-end">
                                            <FormField control={control} name={`equipos.${index}.marca`} render={({ field: marcaField }) => ( <FormItem><FormLabel className="text-xs">Marca</FormLabel><Combobox options={brandsOptions} value={marcaField.value || ''} onChange={(value) => { marcaField.onChange(value); setValue(`equipos.${index}.modelo`, ''); }} placeholder="Seleccionar..." disabled={!tipoEquipo}/></FormItem> )}/>
                                            <FormField control={control} name={`equipos.${index}.modelo`} render={({ field: modeloField }) => ( <FormItem><FormLabel className="text-xs">Modelo</FormLabel><Combobox options={modelsOptions} value={modeloField.value || ''} onChange={modeloField.onChange} placeholder="Seleccionar..." disabled={!marcaEquipo}/></FormItem> )}/>
                                        </div>
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-end">
                                            <FormField control={control} name={`equipos.${index}.serial`} render={({ field: formField }) => ( <FormItem><FormLabel className="text-xs">Serial</FormLabel><div className="flex items-center gap-2"><FormControl><Input {...formField} className="input-redondo" value={formField.value || ''} disabled={isSearching} onKeyDown={e => e.key === 'Enter' && handleSearchBySerial(index)}/></FormControl><Button type="button" variant="outline" size="icon" onClick={() => handleSearchBySerial(index)} disabled={isSearching} className="h-11 w-11">{isSearching ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}</Button></div></FormItem> )}/>
                                            <FormField control={control} name={`equipos.${index}.placa`} render={({ field }) => (<FormItem><FormLabel className="text-xs">Placa</FormLabel><FormControl><Input {...field} className="input-redondo" value={field.value || ''} /></FormControl></FormItem>)}/>
                                        </div>
                                        {/* Accesorios específicos para CPU/Laptop */}
                                        { (field.tipo === 'CPU' || field.tipo === 'LAPTOP') && (
                                            <Accordion type="single" collapsible>
                                                <AccordionItem value="accesorios">
                                                    <AccordionTrigger className="text-sm">Accesorios Adicionales</AccordionTrigger>
                                                    <AccordionContent className="pt-2">
                                                        {/* Aquí irían los campos para accesorios si se necesitaran */}
                                                        <p className="text-xs text-muted-foreground">Funcionalidad de accesorios específicos en desarrollo.</p>
                                                    </AccordionContent>
                                                </AccordionItem>
                                            </Accordion>
                                        )}
                                    </div>
                                </TabsContent>
                                )
                            })}
                        </div>
                    </Tabs>
                </div>}
            </CardContent>
        </Card>
      </div>
    );
};

const Step2 = ({ form, readOnly }: { form: UseFormReturn<ActaData>, readOnly?: boolean }) => {
    const { control } = form;
    return (
        <div className="main-wrapper">
             <div className="stepper">
                <div className="step done"><div className="step-circle">✓</div>Configuración</div>
                <div className="step active"><div className="step-circle">2</div>Checklists</div>
                <div className="step"><div className="step-circle">3</div>Firma y Envío</div>
            </div>
            <Card>
                <CardContent className="p-0">
                     <Tabs defaultValue="hardware" orientation="vertical" className="flex flex-col md:flex-row h-full min-h-[500px]">
                        <TabsList className="flex md:flex-col justify-start h-auto p-2 border-b md:border-b-0 md:border-r bg-muted/50 rounded-none w-full md:w-64">
                            <TabsTrigger value="hardware" className="justify-start w-full gap-2"><ClipboardList className="h-4 w-4"/>Hardware/Software</TabsTrigger>
                            <TabsTrigger value="conectividad" className="justify-start w-full gap-2"><ShieldCheck className="h-4 w-4"/>Conectividad</TabsTrigger>
                            <TabsTrigger value="capacitacion" className="justify-start w-full gap-2"><HeartPulse className="h-4 w-4"/>Capacitación</TabsTrigger>
                            <TabsTrigger value="evidencias" className="justify-start w-full gap-2"><FileText className="h-4 w-4"/>Evidencias</TabsTrigger>
                        </TabsList>
                        <div className="flex-1 p-4">
                            <TabsContent value="hardware" className="m-0"><TaskTableComponent tasks={hardwareSoftwareTasksList} form={form} fieldNamePrefix="hardwareSoftwareTasks" readOnly={readOnly}/></TabsContent>
                            <TabsContent value="conectividad" className="m-0"><TaskTableComponent tasks={conectividadTasksList} form={form} fieldNamePrefix="conectividadTasks" readOnly={readOnly}/></TabsContent>
                            <TabsContent value="capacitacion" className="m-0"><TaskTableComponent tasks={capacitacionTasksList} form={form} fieldNamePrefix="capacitacionTasks" readOnly={readOnly}/></TabsContent>
                            <TabsContent value="evidencias" className="m-0"><TaskTableComponent tasks={evidenciasTasksList} form={form} fieldNamePrefix="evidenciasTasks" readOnly={readOnly}/></TabsContent>
                        </div>
                    </Tabs>
                </CardContent>
            </Card>
        </div>
    );
}

const Step3 = ({ control, readOnly }: { control: UseFormReturn<ActaData>['control'], readOnly?: boolean }) => {
    return (
        <div className="main-wrapper">
            <div className="stepper">
                <div className="step done"><div className="step-circle">✓</div>Configuración</div>
                <div className="step done"><div className="step-circle">✓</div>Checklists</div>
                <div className="step active"><div className="step-circle">3</div>Firma y Envío</div>
            </div>
            <div className="space-y-6">
                <Card>
                  <CardHeader><CardTitle className="text-base">Observaciones del Mantenimiento</CardTitle></CardHeader>
                  <CardContent>
                     <FormField control={control} name="observaciones" render={({ field }) => (<FormItem><FormControl><Textarea {...field} rows={5} placeholder="Añadir observaciones..." readOnly={readOnly} /></FormControl><FormMessage /></FormItem>)} />
                  </CardContent>
                </Card>
                 <Card>
                    <CardHeader><CardTitle className="text-base">Firmas de Conformidad</CardTitle></CardHeader>
                    <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <SignatureField label="Recibí a conformidad:" nameFieldName="firmaRecibiNombre" ccField={null} signatureFieldName="firmaRecibiFirma" isReadOnly={readOnly} control={control}/>
                        <SignatureField label="Entregué a conformidad:" nameFieldName="firmaEntregaNombre" ccField={null} signatureFieldName="firmaEntregaFirma" isReadOnly={readOnly} control={control}/>
                    </CardContent>
                 </Card>
            </div>
        </div>
    );
};


const TaskTableComponent = ({ 
  tasks, 
  form,
  fieldNamePrefix,
  readOnly,
}: { 
  tasks: string[], 
  form: UseFormReturn<ActaData>, 
  fieldNamePrefix: keyof ActaData,
  readOnly?: boolean,
}) => {
  return (
    <FormProvider {...form}>
      <div className="space-y-2">
        {tasks.map((task) => {
          const taskKey = sanitizeTaskKey(task) as any;
          const aplicaPath = `${fieldNamePrefix}.${taskKey}.aplica` as const;
          const noAplicaPath = `${fieldNamePrefix}.${taskKey}.noAplica` as const;

          return (
            <div key={task} className="flex flex-col sm:flex-row items-start sm:items-center justify-between p-2 border rounded-md hover:bg-muted/50">
              <p className="flex-1 text-sm text-foreground mb-2 sm:mb-0">{task}</p>
              <div className="flex gap-4 sm:gap-6 shrink-0">
                <FormField
                  control={form.control}
                  name={aplicaPath}
                  render={({ field }) => (
                    <FormItem className="flex items-center space-x-2 space-y-0">
                      <FormLabel className="text-xs font-normal" htmlFor={`aplica-${taskKey}`}>Aplica</FormLabel>
                      <FormControl>
                        {readOnly ? (
                            <div className="font-bold">{field.value && 'X'}</div>
                          ) : (
                            <Checkbox
                              id={`aplica-${taskKey}`}
                              checked={field.value}
                              onCheckedChange={(checked) => {
                                field.onChange(checked);
                                if (checked) {
                                  form.setValue(noAplicaPath, false);
                                }
                              }}
                            />
                          )}
                      </FormControl>
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name={noAplicaPath}
                  render={({ field }) => (
                    <FormItem className="flex items-center space-x-2 space-y-0">
                      <FormLabel className="text-xs font-normal" htmlFor={`noAplica-${taskKey}`}>No Aplica</FormLabel>
                      <FormControl>
                        {readOnly ? (
                            <div className="font-bold">{field.value && 'X'}</div>
                          ) : (
                            <Checkbox
                              id={`noAplica-${taskKey}`}
                              checked={field.value}
                              onCheckedChange={(checked) => {
                                field.onChange(checked);
                                if (checked) {
                                  form.setValue(aplicaPath, false);
                                }
                              }}
                            />
                          )}
                      </FormControl>
                    </FormItem>
                  )}
                />
              </div>
            </div>
          );
        })}
      </div>
    </FormProvider>
  );
};

const defaultFormValues: Partial<ActaData> = {
  equipos: []
};


export function ActaForm({ initialData, readOnly = false, onSaveDraft, onFinalize, isLoading = false, userNameForSignature, actaId }: ActaFormProps) {
  const form = useForm<ActaData>({
    resolver: zodResolver(ActaDataSchema),
    defaultValues: defaultFormValues,
    mode: 'onChange',
  });
  const { toast } = useToast();
  
  const [step, setStep] = useState(0);
  const [isSearching, setIsSearching] = useState(false);
  const [modelsByBrand, setModelsByBrand] = useState<ModelsByBrandByType>({});
  const [tiposDeEquipo, setTiposDeEquipo] = useState<string[]>([]);
  
  const { watch, setValue, getValues, trigger, reset, control } = form;
  const { replace } = useFieldArray({ control, name: "equipos" });
  const nombreUsuario = watch('nombreUsuario');
  
  useEffect(() => {
    if (initialData) {
        const dataToReset: Partial<ActaData> = {
            ...defaultFormValues,
            ...initialData,
            fechaMantenimiento: initialData.fechaMantenimiento ? new Date(initialData.fechaMantenimiento).toISOString() : new Date().toISOString(),
            equipos: initialData.equipos?.map(e => ({ ...e, marca: e.marca || '' })) || [],
        };
        reset(dataToReset as ActaData);
    }
  }, [initialData, reset]);

  const stepsFields: (keyof ActaData)[][] = [
      ['nombreUsuario', 'cedula', 'cargo', 'sede', 'equipos'],
      ['hardwareSoftwareTasks', 'conectividadTasks', 'capacitacionTasks', 'evidenciasTasks'],
      ['observaciones', 'firmaRecibiNombre', 'firmaEntregaNombre', 'firmaRecibiFirma', 'firmaEntregaFirma']
  ];

  const nextStep = async () => {
      const fieldsToValidate = stepsFields[step];
      const isValid = await trigger(fieldsToValidate as any, { shouldFocus: true });
      if (isValid) {
          setStep((prev) => Math.min(prev + 1, 2));
      }
  };
  const prevStep = () => setStep((prev) => Math.max(prev - 1, 0));

  useEffect(() => {
    if (!readOnly && userNameForSignature) {
        setValue('firmaEntregaNombre', userNameForSignature, { shouldValidate: true });
    }
  }, [userNameForSignature, readOnly, setValue]);

    useEffect(() => {
        async function fetchModelsAndTypes() {
            if (readOnly) return;
            try {
                const equipos = await getInventarioEquipos();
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
                
                 for (const tipo in groupedModels) {
                    for (const marca in groupedModels[tipo]) {
                        groupedModels[tipo][marca].sort();
                    }
                }

                setModelsByBrand(groupedModels);
                setTiposDeEquipo(Array.from(typesSet).sort());

            } catch (error) {
                console.error("Failed to fetch inventory data for catalog:", error);
                toast({ title: "Error", description: "No se pudieron cargar los datos del catálogo de inventario.", variant: "destructive" });
            }
        }
        fetchModelsAndTypes();
    }, [readOnly, toast]);


  useEffect(() => {
    if(!readOnly) {
      setValue('firmaRecibiNombre', nombreUsuario || '', { shouldValidate: true });
    }
  }, [nombreUsuario, readOnly, setValue]);

  const handleSearchByCedula = async () => {
    const cedula = getValues('cedula');
    if (!cedula || cedula.trim() === '') {
        toast({ title: "Cédula Vacía", description: "Por favor, ingrese un número de cédula para buscar.", variant: "destructive" });
        return;
    }

    setIsSearching(true);
    try {
        const latestActa = await getActasByCedula(cedula);
        if (latestActa) {
            reset({ ...defaultFormValues, ...latestActa });
            replace(latestActa.equipos || []);
        } else {
            const inventarioItems = await getInventarioEquiposByCedula(cedula);
            if (inventarioItems.length > 0) {
                const mainItem = inventarioItems[0];
                setValue('nombreUsuario', mainItem.usuarioAsignado || '', { shouldValidate: true });
                setValue('cedula', mainItem.cedula || '', { shouldValidate: true });
                setValue('cargo', mainItem.cargo || '', { shouldValidate: true });
                setValue('sede', mainItem.ubicacion || '', { shouldValidate: true });

                const equiposACargar = inventarioItems.map(item => ({
                    tipo: item.tipo?.toUpperCase() || '',
                    marca: item.marca?.toUpperCase() || '',
                    modelo: item.modelo?.toUpperCase() || '',
                    serial: item.serial || '',
                    placa: item.placa || ''
                })).filter(e => e.tipo && tiposDeEquipo.includes(e.tipo as any));

                replace(equiposACargar as any);
            } else {
                toast({ title: "No se encontraron datos", description: "No se encontró ningún registro previo con esa cédula.", variant: "default" });
            }
        }
    } catch (error) {
        console.error("Error searching by cedula:", error);
        toast({ title: "Error de Búsqueda", description: "Ocurrió un error al buscar.", variant: "destructive" });
    } finally {
        setIsSearching(false);
    }
  };


  const handleSearchBySerial = async (index: number) => {
    const serial = getValues(`equipos.${index}.serial`);
    if (!serial || serial.trim() === '') {
        toast({ title: "Serial Vacío", description: "Por favor, ingrese un número de serial para buscar.", variant: "destructive" });
        return;
    }

    setIsSearching(true);
    try {
        const acta = await findLatestActaBySerial(serial);
        if (acta) {
            reset(acta); // This will update the entire form, including equipos.
        } else {
            const inventarioItem = await findInventarioBySerial(serial);
            if (inventarioItem) {
                setValue('nombreUsuario', inventarioItem.usuarioAsignado || '', { shouldValidate: true });
                setValue('cedula', inventarioItem.cedula || '', { shouldValidate: true });
                setValue('cargo', inventarioItem.cargo || '', { shouldValidate: true });
                setValue('sede', inventarioItem.ubicacion || '', { shouldValidate: true });
                
                const currentEquipos = getValues('equipos');
                currentEquipos[index] = { ...currentEquipos[index], ...inventarioItem };
                replace(currentEquipos);

            } else {
                toast({ title: "No se encontraron datos", description: "No se encontró ningún acta o equipo en inventario con ese serial.", variant: "default" });
            }
        }
    } catch (error) {
        console.error("Error searching by serial:", error);
        toast({ title: "Error de Búsqueda", description: "Ocurrió un error al buscar el serial.", variant: "destructive" });
    } finally {
        setIsSearching(false);
    }
  };

  if (readOnly) {
    const currentActaData = getValues() as ActaData;
    const previewData = { ...currentActaData, fechaMantenimiento: currentActaData.fechaMantenimiento ? new Date(currentActaData.fechaMantenimiento).toISOString() : null, };
    return <MantenimientoPreview acta={previewData as ActaData} />;
  }
  
  return (
    <FormProvider {...form}>
      <form className="space-y-4">
        <div className="mt-6">
          {step === 0 && <Step1 form={form} handleSearchByCedula={handleSearchByCedula} handleSearchBySerial={handleSearchBySerial} isSearching={isSearching} modelsByBrand={modelsByBrand} setModelsByBrand={setModelsByBrand} tiposDeEquipo={tiposDeEquipo} setTiposDeEquipo={setTiposDeEquipo} />}
          {step === 1 && <Step2 form={form} readOnly={readOnly} />}
          {step === 2 && <Step3 readOnly={readOnly} control={form.control} />}
        </div>
        
        <div className="footer-nav">
             <Button type="button" variant="outline" onClick={prevStep} disabled={step === 0 || isLoading} className="btn-back">
                <ArrowLeft className="mr-2 h-4 w-4"/>
                Anterior
            </Button>
            {step < 2 && (
                <Button type="button" onClick={nextStep} disabled={isLoading} className="btn-next">
                    Siguiente <ArrowRight className="ml-2 h-4 w-4"/>
                </Button>
            )}
            {step === 2 && !readOnly && (
                <div className="flex justify-end gap-2">
                    {onSaveDraft && (
                        <Button type="button" onClick={form.handleSubmit(data => onSaveDraft(data, 'Borrador'))} disabled={isLoading} className="btn-next">
                            {isLoading ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Guardando...</> : <><Save className="mr-2 h-4 w-4"/>Guardar Borrador</>}
                        </Button>
                    )}
                    {onFinalize && (
                        <Button type="button" onClick={form.handleSubmit(data => onFinalize(data, 'Finalizado'))} disabled={isLoading} className="btn-submit">
                            {isLoading ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Finalizando...</> : <><FileSignature className="mr-2 h-4 w-4"/>Guardar y Finalizar</>}
                        </Button>
                    )}
                </div>
            )}
        </div>
      </form>
    </FormProvider>
  );
}

    