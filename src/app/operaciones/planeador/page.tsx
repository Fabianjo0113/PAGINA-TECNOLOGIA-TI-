
"use client";

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { MaintenanceVisitSchema, type MaintenanceVisitData, type InventarioEquipoData } from '@/lib/schema';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { format, startOfYear, endOfYear, getMonth, getYear, isSameMonth, differenceInDays } from 'date-fns';
import { es } from 'date-fns/locale';
import { Loader2, PlusCircle, Edit, Trash2, CalendarIcon, FileDown, FileUp, Filter, Save, AlertCircle } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogTrigger } from '@/components/ui/dialog';
import { saveMaintenanceVisit, getMaintenanceVisits, deleteMaintenanceVisit } from '@/lib/actions';
import { useToast } from '@/hooks/use-toast';
import { useInventory } from '@/contexts/inventory-context';
import { getColombianHolidays } from '@/lib/holidays';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { DatePicker } from "@/components/ui/date-picker";
import { Input } from '@/components/ui/input';
import { Combobox } from '@/components/ui/combobox';
import { PageHeader } from '@/components/page-header';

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
                    <Button type="submit" disabled={isLoading}>{isLoading ? <Loader2 className="animate-spin mr-2"/> : <Save className="mr-2 h-4 w-4"/>}Guardar</Button>
                </DialogFooter>
            </form>
        </Form>
    );
}

