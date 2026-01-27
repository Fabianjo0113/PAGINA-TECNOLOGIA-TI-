
"use client";

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { type MantenimientoProgramadoData, type InventarioEquipoData } from '@/lib/schema';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { format, getMonth, getYear, differenceInDays, isValid, addDays, isSameDay } from 'date-fns';
import { es } from 'date-fns/locale';
import { Loader2, PlusCircle, Edit, Trash2, CalendarIcon, AlertTriangle, FileText, Settings, ArrowRight, ArrowLeft, MapPin, Eye } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogTrigger } from '@/components/ui/dialog';
import { saveMaintenanceVisit, getMaintenanceVisits, updateMantenimientoProgramado } from '@/lib/actions/maintenance-schedule';
import { useToast } from '@/hooks/use-toast';
import { useInventory, InventoryProvider } from '@/contexts/inventory-context';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from '@/components/ui/input';
import { PageHeader } from '@/components/page-header';
import { DatePicker } from '@/components/ui/date-picker';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter as ShadcnAlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Badge } from '@/components/ui/badge';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { useRouter } from 'next/navigation';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AppShell } from '@/components/app-shell';

interface jsPDFWithAutoTable extends jsPDF {
  autoTable: (options: any) => jsPDF;
}

const QuickTaskSchema = z.object({
    titulo: z.string().min(3, "El título es requerido."),
    municipio: z.string().min(1, "Debe seleccionar un municipio."),
    equipmentIds: z.array(z.string()).optional(),
    startDate: z.date({ required_error: "La fecha de inicio es requerida." }),
    endDate: z.date({ required_error: "La fecha de fin es requerida." }),
}).refine(data => {
    if (data.startDate && data.endDate) {
        return data.endDate >= data.startDate;
    }
    return true;
}, {
    message: "La fecha de fin no puede ser anterior a la de inicio.",
    path: ["endDate"],
});
type QuickTaskValues = z.infer<typeof QuickTaskSchema>;

const MaintenanceSchedule = ({ equipos, onSedeClick }: { equipos: (InventarioEquipoData & { id: string })[], onSedeClick: (sede: string) => void }) => {
    const { equiposPendientesPorSede, sedesOrdenadas, totalEquiposPorSede } = useMemo(() => {
        const porSede: Record<string, (InventarioEquipoData & { id: string })[]> = {};
        const totalPorSede: Record<string, number> = {};
        const estadosCriticos = ["en falla", "de baja", "en reparacion", "en revisión"];

        equipos.forEach(eq => {
            const sede = eq.ubicacion || 'Sin Ubicación';
            if (!totalPorSede[sede]) totalPorSede[sede] = 0;
            totalPorSede[sede]++;

            const estadoActual = eq.estado?.toLowerCase() || '';
            const esPendiente = estadosCriticos.includes(estadoActual);

            if (esPendiente) {
                if (!porSede[sede]) porSede[sede] = [];
                porSede[sede].push(eq);
            }
        });
        const sedesOrdenadas = Object.keys(totalPorSede).sort((a, b) => (porSede[b]?.length || 0) - (porSede[a]?.length || 0));

        return { totalEquiposPorSede: totalPorSede, equiposPendientesPorSede: porSede, sedesOrdenadas };
    }, [equipos]);

    return (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {sedesOrdenadas.map(sede => {
                const pendientes = equiposPendientesPorSede[sede]?.length || 0;
                const total = totalEquiposPorSede[sede] || pendientes;
                const completados = total - pendientes;
                const progress = total > 0 ? (completados / total) * 100 : 100;
                
                return (
                    <div key={sede} className="card-standard group" onClick={() => onSedeClick(sede)}>
                         <div className={cn("card-status-bar", pendientes > 0 ? "status-falla" : "status-activo")}></div>
                        <div className="p-4 flex flex-col gap-2 flex-grow">
                            <h3 className="font-bold text-slate-800">{sede}</h3>
                            <div className="text-xs text-slate-500">
                              <p>{pendientes} equipo(s) pendiente(s) de {total} totales</p>
                            </div>
                            <Button
                                size="xs"
                                className="w-full mt-auto"
                            >
                                <Eye className="mr-2 h-3 w-3" />
                                Gestionar Sede
                            </Button>
                        </div>
                    </div>
                );
            })}
        </div>
    );
};

