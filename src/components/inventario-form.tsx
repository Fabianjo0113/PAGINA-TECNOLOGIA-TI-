
"use client";

import React, { useEffect, useMemo, useState } from 'react';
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
import { Loader2, Save, PlusCircle, Trash2, ArrowLeft, ArrowRight, Edit, Settings, Pencil, Laptop, Monitor, Printer, Scan, Cpu, Server, HardDrive, MemoryStick, MapPin, Building, User, Calendar, ShieldCheck, Info, Package } from 'lucide-react';
import { regions } from '@/lib/regional-data';
import { DatePicker } from '@/components/ui/date-picker';
import { Card, CardHeader, CardTitle, CardContent, CardDescription, CardFooter } from './ui/card';
import { regionalData } from '@/lib/nomenclatura-data';
import { dependenciaOptions } from '@/lib/options';
import { ScrollArea } from './ui/scroll-area';
import { equipoTipos, equipoMarcas, equipoEstados, sistemaOperativoOptions, processorOptions, memoryOptions } from '@/lib/schema';
import { Dialog, DialogContent, DialogTrigger, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogClose } from './ui/dialog';
import { cn } from '@/lib/utils';
import { Badge } from './ui/badge';
import { format } from 'date-fns';
import { Separator } from './ui/separator';
import { Avatar, AvatarFallback } from './ui/avatar';


interface InventarioFormProps {
    initialData?: Partial<InventarioEquipoData> & { id?: string };
    onSuccess: () => void;
    readOnly?: boolean;
    onModeChange?: (mode: 'view' | 'edit' | 'add') => void;
}

type ModelsByBrandByType = Record<string, Record<string, string[]>>;

const getIconForDeviceType = (type?: string) => {
    if (!type) return Package;
    const lowerType = type.toLowerCase();
    if (lowerType.includes('laptop') || lowerType.includes('portatil')) return Laptop;
    if (lowerType.includes('escritorio') || lowerType.includes('todo en uno')) return Monitor;
    if (lowerType.includes('impresora')) return Printer;
    if (lowerType.includes('escaner')) return Scan;
    if (lowerType.includes('servidor')) return Server;
    if (lowerType.includes('cpu')) return Cpu;
    return Package;
};

const InfoRow = ({ label, value, icon: Icon, fullWidth = false, className }: { label: string, value: React.ReactNode, icon?: React.ElementType, fullWidth?: boolean, className?: string }) => (
    <div className={cn("flex flex-col space-y-1", fullWidth && "md:col-span-full", className)}>
        <span className="text-xs font-semibold text-muted-foreground flex items-center gap-1.5">
            {Icon && <Icon className="h-3.5 w-3.5" />}
            {label}
        </span>
        <span className="text-sm text-foreground break-words">{value || <span className="italic text-muted-foreground">No especificado</span>}</span>
    </div>
);


