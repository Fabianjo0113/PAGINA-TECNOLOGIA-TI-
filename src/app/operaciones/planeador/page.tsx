
"use client";

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { MaintenanceVisitSchema, type MaintenanceVisitData, type InventarioEquipoData } from '@/lib/schema';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { format, getMonth, getYear, differenceInDays, isValid } from 'date-fns';
import { es } from 'date-fns/locale';
import { Loader2, PlusCircle, Edit, Trash2, CalendarIcon, AlertTriangle, FileText, Settings } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogTrigger } from '@/components/ui/dialog';
import { saveMaintenanceVisit, getMaintenanceVisits, deleteMaintenanceVisit, updateMantenimientoProgramado } from '@/lib/actions';
import { useToast } from '@/hooks/use-toast';
import { useInventory } from '@/contexts/inventory-context';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from '@/components/ui/input';
import { Combobox } from '@/components/ui/combobox';
import { PageHeader } from '@/components/page-header';
import { DatePicker } from '@/components/ui/date-picker';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter as ShadcnAlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Badge } from '@/components/ui/badge';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';

interface jsPDFWithAutoTable extends jsPDF {
  autoTable: (options: any) => jsPDF;
}

interface VisitFormProps {
    visit?: MaintenanceVisitData | null;
    onSave: (data: MaintenanceVisitData) => Promise<void>;
    onClose: () => void;
    isLoading: boolean;
    allMunicipios: { label: string, value: string }[];
}