function PlaneadorPageComponent() {
    const { products } = useInventory();
    const router = useRouter();
    const [visits, setVisits] = useState<(MantenimientoProgramadoData & { id: string})[]>([]);
    const [loading, setLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [selectedTask, setSelectedTask] = useState<MantenimientoProgramadoData | null>(null);
    const { toast } = useToast();

    const [sedeGestion, setSedeGestion] = useState<string | null>(null);

    const equiposSedeSeleccionada = useMemo(() => {
        if (!sedeGestion) return [];
        return products.filter(eq => eq.ubicacion === sedeGestion && ["en falla", "de baja", "en reparacion", "en revisión"].includes(eq.estado?.toLowerCase() || ''));
    }, [products, sedeGestion]);

    const quickTaskForm = useForm<QuickTaskValues>({
        resolver: zodResolver(QuickTaskSchema),
        defaultValues: { titulo: '', municipio: '', equipmentIds: [], startDate: new Date(), endDate: new Date() },
    });

    const watchedMunicipio = quickTaskForm.watch('municipio');

    const fetchVisits = useCallback(async () => {
        setLoading(true);
        const data = await getMaintenanceVisits();
        setVisits(data);
        setLoading(false);
    }, []);

    useEffect(() => {
        if (products.length > 0) {
            fetchVisits();
        }
    }, [products, fetchVisits]);
    
    const handleCreateQuickTask = async (data: QuickTaskValues) => {
        setIsSaving(true);
        const result = await saveMaintenanceVisit({
            title: data.titulo,
            municipio: data.municipio,
            equipmentIds: data.equipmentIds,
            status: 'Pendiente',
            startDate: data.startDate,
            endDate: data.endDate,
        });

        if (result.id) {
            toast({ title: "Tarea Creada", description: "La nueva acción de soporte ha sido programada." });
            quickTaskForm.reset({ titulo: '', municipio: '', equipmentIds: [], startDate: new Date(), endDate: new Date() });
            await fetchVisits();
        } else {
             toast({ title: "Error", description: result.error || "No se pudo crear la tarea.", variant: "destructive" });
        }
        setIsSaving(false);
    };

    const handleStatusChange = async (id: string, newStatus: "En Progreso" | "Realizado") => {
        const result = await updateMantenimientoProgramado(id, { estado: newStatus });
        if(result.success) {
            toast({ title: "Tarea actualizada", description: `La tarea se movió a "${newStatus}".` });
            fetchVisits();
        } else {
            toast({ title: "Error", description: result.error || "No se pudo actualizar la tarea.", variant: "destructive" });
        }
    };
    
    const allMunicipios = useMemo(() => {
      const unique = [...new Set(products.map(p => p.ubicacion).filter(Boolean) as string[])].sort();
      return unique.map(m => ({label: m, value: m}));
    }, [products]);
    
    const equiposOptions = useMemo(() => {
        let filteredProducts = products;
        if (watchedMunicipio) {
            filteredProducts = products.filter(p => p.ubicacion === watchedMunicipio);
        }
        return filteredProducts.map(p => ({ 
            label: `${p.nombreEquipo} (S/N: ${p.serial || 'N/A'})`, 
            value: p.id! 
        }));
    }, [products, watchedMunicipio]);

    useEffect(() => {
        // Reset equipment selection when municipality changes
        quickTaskForm.setValue('equipmentIds', []);
    }, [watchedMunicipio, quickTaskForm]);


    const { pendientes, enProgreso, finalizadas } = useMemo(() => {
        return visits.reduce((acc, visit) => {
            if (visit.estado === 'Pendiente' || visit.estado === 'Programado' || visit.estado === 'Aplazado') {
                acc.pendientes.push(visit);
            } else if (visit.estado === 'En Progreso') {
                acc.enProgreso.push(visit);
            } else if (visit.estado === 'Realizado') {
                acc.finalizadas.push(visit);
            }
            return acc;
        }, { pendientes: [], enProgreso: [], finalizadas: [] } as Record<string, (MantenimientoProgramadoData & { id: string })[]>);
    }, [visits]);

    return (
        <div className="space-y-6">
            <PageHeader 
                title="Planeador de Mantenimiento y Operaciones"
                description="Organiza y da seguimiento a las visitas y tareas del equipo de soporte."
            />
            
            <Card className="bg-white p-6 rounded-2xl shadow-lg border border-blue-100">
                <CardHeader className="p-0 mb-4">
                    <CardTitle className="text-lg font-bold text-blue-800">🔧 Programar Acción de Soporte</CardTitle>
                </CardHeader>
                <CardContent className="p-0">
                    <Form {...quickTaskForm}>
                        <form onSubmit={quickTaskForm.handleSubmit(handleCreateQuickTask)} className="space-y-4">
                             <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
                                <FormField control={quickTaskForm.control} name="titulo" render={({ field }) => (
                                    <FormItem className="lg:col-span-1"><FormLabel>Título de la Tarea</FormLabel><FormControl><Input {...field} placeholder="Ej: Cambio de Disco Duro" className="border-2 p-2 rounded-xl outline-none focus:border-blue-500 h-10" /></FormControl><FormMessage /></FormItem>
                                )}/>
                                 <FormField control={quickTaskForm.control} name="municipio" render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Municipio</FormLabel>
                                         <Select onValueChange={field.onChange} value={field.value}>
                                            <FormControl><SelectTrigger className="border-2 p-2 rounded-xl outline-none focus:border-blue-500 h-10"><SelectValue placeholder="Seleccionar..." /></SelectTrigger></FormControl>
                                            <SelectContent>{allMunicipios.map(m => <SelectItem key={m.value} value={m.value}>{m.label}</SelectItem>)}</SelectContent>
                                        </Select>
                                    <FormMessage /></FormItem>
                                )}/>
                                <FormField control={quickTaskForm.control} name="equipmentIds" render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Equipo (Opcional)</FormLabel>
                                         <Select onValueChange={(value) => field.onChange(value ? [value] : [])} value={field.value?.[0] || ''} disabled={!watchedMunicipio}>
                                            <FormControl><SelectTrigger className="border-2 p-2 rounded-xl outline-none focus:border-blue-500 h-10"><SelectValue placeholder="Seleccionar equipo..." /></SelectTrigger></FormControl>
                                            <SelectContent><ScrollArea className="h-60">{equiposOptions.map(e => <SelectItem key={e.value} value={e.value}>{e.label}</SelectItem>)}</ScrollArea></SelectContent>
                                        </Select>
                                    <FormMessage /></FormItem>
                                )}/>
                                <div className="flex gap-2">
                                     <FormField control={quickTaskForm.control} name="startDate" render={({ field }) => (
                                        <FormItem className="flex flex-col flex-1"><FormLabel>Inicio</FormLabel><DatePicker date={field.value} setDate={field.onChange} /></FormItem>
                                    )} />
                                    <FormField control={quickTaskForm.control} name="endDate" render={({ field }) => (
                                        <FormItem className="flex flex-col flex-1"><FormLabel>Fin</FormLabel><DatePicker date={field.value} setDate={field.onChange} /></FormItem>
                                    )} />
                                </div>
                            </div>
                            <div className="flex justify-end">
                                <Button type="submit" disabled={isSaving} className="bg-blue-600 text-white font-bold py-2 rounded-xl hover:bg-blue-700 transition h-10">
                                    {isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : <PlusCircle className="mr-2 h-4 w-4" />} Agregar Tarea
                                </Button>
                            </div>
                        </form>
                    </Form>
                </CardContent>
            </Card>

            <Tabs defaultValue="schedule">
                <TabsList>
                    <TabsTrigger value="schedule">Cronograma de Sedes</TabsTrigger>
                    <TabsTrigger value="kanban">Tablero Kanban de Tareas</TabsTrigger>
                </TabsList>
                <TabsContent value="schedule" className="mt-4">
                    <MaintenanceSchedule equipos={products} onSedeClick={(sede) => setSedeGestion(sede)}/>
                </TabsContent>
                <TabsContent value="kanban" className="mt-4">
                    {loading ? <div className="h-64 flex items-center justify-center"><Loader2 className="h-8 w-8 animate-spin"/></div> : (
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-8">
                            <div className="bg-gray-100 p-4 rounded-2xl border-t-4 border-red-500">
                                <h4 className="font-bold mb-4 flex justify-between">Pendientes <span className="bg-red-200 text-red-700 px-2 rounded-full text-xs font-bold">{pendientes.length}</span></h4>
                                <div className="space-y-4">
                                    {pendientes.map(task => (
                                        <div key={task.id} className="bg-white p-4 rounded-xl shadow-sm border-l-4 border-red-400 cursor-pointer" onClick={() => setSelectedTask(task)}>
                                            <p className="text-xs font-bold text-blue-600">{task.municipio}</p>
                                            <p className="text-sm font-medium">{task.title}</p>
                                            <div className="mt-3 flex justify-end">
                                                <Button size="sm" className="text-[10px] bg-blue-50 text-blue-600 px-2 py-1 rounded h-auto hover:bg-blue-100" onClick={(e) => { e.stopPropagation(); handleStatusChange(task.id, 'En Progreso')}}>
                                                    Mover a Proceso <ArrowRight className="ml-1 h-3 w-3" />
                                                </Button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                            <div className="bg-gray-100 p-4 rounded-2xl border-t-4 border-yellow-500">
                                <h4 className="font-bold mb-4 flex justify-between">En Ejecución <span className="bg-yellow-200 text-yellow-700 px-2 rounded-full text-xs font-bold">{enProgreso.length}</span></h4>
                                <div className="space-y-4">
                                    {enProgreso.map(task => (
                                    <div key={task.id} className="bg-white p-4 rounded-xl shadow-sm border-l-4 border-yellow-400 cursor-pointer" onClick={() => setSelectedTask(task)}>
                                            <p className="text-xs font-bold text-blue-600">{task.municipio}</p>
                                            <p className="text-sm font-medium">{task.title}</p>
                                            <div className="mt-3 flex justify-end">
                                                <Button size="sm" className="text-[10px] bg-green-50 text-green-600 px-2 py-1 rounded h-auto hover:bg-green-100" onClick={(e) => { e.stopPropagation(); handleStatusChange(task.id, 'Realizado')}}>
                                                    Mover a Finalizado <ArrowRight className="ml-1 h-3 w-3" />
                                                </Button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                            <div className="bg-gray-100 p-4 rounded-2xl border-t-4 border-green-500">
                                <h4 className="font-bold mb-4 flex justify-between">Finalizado <span className="bg-green-200 text-green-700 px-2 rounded-full text-xs font-bold">{finalizadas.length}</span></h4>
                                <div className="space-y-4">
                                    {finalizadas.map(task => (
                                        <div key={task.id} className="bg-white p-4 rounded-xl shadow-sm border-l-4 border-green-400 cursor-pointer" onClick={() => setSelectedTask(task)}>
                                            <p className="text-xs font-bold text-blue-600">{task.municipio}</p>
                                            <p className="text-sm font-medium">{task.title}</p>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    )}
                </TabsContent>
            </Tabs>

            <Dialog open={!!sedeGestion} onOpenChange={(open) => !open && setSedeGestion(null)}>
                <DialogContent className="max-w-2xl">
                    <DialogHeader>
                        <DialogTitle>Equipos Pendientes en: {sedeGestion}</DialogTitle>
                        <DialogDescription>Listado de equipos que requieren atención en esta sede.</DialogDescription>
                    </DialogHeader>
                    <ScrollArea className="max-h-[60vh] my-4">
                        <div className="space-y-3 pr-4">
                            {equiposSedeSeleccionada.length > 0 ? (
                                equiposSedeSeleccionada.map(equipo => (
                                    <Card key={equipo.id} className="p-3">
                                        <p className="font-semibold text-sm">{equipo.nombreEquipo}</p>
                                        <p className="text-xs text-muted-foreground">S/N: {equipo.serial || 'N/A'} | Usuario: {equipo.usuarioAsignado || 'N/A'}</p>
                                        <div className="flex gap-2 mt-2">
                                            <Button size="xs" variant="outline" onClick={() => router.push(`/inventario/${equipo.id}`)}>Ver Detalles</Button>
                                            <Button size="xs" onClick={() => router.push(`/crear-acta?inventarioId=${equipo.id}`)}>Crear Acta</Button>
                                        </div>
                                    </Card>
                                ))
                            ) : (
                                <p className="text-muted-foreground text-center py-6">No hay equipos pendientes en esta sede.</p>
                            )}
                        </div>
                    </ScrollArea>
                </DialogContent>
            </Dialog>

             <Dialog open={!!selectedTask} onOpenChange={(open) => !open && setSelectedTask(null)}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>{selectedTask?.title}</DialogTitle>
                        <DialogDescription>Detalles de la tarea en {selectedTask?.municipio}</DialogDescription>
                    </DialogHeader>
                    {selectedTask && (
                        <div className="py-4 text-sm space-y-2">
                           <p><strong>Estado:</strong> {selectedTask.estado}</p>
                           <p><strong>Fecha Inicio:</strong> {format(new Date(selectedTask.startDate), 'PPP', { locale: es })}</p>
                           <p><strong>Fecha Fin:</strong> {format(new Date(selectedTask.endDate), 'PPP', { locale: es })}</p>
                           {selectedTask.observaciones && <p><strong>Observaciones:</strong> {selectedTask.observaciones}</p>}
                        </div>
                    )}
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setSelectedTask(null)}>Cerrar</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}

export default function PlaneadorPage() {
    return (
      <AppShell>
        <InventoryProvider>
            <PlaneadorPageComponent />
        </InventoryProvider>
      </AppShell>
    )
}