export default function PlaneadorPage() {
    const { products } = useInventory();
    const [visits, setVisits] = useState<MaintenanceVisitData[]>([]);
    const [loading, setLoading] = useState(true);
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [editingVisit, setEditingVisit] = useState<MaintenanceVisitData | null>(null);
    const [deletingVisit, setDeletingVisit] = useState<MaintenanceVisitData | null>(null);
    const [isSaving, setIsSaving] = useState(false);
    const [year, setYear] = useState(new Date().getFullYear());
    const [cicloFilter, setCicloFilter] = useState<'Todos' | 1 | 2>('Todos');
    const { toast } = useToast();

    const fetchVisits = useCallback(async () => {
        setLoading(true);
        const data = await getMaintenanceVisits();
        setVisits(data);
        setLoading(false);
    }, []);

    useEffect(() => {
        fetchVisits();
    }, [fetchVisits]);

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
    
    const allMunicipios = useMemo(() => {
      const unique = [...new Set(products.map(p => p.ubicacion).filter(Boolean) as string[])].sort();
      return unique.map(m => ({label: m, value: m}));
    }, [products]);

    const filteredAndEnrichedVisits = useMemo(() => {
        const now = new Date();
        return visits.filter(visit => {
            const visitYear = visit.fecha_programada ? getYear(new Date(visit.fecha_programada)) : getYear(new Date());
            const cicloMatch = cicloFilter === 'Todos' || visit.ciclo === cicloFilter;
            return visitYear === year && cicloMatch;
        }).map(visit => {
            const overdueCount = products.filter(p => 
                p.ubicacion === visit.municipio &&
                p.estado === 'Activo' &&
                (p.ultimoEscaneo ? differenceInDays(now, new Date(p.ultimoEscaneo)) > 180 : true)
            ).length;
            return { ...visit, equipos_pendientes: overdueCount };
        }).sort((a,b) => new Date(a.fecha_programada || 0).getTime() - new Date(b.fecha_programada || 0).getTime());
    }, [visits, products, year, cicloFilter]);

    return (
        <div className="space-y-6">
            <PageHeader 
                title="Planeador de Visitas de Mantenimiento"
                description="Organiza y da seguimiento a las visitas semestrales a las diferentes sedes."
            >
                <Button onClick={() => setIsFormOpen(true)}>
                    <PlusCircle className="mr-2 h-4 w-4" /> Programar Visita
                </Button>
            </PageHeader>
            <Card>
                <CardHeader>
                    <div className="flex justify-between items-center">
                        <CardTitle>Cronograma de Mantenimiento Preventivo</CardTitle>
                        <div className="flex items-center gap-2">
                             <Select onValueChange={(v) => setCicloFilter(v === 'Todos' ? 'Todos' : Number(v) as 1 | 2)} defaultValue="Todos">
                                <SelectTrigger className="w-[180px]"><SelectValue /></SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="Todos">Ambos Ciclos</SelectItem>
                                    <SelectItem value="1">1er Semestre</SelectItem>
                                    <SelectItem value="2">2do Semestre</SelectItem>
                                </SelectContent>
                            </Select>
                            <Select onValueChange={(v) => setYear(Number(v))} defaultValue={String(year)}>
                                <SelectTrigger className="w-[120px]"><SelectValue /></SelectTrigger>
                                <SelectContent>
                                    {[year - 2, year - 1, year, year + 1].map(y => <SelectItem key={y} value={String(y)}>{y}</SelectItem>)}
                                </SelectContent>
                            </Select>
                        </div>
                    </div>
                </CardHeader>
                <CardContent>
                    {loading ? <div className="h-64 flex items-center justify-center"><Loader2 className="h-8 w-8 animate-spin"/></div> : (
                        <Table>
                            <TableHeader><TableRow><TableHead>Municipio</TableHead><TableHead>Ciclo</TableHead><TableHead>Mes</TableHead><TableHead>Fecha Programada</TableHead><TableHead>Equipos Pendientes</TableHead><TableHead>Estado</TableHead><TableHead>Acciones</TableHead></TableRow></TableHeader>
                            <TableBody>
                                {filteredAndEnrichedVisits.length > 0 ? filteredAndEnrichedVisits.map(v => (
                                    <TableRow key={v.id}>
                                        <TableCell className="font-semibold">{v.municipio}</TableCell>
                                        <TableCell>{v.ciclo === 1 ? '1er Semestre' : '2do Semestre'}</TableCell>
                                        <TableCell>{v.mes_tentativo}</TableCell>
                                        <TableCell>{v.fecha_programada ? format(new Date(v.fecha_programada), 'PPP', {locale: es}) : 'N/D'}</TableCell>
                                        <TableCell>{v.equipos_pendientes > 0 ? <Badge variant="destructive">{v.equipos_pendientes}</Badge> : <Badge>{v.equipos_pendientes}</Badge>}</TableCell>
                                        <TableCell><Badge variant={v.estado === 'Realizado' ? 'default' : 'secondary'}>{v.estado}</Badge></TableCell>
                                        <TableCell className="space-x-1">
                                            <Button variant="ghost" size="icon" onClick={() => { setEditingVisit(v); setIsFormOpen(true); }}><Edit className="h-4 w-4"/></Button>
                                            <Button variant="ghost" size="icon" onClick={() => setDeletingVisit(v)}><Trash2 className="h-4 w-4 text-destructive"/></Button>
                                        </TableCell>
                                    </TableRow>
                                )) : <TableRow><TableCell colSpan={7} className="h-24 text-center">No hay visitas programadas para los filtros seleccionados.</TableCell></TableRow>}
                            </TableBody>
                        </Table>
                    )}
                </CardContent>
            </Card>

            <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
                <DialogContent>
                    <VisitForm 
                        visit={editingVisit} 
                        onSave={handleSaveVisit} 
                        onClose={() => { setIsFormOpen(false); setEditingVisit(null); }}
                        isLoading={isSaving}
                        allMunicipios={allMunicipios}
                    />
                </DialogContent>
            </Dialog>

            <AlertDialog open={!!deletingVisit} onOpenChange={() => setDeletingVisit(null)}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>¿Confirmar eliminación?</AlertDialogTitle>
                        <AlertDialogDescription>Se eliminará la visita programada para {deletingVisit?.municipio}.</AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancelar</AlertDialogCancel>
                        <AlertDialogAction onClick={handleDeleteVisit} disabled={isSaving}>
                             {isSaving ? <Loader2 className="animate-spin mr-2"/> : null}
                             Eliminar
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    );
}