function VisitForm({ visit, onSave, onClose, isLoading, allMunicipios }: VisitFormProps) {
    const form = useForm<MaintenanceVisitData>({
        resolver: zodResolver(MaintenanceVisitSchema),
        defaultValues: {
            municipio: '',
            ciclo: 1,
            mes_tentativo: '',
            estado: 'Programado',
            observaciones: '',
            ...visit,
            fecha_programada: visit?.fecha_programada ? new Date(visit.fecha_programada) : undefined,
        }
    });

    const meses = Array.from({ length: 12 }, (_, i) => ({ label: format(new Date(2000, i), 'MMMM', { locale: es }), value: format(new Date(2000, i), 'MMMM', { locale: es }) }));

    useEffect(() => {
        form.reset({
            ...visit,
            fecha_programada: visit?.fecha_programada ? new Date(visit.fecha_programada) : undefined,
        });
    }, [visit, form]);

    return (
        <Form {...form}>
            <form onSubmit={form.handleSubmit(onSave)} className="space-y-4">
                <DialogHeader>
                    <DialogTitle>{visit ? 'Editar Visita' : 'Nueva Visita Programada'}</DialogTitle>
                </DialogHeader>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField control={form.control} name="municipio" render={({ field }) => (
                        <FormItem><FormLabel>Municipio</FormLabel><Combobox options={allMunicipios} value={field.value} onChange={field.onChange} placeholder="Seleccionar..." /><FormMessage /></FormItem>
                    )} />
                    <FormField control={form.control} name="ciclo" render={({ field }) => (
                        <FormItem><FormLabel>Ciclo</FormLabel><Select onValueChange={(v) => field.onChange(Number(v))} value={String(field.value)}><FormControl><SelectTrigger><SelectValue/></SelectTrigger></FormControl><SelectContent><SelectItem value="1">1er Semestre</SelectItem><SelectItem value="2">2do Semestre</SelectItem></SelectContent></Select><FormMessage /></FormItem>
                    )} />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                     <FormField control={form.control} name="mes_tentativo" render={({ field }) => (
                        <FormItem><FormLabel>Mes Tentativo</FormLabel><Select onValueChange={field.onChange} value={field.value}><FormControl><SelectTrigger><SelectValue placeholder="Seleccionar..."/></SelectTrigger></FormControl><SelectContent>{meses.map(m => <SelectItem key={m.value} value={m.value}>{m.label}</SelectItem>)}</SelectContent></Select><FormMessage /></FormItem>
                    )} />
                     <FormField control={form.control} name="fecha_programada" render={({ field }) => (
                        <FormItem><FormLabel>Fecha Programada</FormLabel><DatePicker date={field.value} setDate={field.onChange} /><FormMessage /></FormItem>
                    )}/>
                </div>
                <FormField control={form.control} name="estado" render={({ field }) => (
                    <FormItem><FormLabel>Estado</FormLabel><Select onValueChange={field.onChange} value={field.value}><FormControl><SelectTrigger><SelectValue/></SelectTrigger></FormControl><SelectContent>{['Programado', 'Realizado', 'Aplazado', 'Cancelado'].map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent></Select><FormMessage /></FormItem>
                )} />
                <FormField control={form.control} name="observaciones" render={({ field }) => (
                    <FormItem><FormLabel>Observaciones</FormLabel><FormControl><Input {...field} value={field.value || ''} /></FormControl><FormMessage /></FormItem>
                )} />
                <DialogFooter>
                    <Button type="button" variant="ghost" onClick={onClose}>Cancelar</Button>
                    <Button type="submit" disabled={isLoading}>{isLoading ? <Loader2 className="animate-spin mr-2"/> : null}Guardar</Button>
                </DialogFooter>
            </form>
        </Form>
    );
}

const QuickTaskSchema = z.object({
    titulo: z.string().min(3, "El título es requerido."),
    municipio: z.string().min(1, "Debe seleccionar un municipio."),
});
type QuickTaskValues = z.infer<typeof QuickTaskSchema>;

export default function PlaneadorPage() {
    const { products } = useInventory();
    const [visits, setVisits] = useState<(MaintenanceVisitData & {equipos_pendientes: number})[]>([]);
    const [loading, setLoading] = useState(true);
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [editingVisit, setEditingVisit] = useState<MaintenanceVisitData | null>(null);
    const [isSaving, setIsSaving] = useState(false);
    const [year, setYear] = useState(new Date().getFullYear());
    const { toast } = useToast();

    const quickTaskForm = useForm<QuickTaskValues>({
        resolver: zodResolver(QuickTaskSchema),
        defaultValues: { titulo: '', municipio: '' },
    });

    const fetchVisits = useCallback(async () => {
        setLoading(true);
        const data = await getMaintenanceVisits();
        const now = new Date();
        const enrichedVisits = data.map(visit => {
            const overdueCount = products.filter(p => 
                p.ubicacion === visit.municipio &&
                p.estado === 'Activo' &&
                (p.ultimoEscaneo ? differenceInDays(now, new Date(p.ultimoEscaneo)) > 180 : true)
            ).length;
            return { ...visit, equipos_pendientes: overdueCount };
        });
        setVisits(enrichedVisits);
        setLoading(false);
    }, [products]);

    useEffect(() => {
        if (products.length > 0) {
            fetchVisits();
        }
    }, [products, fetchVisits]);

    const handleOpenForm = (visit: MaintenanceVisitData | null) => {
        setEditingVisit(visit);
        setIsFormOpen(true);
    };

    const handleSaveVisit = async (data: MaintenanceVisitData) => {
        setIsSaving(true);
        const result = await saveMaintenanceVisit(data, editingVisit?.id);
        if (result.success) {
            toast({ title: `Visita ${editingVisit ? 'actualizada' : 'creada'}.` });
            setIsFormOpen(false);
            setEditingVisit(null);
            await fetchVisits();
        } else {
            toast({ title: "Error", description: result.error, variant: "destructive" });
        }
        setIsSaving(false);
    };

    const handleCreateQuickTask = async (data: QuickTaskValues) => {
        setIsSaving(true);
        const result = await saveMaintenanceVisit({
            title: data.titulo,
            municipio: data.municipio,
            estado: 'Pendiente',
            startDate: new Date(),
            endDate: new Date(),
        });

        if (result.success) {
            toast({ title: "Tarea Creada", description: "La nueva acción de soporte ha sido programada." });
            quickTaskForm.reset();
            await fetchVisits();
        } else {
             toast({ title: "Error", description: result.error || "No se pudo crear la tarea.", variant: "destructive" });
        }
        setIsSaving(false);
    };

    const handleGenerateWorkOrder = async (visit: MaintenanceVisitData & { equipos_pendientes: number }) => {
        toast({ title: 'Generando Orden de Trabajo...', description: 'Por favor, espera un momento.' });
        const doc = new jsPDF() as jsPDFWithAutoTable;
    
        doc.setFillColor(0, 86, 179); 
        doc.rect(0, 0, 210, 40, 'F');
        doc.setTextColor(255, 255, 255);
        doc.setFontSize(18);
        doc.text("ORDEN DE TRABAJO: MANTENIMIENTO PREVENTIVO", 15, 20);
        doc.setFontSize(10);
        const fechaFormateada = visit.fecha_programada && isValid(new Date(visit.fecha_programada)) ? format(new Date(visit.fecha_programada), 'dd/MM/yyyy') : 'No definida';
        doc.text(`Municipio: ${visit.municipio} | Fecha Programada: ${fechaFormateada}`, 15, 30);
    
        doc.setTextColor(0, 0, 0);
        doc.setFontSize(12);
        doc.text("Listado de Activos a Intervenir:", 15, 50);
    
        const equiposParaVisita = products.filter(eq => eq.ubicacion === visit.municipio && eq.estado === 'Activo');
        const filas = equiposParaVisita.map(eq => [
            eq.nombreEquipo || 'N/A',
            eq.serial || 'N/A',
            eq.placa || 'N/A',
            eq.usuarioAsignado || 'N/A',
            "________________"
        ]);
    
        doc.autoTable({
            startY: 55,
            head: [["Nombre Equipo", "Serial", "Placa", "Usuario", "Estado/Firma"]],
            body: filas,
            theme: 'grid',
            headStyles: { fillColor: [0, 86, 179] },
            styles: { fontSize: 8 }
        });
    
        const finalY = (doc as any).lastAutoTable.finalY + 20;
        doc.text("Observaciones Generales:", 15, finalY);
        doc.line(15, finalY + 5, 195, finalY + 5);
        doc.line(15, finalY + 15, 195, finalY + 15);
    
        doc.text("__________________________", 15, finalY + 40);
        doc.text("Firma Técnico Responsable", 15, finalY + 45);
    
        doc.text("__________________________", 130, finalY + 40);
        doc.text("Recibido (Sello/Firma Sede)", 130, finalY + 45);
    
        doc.save(`OT_${visit.municipio}_${fechaFormateada.replace(/\//g, '-')}.pdf`);
        toast({ title: '¡Éxito!', description: 'La Orden de Trabajo ha sido generada y descargada.' });
    };
    
    const allMunicipios = useMemo(() => {
      const unique = [...new Set(products.map(p => p.ubicacion).filter(Boolean) as string[])].sort();
      return unique.map(m => ({label: m, value: m}));
    }, [products]);
    
    const groupedVisitsByMonth = useMemo(() => {
        const groups: Record<number, (MaintenanceVisitData & {equipos_pendientes: number})[]> = Array.from({length: 12}, () => []);
        visits
            .filter(v => v.startDate && getYear(new Date(v.startDate)) === year)
            .forEach(v => {
                const month = getMonth(new Date(v.startDate!));
                groups[month].push(v);
            });
        return groups;
    }, [visits, year]);

    const meses = Array.from({ length: 12 }, (_, i) => format(new Date(2000, i, 1), 'MMMM', { locale: es }));
    const primerSemestre = meses.slice(0, 6);
    const segundoSemestre = meses.slice(6, 12);
    
    return (
        <div className="space-y-6">
            <PageHeader 
                title="Planeador de Mantenimiento"
                description="Organiza y da seguimiento a las visitas semestrales a las diferentes sedes."
            >
                <div className="flex items-center gap-2">
                    <Select onValueChange={(v) => setYear(Number(v))} defaultValue={String(year)}>
                        <SelectTrigger className="w-[120px] h-9"><SelectValue /></SelectTrigger>
                        <SelectContent>
                            {[year - 2, year - 1, year, year + 1].map(y => <SelectItem key={y} value={String(y)}>{y}</SelectItem>)}
                        </SelectContent>
                    </Select>
                </div>
            </PageHeader>
            
            <Card className="bg-white p-6 rounded-2xl shadow-lg border border-blue-100">
                <CardHeader className="p-0 mb-4">
                    <CardTitle className="text-lg font-bold text-blue-800">🔧 Programar Acción de Soporte</CardTitle>
                </CardHeader>
                <CardContent className="p-0">
                    <Form {...quickTaskForm}>
                        <form onSubmit={quickTaskForm.handleSubmit(handleCreateQuickTask)} className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <FormField control={quickTaskForm.control} name="titulo" render={({ field }) => (
                                <FormItem><FormControl><Input {...field} placeholder="Ej: Cambio de Disco Duro" className="border-2 p-2 rounded-xl outline-none focus:border-blue-500" /></FormControl><FormMessage /></FormItem>
                            )}/>
                             <FormField control={quickTaskForm.control} name="municipio" render={({ field }) => (
                                <FormItem>
                                     <Select onValueChange={field.onChange} value={field.value}>
                                        <FormControl><SelectTrigger className="border-2 p-2 rounded-xl outline-none focus:border-blue-500 h-full"><SelectValue placeholder="Seleccionar Municipio..." /></SelectTrigger></FormControl>
                                        <SelectContent>{allMunicipios.map(m => <SelectItem key={m.value} value={m.value}>{m.label}</SelectItem>)}</SelectContent>
                                    </Select>
                                <FormMessage /></FormItem>
                            )}/>
                            <Button type="submit" disabled={isSaving} className="bg-blue-600 text-white font-bold py-2 rounded-xl hover:bg-blue-700 transition">
                                {isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : <PlusCircle className="mr-2 h-4 w-4" />} Agregar Tarea
                            </Button>
                        </form>
                    </Form>
                </CardContent>
            </Card>

            {loading ? <div className="h-64 flex items-center justify-center"><Loader2 className="h-8 w-8 animate-spin"/></div> : (
              <div className="space-y-8">
                 <div>
                    <h3 className="text-xl font-bold text-blue-800 mb-2">Ciclo 1: Enero - Junio</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-3 gap-4">
                        {primerSemestre.map((month, index) => (
                            <MonthCard key={month} monthName={month} visits={groupedVisitsByMonth[index] || []} onCardClick={handleOpenForm} onGenerateWorkOrder={handleGenerateWorkOrder} />
                        ))}
                    </div>
                </div>
                <div>
                    <h3 className="text-xl font-bold text-green-800 mb-2">Ciclo 2: Julio - Diciembre</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-3 gap-4">
                        {segundoSemestre.map((month, index) => (
                           <MonthCard key={month} monthName={month} visits={groupedVisitsByMonth[index + 6] || []} onCardClick={handleOpenForm} onGenerateWorkOrder={handleGenerateWorkOrder} />
                        ))}
                    </div>
                </div>
              </div>
            )}

            <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
                <DialogContent>
                    <VisitForm 
                        visit={editingVisit} 
                        onSave={handleSaveVisit} 
                        onClose={() => setIsFormOpen(false)}
                        isLoading={isSaving}
                        allMunicipios={allMunicipios}
                    />
                </DialogContent>
            </Dialog>
        </div>
    );
}

const MonthCard = ({ monthName, visits, onCardClick, onGenerateWorkOrder }: { monthName: string, visits: (MaintenanceVisitData & {equipos_pendientes: number})[], onCardClick: (visit: MaintenanceVisitData) => void, onGenerateWorkOrder: (visit: MaintenanceVisitData & {equipos_pendientes: number}) => void }) => {
    return (
        <Card>
            <CardHeader className="p-3">
                <CardTitle className="text-base font-black text-gray-400 uppercase tracking-wider">{monthName}</CardTitle>
            </CardHeader>
            <CardContent className="p-3 pt-0 space-y-2 h-48 overflow-y-auto">
                {visits.length > 0 ? visits.map(v => (
                    <div key={v.id} className="p-2 bg-blue-50 rounded-xl border border-blue-100 hover:shadow-lg transition-shadow cursor-pointer group">
                        <div onClick={() => onCardClick(v)}>
                            <p className="font-bold text-blue-900 text-sm">{v.title || v.municipio}</p>
                            <div className="flex justify-between items-center mt-1">
                                 <span className="text-[10px] text-gray-500 italic">
                                    {v.startDate && isValid(new Date(v.startDate)) ? format(new Date(v.startDate), 'dd/MM/yyyy') : 'Sin fecha'}
                                 </span>
                            </div>
                        </div>
                        <div className="flex justify-between items-center mt-2 border-t pt-2">
                           <Button variant="link" size="sm" className="h-auto p-0 text-xs text-red-600 hover:text-red-800" onClick={(e) => { e.stopPropagation(); onGenerateWorkOrder(v);}}>
                               <FileText className="h-3 w-3 mr-1" /> DESCARGAR OT
                           </Button>
                           {v.equipos_pendientes > 0 && 
                               <Badge variant="destructive" className="h-5 text-xs"><AlertTriangle className="h-3 w-3 mr-1"/>{v.equipos_pendientes}</Badge>
                           }
                        </div>
                    </div>
                )) : <p className="text-xs text-center text-muted-foreground pt-10">No hay visitas programadas.</p>}
            </CardContent>
        </Card>
    );
};
    

    