const ViewModeDisplay = ({ item, onModeChange }: { item: Partial<InventarioEquipoData>, onModeChange?: (mode: 'edit') => void }) => {
    const DeviceIcon = getIconForDeviceType(item.tipo);
    const [activeTab, setActiveTab] = useState('general');

    const formatDate = (date: any) => {
        if (!date) return null;
        try {
            return format(new Date(date), 'dd/MM/yyyy');
        } catch {
            return "Fecha inválida";
        }
    };
    
    const renderContent = () => {
        switch(activeTab) {
            case 'general':
                return (
                    <Card>
                        <CardHeader><CardTitle className="text-base">Información del Equipo</CardTitle></CardHeader>
                        <CardContent className="grid grid-cols-1 md:grid-cols-4 gap-x-6 gap-y-4 text-sm">
                            <InfoRow label="Serial" value={item.serial} />
                            <InfoRow label="Placa" value={item.placa} />
                            <InfoRow label="Marca" value={item.marca} />
                            <InfoRow label="Modelo" value={item.modelo} />
                        </CardContent>
                    </Card>
                );
            case 'asignacion':
                return (
                    <Card>
                        <CardHeader><CardTitle className="text-base">Asignación y Ubicación</CardTitle></CardHeader>
                        <CardContent className="grid grid-cols-1 md:grid-cols-3 gap-x-6 gap-y-4 text-sm">
                            <InfoRow label="Usuario Asignado" value={item.usuarioAsignado} icon={User} className="md:col-span-2" />
                            <InfoRow label="Cédula" value={item.cedula} />
                            <InfoRow label="Regional" value={item.regional} icon={MapPin}/>
                            <InfoRow label="Ubicación / Sede" value={item.ubicacion} icon={Building} />
                            <InfoRow label="Área / Dependencia" value={item.area} />
                        </CardContent>
                    </Card>
                );
            case 'dispositivos':
                 if (!item.dispositivosAdicionales || item.dispositivosAdicionales.length === 0) {
                    return <Card><CardHeader><CardTitle>Dispositivos Adicionales</CardTitle></CardHeader><CardContent><p className="text-muted-foreground text-sm">Este equipo no tiene dispositivos adicionales registrados.</p></CardContent></Card>
                 }
                return (
                    <Card>
                        <CardHeader><CardTitle className="text-base">Dispositivos Adicionales</CardTitle></CardHeader>
                        <CardContent className="space-y-4">
                            {item.dispositivosAdicionales.map((device, index) => {
                                const DeviceIcon = getIconForDeviceType(device.tipo);
                                return (
                                    <div key={index} className="p-4 border rounded-lg bg-muted/50">
                                        <div className="flex items-center gap-3 font-semibold mb-3">
                                            <DeviceIcon className="h-5 w-5 text-primary" />
                                            <span className="text-lg">{device.tipo || 'Dispositivo'}</span>
                                        </div>
                                        <div className="grid grid-cols-2 md:grid-cols-4 gap-x-4 gap-y-2 text-sm">
                                            <InfoRow label="Marca" value={device.marca} />
                                            <InfoRow label="Modelo" value={device.modelo} />
                                            <InfoRow label="Serial" value={device.serial} />
                                            <InfoRow label="Placa" value={device.placa} />
                                        </div>
                                    </div>
                                )
                            })}
                        </CardContent>
                    </Card>
                );
            case 'especificaciones':
                 return (
                    <Card>
                        <CardHeader><CardTitle className="text-base">Especificaciones y Fechas</CardTitle></CardHeader>
                        <CardContent className="space-y-6">
                            <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-x-6 gap-y-4 text-sm">
                                <InfoRow label="Sistema Operativo" value={item.sistemaOperativo} />
                                <InfoRow label="Procesador" value={item.processorType} icon={Cpu}/>
                                <InfoRow label="Memoria RAM" value={item.memoria} icon={MemoryStick} />
                                <InfoRow label="Dirección IP" value={item.ip} />
                                <InfoRow label="Fecha de Compra" value={formatDate(item.fechaCompra)} icon={Calendar}/>
                                <InfoRow label="Vencimiento Garantía" value={formatDate(item.fechaGarantia)} icon={ShieldCheck}/>
                            </div>
                            <div className="grid grid-cols-1 lg:grid-cols-2 gap-x-6 gap-y-4 text-sm">
                                <InfoRow label="Observaciones" value={item.observaciones} icon={Info} className="lg:col-span-1"/>
                                <InfoRow label="Notas Internas" value={item.notas} className="lg:col-span-1"/>
                            </div>
                        </CardContent>
                    </Card>
                 );
            default:
                return null;
        }
    }
    
    const navItems = [
        { id: 'general', label: 'Info. General', icon: Package },
        { id: 'asignacion', label: 'Asignación', icon: User },
        { id: 'dispositivos', label: 'Dispositivos', icon: Cpu },
        { id: 'especificaciones', label: 'Especificaciones', icon: Settings }
    ];

    return (
        <div className="space-y-4">
            <header className="flex items-start gap-4">
                 <Avatar className="h-16 w-16 rounded-md border bg-muted">
                    <AvatarFallback className="rounded-md bg-primary/10 text-primary">
                        <DeviceIcon className="h-8 w-8" />
                    </AvatarFallback>
                </Avatar>
                <div>
                    <h2 className="text-2xl font-bold">{item.nombreEquipo}</h2>
                    <div className="flex items-center gap-2">
                        <Badge variant="outline">{item.tipo}</Badge>
                        <Badge variant="secondary">{item.estado}</Badge>
                    </div>
                </div>
                 {onModeChange && (
                    <Button onClick={() => onModeChange('edit')} size="sm" className="ml-auto">
                        <Pencil className="mr-2 h-4 w-4"/>
                        Editar
                    </Button>
                )}
            </header>
            <Separator />
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                <aside className="md:col-span-1">
                     <nav className="flex flex-col gap-2">
                        {navItems.map(navItem => (
                            <Button
                                key={navItem.id}
                                variant={activeTab === navItem.id ? 'secondary' : 'ghost'}
                                className="justify-start gap-2"
                                onClick={() => setActiveTab(navItem.id)}
                            >
                                <navItem.icon className="h-4 w-4" />
                                {navItem.label}
                            </Button>
                        ))}
                    </nav>
                </aside>
                <main className="md:col-span-3">
                    {renderContent()}
                </main>
            </div>
        </div>
    )
}


