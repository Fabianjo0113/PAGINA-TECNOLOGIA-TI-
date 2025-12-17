
      
"use client";

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { MaintenanceVisitSchema, type MaintenanceVisitData, type InventarioEquipoData } from '@/lib/schema';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { format, getMonth, getYear, differenceInDays, isValid } from 'date-fns';
import { es } from 'date-fns/locale';
import { Loader2, PlusCircle, Edit, Trash2, CalendarIcon, AlertTriangle, FileText } from 'lucide-react';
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
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Badge } from '@/components/ui/badge';
import jsPDF from 'jspdf';
import 'jspdf-autotable';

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

    const meses = Array.from({ length: 12 }, (_, i) => ({ label: format(new Date(0, i), 'MMMM', { locale: es }), value: format(new Date(0, i), 'MMMM', { locale: es }) }));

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

const RescheduleDialog = ({ visit, onSave, isOpen, onOpenChange }: { visit: MaintenanceVisitData | null, onSave: (id: string, newDate: Date) => void, isOpen: boolean, onOpenChange: (open: boolean) => void }) => {
    const [newDate, setNewDate] = useState<Date | undefined>(visit?.fecha_programada ? new Date(visit.fecha_programada) : undefined);

    useEffect(() => {
        if (visit) setNewDate(visit.fecha_programada ? new Date(visit.fecha_programada) : new Date());
    }, [visit]);

    const handleSave = () => {
        if (visit?.id && newDate) {
            onSave(visit.id, newDate);
        }
    };

    if (!visit) return null;

    return (
        <Dialog open={isOpen} onOpenChange={onOpenChange}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Reprogramar Visita</DialogTitle>
                    <DialogDescription>
                        Selecciona una nueva fecha para la visita a <span className="font-bold text-primary">{visit.municipio}</span>.
                    </DialogDescription>
                </DialogHeader>
                <div className="py-4">
                    <DatePicker date={newDate} setDate={setNewDate} />
                </div>
                <DialogFooter>
                    <Button variant="ghost" onClick={() => onOpenChange(false)}>Cancelar</Button>
                    <Button onClick={handleSave}>Actualizar Fecha</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};

export default function PlaneadorPage() {
    const { products } = useInventory();
    const [visits, setVisits] = useState<(MaintenanceVisitData & {equipos_pendientes: number})[]>([]);
    const [loading, setLoading] = useState(true);
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [editingVisit, setEditingVisit] = useState<MaintenanceVisitData | null>(null);
    const [deletingVisit, setDeletingVisit] = useState<MaintenanceVisitData | null>(null);
    const [isSaving, setIsSaving] = useState(false);
    const [year, setYear] = useState(new Date().getFullYear());
    const { toast } = useToast();

    const [reschedulingVisit, setReschedulingVisit] = useState<MaintenanceVisitData | null>(null);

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

    const handleDeleteVisit = async () => {
        if (!deletingVisit || !deletingVisit.id) return;
        setIsSaving(true);
        const result = await deleteMaintenanceVisit(deletingVisit.id);
        if (result.success) {
            toast({ title: "Visita Eliminada" });
            setDeletingVisit(null);
            await fetchVisits();
        } else {
            toast({ title: "Error", description: result.error, variant: "destructive" });
        }
        setIsSaving(false);
    };

    const handleRescheduleSave = async (id: string, newDate: Date) => {
        const result = await updateMantenimientoProgramado(id, { fecha_programada: newDate });
        if (result.success) {
            toast({ title: "Visita Reprogramada" });
            setReschedulingVisit(null);
            await fetchVisits();
        } else {
            toast({ title: "Error", description: result.error, variant: "destructive" });
        }
    };

    const handleGenerateWorkOrder = async (visit: MaintenanceVisitData & { equipos_pendientes: number }) => {
        toast({ title: 'Generando Orden de Trabajo...', description: 'Por favor, espera un momento.' });
        const doc = new jsPDF() as jsPDFWithAutoTable;
    
        // 1. Encabezado
        doc.setFillColor(0, 86, 179); // Azul Mutualser
        doc.rect(0, 0, 210, 40, 'F');
        doc.setTextColor(255, 255, 255);
        doc.setFontSize(18);
        doc.text("ORDEN DE TRABAJO: MANTENIMIENTO PREVENTIVO", 15, 20);
        doc.setFontSize(10);
        const fechaFormateada = visit.fecha_programada && isValid(new Date(visit.fecha_programada)) ? format(new Date(visit.fecha_programada), 'dd/MM/yyyy') : 'No definida';
        doc.text(`Municipio: ${visit.municipio} | Fecha Programada: ${fechaFormateada}`, 15, 30);
    
        // 2. Cuerpo y Tabla de Equipos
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
    
        // 3. Espacio para Observaciones y Firmas
        const finalY = (doc as any).lastAutoTable.finalY + 20;
        doc.text("Observaciones Generales:", 15, finalY);
        doc.line(15, finalY + 5, 195, finalY + 5);
        doc.line(15, finalY + 15, 195, finalY + 15);
    
        doc.text("__________________________", 15, finalY + 40);
        doc.text("Firma Técnico Responsable", 15, finalY + 45);
    
        doc.text("__________________________", 130, finalY + 40);
        doc.text("Recibido (Sello/Firma Sede)", 130, finalY + 45);
    
        // 4. Descargar PDF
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
            .filter(v => v.fecha_programada && getYear(new Date(v.fecha_programada)) === year)
            .forEach(v => {
                const month = getMonth(new Date(v.fecha_programada!));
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
                title="Planificador de Mantenimiento"
                description="Organiza y da seguimiento a las visitas semestrales a las diferentes sedes."
            >
                <div className="flex items-center gap-2">
                    <Select onValueChange={(v) => setYear(Number(v))} defaultValue={String(year)}>
                        <SelectTrigger className="w-[120px] h-9"><SelectValue /></SelectTrigger>
                        <SelectContent>
                            {[year - 2, year - 1, year, year + 1].map(y => <SelectItem key={y} value={String(y)}>{y}</SelectItem>)}
                        </SelectContent>
                    </Select>
                     <Button onClick={() => { setEditingVisit(null); setIsFormOpen(true); }}>
                        <PlusCircle className="mr-2 h-4 w-4" /> Programar Visita
                    </Button>
                </div>
            </PageHeader>
            
            {loading ? <div className="h-64 flex items-center justify-center"><Loader2 className="h-8 w-8 animate-spin"/></div> : (
              <div className="space-y-8">
                 <div>
                    <h3 className="text-xl font-bold text-blue-800 mb-2">Ciclo 1: Enero - Junio</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-3 gap-4">
                        {primerSemestre.map((month, index) => (
                            <MonthCard key={month} monthName={month} visits={groupedVisitsByMonth[index] || []} onCardClick={setReschedulingVisit} onGenerateWorkOrder={handleGenerateWorkOrder} />
                        ))}
                    </div>
                </div>
                <div>
                    <h3 className="text-xl font-bold text-green-800 mb-2">Ciclo 2: Julio - Diciembre</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-3 gap-4">
                        {segundoSemestre.map((month, index) => (
                           <MonthCard key={month} monthName={month} visits={groupedVisitsByMonth[index + 6] || []} onCardClick={setReschedulingVisit} onGenerateWorkOrder={handleGenerateWorkOrder} />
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
            <RescheduleDialog 
                visit={reschedulingVisit}
                isOpen={!!reschedulingVisit}
                onOpenChange={(open) => !open && setReschedulingVisit(null)}
                onSave={handleRescheduleSave}
            />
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
                            <p className="font-bold text-blue-900 text-sm">{v.municipio}</p>
                            <div className="flex justify-between items-center mt-1">
                                 <span className="text-[10px] text-gray-500 italic">
                                    {v.fecha_programada && isValid(new Date(v.fecha_programada)) ? format(new Date(v.fecha_programada), 'dd/MM/yyyy') : 'Sin fecha'}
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
    