const CatalogManager = ({ tiposDeEquipo, modelsByBrand, onSave, onCancel }: { tiposDeEquipo: string[], modelsByBrand: ModelsByBrandByType, onSave: (newTipos: string[], newModels: ModelsByBrandByType) => void, onCancel: () => void }) => {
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
        setLocalTipos(tiposDeEquipo);
        setLocalModels(modelsByBrand);
    }, [tiposDeEquipo, modelsByBrand]);
    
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
                
                <div className="flex flex-col border rounded-lg h-full">
                    <h3 className="font-semibold text-center p-2 border-b bg-muted text-sm">Tipos de Equipo</h3>
                    <div className="p-2 border-b">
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
                
                
                <div className="flex flex-col border rounded-lg h-full">
                     <h3 className="font-semibold text-center p-2 border-b bg-muted text-sm">Marcas ({selectedTipo || 'N/A'})</h3>
                     <div className="p-2 border-b">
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
                
                
                 <div className="flex flex-col border rounded-lg h-full">
                     <h3 className="font-semibold text-center p-2 border-b bg-muted text-sm">Modelos ({selectedMarca || 'N/A'})</h3>
                     <div className="p-2 border-b">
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


const Step1 = ({ form, readOnly }: { form: any, readOnly: boolean }) => {
    const { toast } = useToast();
    const [modelsByBrand, setModelsByBrand] = useState<ModelsByBrandByType>({});
    const [tiposDeEquipo, setTiposDeEquipo] = useState<string[]>([]);
    const [isCatalogManagerOpen, setIsCatalogManagerOpen] = useState(false);

    useEffect(() => {
        async function fetchModelsAndTypes() {
            if (readOnly) return;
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


    const handleSaveCatalog = (newTipos: string[], newModels: ModelsByBrandByType) => {
        setTiposDeEquipo(newTipos);
        setModelsByBrand(newModels);
        toast({ title: 'Catálogo Actualizado', description: 'Los cambios se han guardado temporalmente.'});
        setIsCatalogManagerOpen(false);
    };

    const { control, watch, setValue } = form;

    const tipoEquipo = watch(`tipo`)?.toUpperCase() || '';
    const marcaEquipo = watch(`marca`)?.toUpperCase() || '';
    const availableBrands = tipoEquipo ? Object.keys(modelsByBrand[tipoEquipo] || {}) : [];
    const availableModels = tipoEquipo && marcaEquipo ? modelsByBrand[tipoEquipo]?.[marcaEquipo] || [] : [];
    
    return (
    <Card>
        <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Información del Equipo Principal</CardTitle>
            {!readOnly && (
                <Dialog open={isCatalogManagerOpen} onOpenChange={setIsCatalogManagerOpen}>
                    <DialogTrigger asChild>
                        <Button type="button" variant="outline" size="sm">
                            <Settings className="mr-2 h-4 w-4" />
                            Gestionar Catálogo
                        </Button>
                    </DialogTrigger>
                    <DialogContent className="max-w-4xl">
                        <CatalogManager 
                            tiposDeEquipo={tiposDeEquipo} 
                            modelsByBrand={modelsByBrand} 
                            onSave={handleSaveCatalog}
                            onCancel={() => setIsCatalogManagerOpen(false)}
                        />
                    </DialogContent>
                </Dialog>
            )}
        </CardHeader>
        <CardContent className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <FormField control={form.control} name="nombreEquipo" render={({ field }) => ( <FormItem className="lg:col-span-2"><FormLabel>Nombre del Equipo</FormLabel><FormControl><Input {...field} disabled={readOnly} /></FormControl><FormMessage /></FormItem> )} />
            <FormField control={form.control} name="placa" render={({ field }) => ( <FormItem><FormLabel>Placa</FormLabel><FormControl><Input {...field} disabled={readOnly} /></FormControl><FormMessage /></FormItem> )} />
            <FormField control={form.control} name="serial" render={({ field }) => ( <FormItem><FormLabel>Serial</FormLabel><FormControl><Input {...field} disabled={readOnly} /></FormControl><FormMessage /></FormItem> )} />
            <FormField control={control} name={`tipo`} render={({ field: tipoField }) => ( 
                <FormItem>
                    <FormLabel>Tipo de Equipo</FormLabel>
                    <Select onValueChange={(value) => { tipoField.onChange(value); setValue(`marca`, ''); setValue(`modelo`, ''); }} value={tipoField.value} disabled={readOnly}>
                        <FormControl><SelectTrigger><SelectValue placeholder="Seleccionar..." /></SelectTrigger></FormControl>
                        <SelectContent>{tiposDeEquipo.map(o => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent>
                    </Select>
                    <FormMessage />
                </FormItem> 
            )}/>
            <FormField control={control} name={`marca`} render={({ field: marcaField }) => ( 
                <FormItem>
                    <FormLabel>Marca</FormLabel>
                    <Select onValueChange={(value) => { marcaField.onChange(value); setValue(`modelo`, ''); }} value={marcaField.value} disabled={readOnly || !tipoEquipo}>
                        <FormControl><SelectTrigger><SelectValue placeholder="Seleccionar..." /></SelectTrigger></FormControl>
                        <SelectContent>{availableBrands.map(o => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent>
                    </Select>
                    <FormMessage />
                </FormItem> 
            )}/>
            <FormField control={control} name={`modelo`} render={({ field: modeloField }) => (
                <FormItem className="lg:col-span-2">
                    <FormLabel>Modelo</FormLabel>
                    <Select onValueChange={modeloField.onChange} value={modeloField.value} disabled={readOnly || !marcaEquipo}>
                        <FormControl><SelectTrigger><SelectValue placeholder="Seleccionar..." /></SelectTrigger></FormControl>
                        <SelectContent>{availableModels.map(m => <SelectItem key={m} value={m}>{m}</SelectItem>)}</SelectContent>
                    </Select>
                    <FormMessage />
                </FormItem>
            )}/>
        </CardContent>
    </Card>
  );
};

const Step2 = ({ form, readOnly }: { form: any, readOnly: boolean }) => {
    const municipioOptions = useMemo(() => [...new Set(regionalData.map(item => item.municipio.trim()))].sort().map(m => ({ label: m, value: m })), []);
    const regionOptions = useMemo(() => regions.filter(r => r.slug !== 'general').flatMap(region => region.subRegions ? region.subRegions.map(sub => ({ label: sub.name, value: sub.name })) : { label: region.name, value: region.name }), []);
    return(
        <Card>
            <CardHeader><CardTitle>Asignación y Ubicación</CardTitle></CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                <FormField control={form.control} name="usuarioAsignado" render={({ field }) => ( <FormItem className="lg:col-span-2"><FormLabel>Usuario Asignado</FormLabel><FormControl><Input {...field} disabled={readOnly} /></FormControl><FormMessage /></FormItem> )}/>
                <FormField control={form.control} name="cedula" render={({ field }) => ( <FormItem><FormLabel>Cédula</FormLabel><FormControl><Input {...field} disabled={readOnly} /></FormControl><FormMessage /></FormItem> )}/>
                <FormField control={form.control} name="regional" render={({ field }) => ( <FormItem><FormLabel>Regional</FormLabel><Select onValueChange={field.onChange} value={field.value} disabled={readOnly}><FormControl><SelectTrigger><SelectValue placeholder="Seleccionar..." /></SelectTrigger></FormControl><SelectContent>{regionOptions.map(o => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}</SelectContent></Select><FormMessage /></FormItem> )} />
                <FormField control={form.control} name="ubicacion" render={({ field }) => (<FormItem><FormLabel>Ubicación (Sede/Municipio)</FormLabel><Select onValueChange={field.onChange} value={field.value} disabled={readOnly}><FormControl><SelectTrigger><SelectValue placeholder="Seleccionar..." /></SelectTrigger></FormControl><SelectContent><ScrollArea className="h-[200px]">{municipioOptions.map(m => <SelectItem key={m.value} value={m.value}>{m.label}</SelectItem>)}</ScrollArea></SelectContent></Select><FormMessage /></FormItem>)} />
                <FormField control={form.control} name="area" render={({ field }) => (<FormItem><FormLabel>Área</FormLabel><Select onValueChange={field.onChange} value={field.value} disabled={readOnly}><FormControl><SelectTrigger><SelectValue placeholder="Seleccionar..." /></SelectTrigger></FormControl><SelectContent>{dependenciaOptions.map((option) => (<SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>))}</SelectContent></Select><FormMessage /></FormItem>)}/>
            </CardContent>
        </Card>
    );
};

const Step3 = ({ form, readOnly }: { form: any, readOnly: boolean }) => {
    const { control, watch, setValue } = form;
    const { fields, append, remove } = useFieldArray({
      control,
      name: "dispositivosAdicionales",
    });

    const { toast } = useToast();
    const [modelsByBrand, setModelsByBrand] = useState<ModelsByBrandByType>({});
    const [tiposDeEquipo, setTiposDeEquipo] = useState<string[]>([]);

    useEffect(() => {
        async function fetchModelsAndTypes() {
            if (readOnly) return;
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

    return (
        <div className="space-y-4">
            <Card>
                <CardHeader><CardTitle>Especificaciones y Fechas</CardTitle></CardHeader>
                <CardContent className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                        <FormField control={form.control} name="estado" render={({ field }) => ( <FormItem><FormLabel>Estado</FormLabel><Select onValueChange={field.onChange} value={field.value} disabled={readOnly}><FormControl><SelectTrigger><SelectValue placeholder="Seleccionar..." /></SelectTrigger></FormControl><SelectContent>{equipoEstados.map(o => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent></Select><FormMessage /></FormItem> )} />
                        <FormField control={form.control} name="sistemaOperativo" render={({ field }) => ( <FormItem><FormLabel>Sistema Operativo</FormLabel><Select onValueChange={field.onChange} value={field.value} disabled={readOnly}><FormControl><SelectTrigger><SelectValue placeholder="Seleccionar..." /></SelectTrigger></FormControl><SelectContent>{sistemaOperativoOptions.map(o => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent></Select><FormMessage /></FormItem> )} />
                        <FormField control={form.control} name="processorType" render={({ field }) => ( <FormItem><FormLabel>Procesador</FormLabel><Select onValueChange={field.onChange} value={field.value} disabled={readOnly}><FormControl><SelectTrigger><SelectValue placeholder="Seleccionar..." /></SelectTrigger></FormControl><SelectContent>{processorOptions.map(o => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent></Select><FormMessage /></FormItem> )} />
                        <FormField control={form.control} name="memoria" render={({ field }) => ( <FormItem><FormLabel>Memoria RAM</FormLabel><Select onValueChange={field.onChange} value={field.value} disabled={readOnly}><FormControl><SelectTrigger><SelectValue placeholder="Seleccionar..." /></SelectTrigger></FormControl><SelectContent>{memoryOptions.map(o => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent></Select><FormMessage /></FormItem> )} />
                        <FormField control={form.control} name="fechaCompra" render={({ field }) => ( <FormItem><FormLabel>Fecha de Compra</FormLabel><DatePicker date={field.value || undefined} setDate={field.onChange} disabled={readOnly} /><FormMessage /></FormItem> )} />
                        <FormField control={form.control} name="fechaGarantia" render={({ field }) => ( <FormItem><FormLabel>Vencimiento de Garantía</FormLabel><DatePicker date={field.value || undefined} setDate={field.onChange} disabled={readOnly} /><FormMessage /></FormItem> )} />
                        <FormField control={form.control} name="ip" render={({ field }) => ( <FormItem className="lg:col-span-2"><FormLabel>Dirección IP</FormLabel><FormControl><Input {...field} disabled={readOnly} /></FormControl><FormMessage /></FormItem> )} />
                    </div>
                </CardContent>
            </Card>
            <Card>
                <CardHeader><CardTitle>Dispositivos Adicionales</CardTitle></CardHeader>
                <CardContent className="space-y-3">
                    {fields.map((field, index) => {
                        const tipoEquipoAdicional = watch(`dispositivosAdicionales.${index}.tipo`)?.toUpperCase() || '';
                        const marcaEquipoAdicional = watch(`dispositivosAdicionales.${index}.marca`)?.toUpperCase() || '';
                        const availableBrandsAdicional = tipoEquipoAdicional ? Object.keys(modelsByBrand[tipoEquipoAdicional] || {}) : [];
                        const availableModelsAdicional = tipoEquipoAdicional && marcaEquipoAdicional ? modelsByBrand[tipoEquipoAdicional]?.[marcaEquipoAdicional] || [] : [];
                        return (
                            <div key={field.id} className="grid grid-cols-2 lg:grid-cols-12 gap-2 items-center border p-2 rounded-md">
                                <FormField control={control} name={`dispositivosAdicionales.${index}.tipo`} render={({ field: tipoField }) => ( <FormItem className="lg:col-span-2"><FormLabel className="text-xs sr-only">Tipo</FormLabel><FormControl><Select onValueChange={(value) => { tipoField.onChange(value); setValue(`dispositivosAdicionales.${index}.marca`, ''); setValue(`dispositivosAdicionales.${index}.modelo`, ''); }} value={tipoField.value}><SelectTrigger className="h-9"><SelectValue placeholder="Tipo..." /></SelectTrigger><SelectContent>{tiposDeEquipo.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent></Select></FormControl></FormItem> )}/>
                                <FormField control={control} name={`dispositivosAdicionales.${index}.marca`} render={({ field: marcaField }) => ( <FormItem className="lg:col-span-2"><FormLabel className="text-xs sr-only">Marca</FormLabel><FormControl><Select onValueChange={(value) => { marcaField.onChange(value); setValue(`dispositivosAdicionales.${index}.modelo`, ''); }} value={marcaField.value} disabled={!tipoEquipoAdicional}><SelectTrigger className="h-9"><SelectValue placeholder="Marca..." /></SelectTrigger><SelectContent>{availableBrandsAdicional.map(m => <SelectItem key={m} value={m}>{m}</SelectItem>)}</SelectContent></Select></FormControl></FormItem> )}/>
                                <FormField control={control} name={`dispositivosAdicionales.${index}.modelo`} render={({ field: modeloField }) => ( <FormItem className="lg:col-span-3"><FormLabel className="text-xs sr-only">Modelo</FormLabel><FormControl><Select onValueChange={modeloField.onChange} value={modeloField.value} disabled={!marcaEquipoAdicional}><SelectTrigger className="h-9"><SelectValue placeholder="Modelo..." /></SelectTrigger><SelectContent>{availableModelsAdicional.map(m => <SelectItem key={m} value={m}>{m}</SelectItem>)}</SelectContent></Select></FormControl></FormItem> )}/>
                                <FormField control={control} name={`dispositivosAdicionales.${index}.serial`} render={({ field }) => ( <FormItem className="lg:col-span-2"><FormLabel className="text-xs sr-only">Serial</FormLabel><FormControl><Input placeholder="Serial" {...field} className="h-9"/></FormControl></FormItem> )}/>
                                <FormField control={control} name={`dispositivosAdicionales.${index}.placa`} render={({ field }) => ( <FormItem className="lg:col-span-2"><FormLabel className="text-xs sr-only">Placa</FormLabel><FormControl><Input placeholder="Placa" {...field} className="h-9"/></FormControl></FormItem> )}/>
                                <Button type="button" variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => remove(index)}><Trash2 className="h-4 w-4"/></Button>
                            </div>
                        );
                    })}
                    {!readOnly && ( <Button type="button" variant="outline" size="sm" onClick={() => append({ tipo: '', marca: '', modelo: '', serial: '', placa: '' })}><PlusCircle className="mr-2 h-4 w-4"/>Agregar Dispositivo</Button> )}
                </CardContent>
            </Card>
             <Card>
                <CardHeader><CardTitle>Notas y Observaciones</CardTitle></CardHeader>
                <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField control={form.control} name="observaciones" render={({ field }) => ( <FormItem><FormLabel>Observaciones</FormLabel><FormControl><Textarea {...field} disabled={readOnly} /></FormControl></FormItem> )}/>
                    <FormField control={form.control} name="notas" render={({ field }) => ( <FormItem><FormLabel>Notas</FormLabel><FormControl><Textarea {...field} disabled={readOnly} /></FormControl></FormItem> )}/>
                </CardContent>
            </Card>
        </div>
    );
};


export function InventarioForm({ initialData, onSuccess, readOnly = false, onModeChange }: InventarioFormProps) {
    const { toast } = useToast();
    const [isLoading, setIsLoading] = React.useState(false);
    const [step, setStep] = useState(0);
    const isEditing = !!initialData?.id;

    const form = useForm<InventarioEquipoData>({
        resolver: zodResolver(InventarioEquipoSchema),
        defaultValues: {},
    });
    
    useEffect(() => {
        const defaultValues = {
            tipo: '', marca: '', modelo: '', serial: '', placa: '', nombreEquipo: '',
            usuarioAsignado: '', cedula: '', regional: '', ubicacion: '', area: '',
            estado: 'Activo', fechaCompra: undefined, fechaGarantia: undefined, memoria: '',
            sistemaOperativo: '', processorType: '', dispositivosAdicionales: [],
            observaciones: '', ultimoLogin: '', ultimoArranque: '', ultimoEscaneo: '',
            fechaInstalacion: '', notas: '', ip: '',
            ...initialData,
            fechaCompra: initialData?.fechaCompra ? new Date(initialData.fechaCompra) : undefined,
            fechaGarantia: initialData?.fechaGarantia ? new Date(initialData.fechaGarantia) : undefined,
        };
        form.reset(defaultValues as any);
    }, [initialData, form]);

    const onSubmit = async (data: InventarioEquipoData) => {
        setIsLoading(true);
        const result = isEditing 
            ? await updateInventarioEquipo(initialData!.id!, data)
            : await saveInventarioEquipo(data);

        if (result.success || result.id) {
            toast({ title: `Equipo ${isEditing ? 'Actualizado' : 'Registrado'}`, description: result.message || `El equipo ha sido ${isEditing ? 'actualizado' : 'registrado'} con éxito.` });
            onSuccess();
        } else {
            toast({ title: "Error", description: result.error || `No se pudo ${isEditing ? 'actualizar' : 'registrar'} el equipo`, variant: "destructive" });
        }
        setIsLoading(false);
    };

    const stepsFields: (keyof InventarioEquipoData)[][] = [
        ['nombreEquipo', 'tipo', 'marca', 'serial', 'placa'],
        ['usuarioAsignado', 'cedula', 'regional', 'ubicacion', 'area'],
        ['estado', 'sistemaOperativo', 'processorType', 'memoria', 'fechaCompra', 'fechaGarantia', 'ip', 'observaciones', 'notas']
    ];
    
    const navItems = [
      { id: 0, label: "Equipo Principal", icon: Package },
      { id: 1, label: "Asignación", icon: User },
      { id: 2, label: "Especificaciones", icon: Settings },
    ];

    if (readOnly && initialData) {
        return <ViewModeDisplay item={initialData} onModeChange={onModeChange} />;
    }

    return (
        <FormProvider {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-0">
                <Card>
                    <div className="grid grid-cols-1 md:grid-cols-4">
                        <aside className="md:col-span-1 border-r p-4">
                            <nav className="flex flex-col gap-2">
                               {navItems.map((item, index) => (
                                   <Button
                                       key={item.id}
                                       type="button"
                                       variant={step === index ? 'secondary' : 'ghost'}
                                       className="justify-start"
                                       onClick={async () => {
                                           if (index > step) {
                                               const fieldsToValidate = stepsFields.slice(0, index).flat();
                                               const isValid = await form.trigger(fieldsToValidate as any);
                                               if (isValid) setStep(index);
                                           } else {
                                               setStep(index);
                                           }
                                       }}
                                   >
                                       <item.icon className="mr-2 h-4 w-4" />
                                       {item.label}
                                   </Button>
                               ))}
                            </nav>
                        </aside>
                        <main className="md:col-span-3 p-6">
                            <div className="mt-4">
                                {step === 0 && <Step1 form={form} readOnly={readOnly} />}
                                {step === 1 && <Step2 form={form} readOnly={readOnly} />}
                                {step === 2 && <Step3 form={form} readOnly={readOnly} />}
                            </div>
                        </main>
                    </div>
                    <CardFooter className="flex justify-end p-4 border-t">
                        <Button type="submit" disabled={isLoading}>
                            {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                            {isEditing ? 'Guardar Cambios' : 'Registrar Equipo'}
                        </Button>
                    </CardFooter>
                </Card>
            </form>
        </FormProvider>
    );
}

    