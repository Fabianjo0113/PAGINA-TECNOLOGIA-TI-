
"use client";

import { useState, useMemo, useEffect, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { MoreHorizontal, Edit, Trash2, PlusCircle, Search, Loader2, ArrowUp, ArrowDown, FileDown, Phone, MapPin, Building, Hash } from 'lucide-react';
import { PageHeader } from '@/components/page-header';
import { type SedeData, saveSede, getSedes, deleteSede, seedSedesFromViaticosData } from '@/lib/actions';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { SedeForm } from '@/components/sede-form';
import Papa from 'papaparse';
import { saveAs } from 'file-saver';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';

export default function GestionSedesPage() {
    const [sedes, setSedes] = useState<(SedeData & { id: string })[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [editingSede, setEditingSede] = useState<(SedeData & { id: string }) | null>(null);
    const [sedeToDelete, setSedeToDelete] = useState<(SedeData & { id: string }) | null>(null);
    const { toast } = useToast();

    const fetchSedes = useCallback(async () => {
        setLoading(true);
        const data = await getSedes();
        if (data.length === 0) {
            const seedResult = await seedSedesFromViaticosData();
            if (seedResult?.success) {
                toast({ title: "Base de Datos de Sedes Inicializada", description: seedResult.message });
                const newData = await getSedes();
                setSedes(newData);
            } else if (seedResult) {
                 toast({ title: "Error", description: seedResult.message, variant: 'destructive' });
            }
        } else {
            setSedes(data);
        }
        setLoading(false);
    }, [toast]);

    useEffect(() => {
        fetchSedes();
    }, [fetchSedes]);

    const filteredSedes = useMemo(() => {
        if (!searchTerm) return sedes;
        const lowercasedTerm = searchTerm.toLowerCase();
        return sedes.filter(s =>
            s.regional.toLowerCase().includes(lowercasedTerm) ||
            s.municipio.toLowerCase().includes(lowercasedTerm) ||
            s.direccion?.toLowerCase().includes(lowercasedTerm) ||
            s.codigo?.toLowerCase().includes(lowercasedTerm)
        );
    }, [sedes, searchTerm]);

    const handleSave = async (data: SedeData) => {
        setIsSaving(true);
        const result = await saveSede(data, editingSede?.id);
        setIsSaving(false);

        if (result.success) {
            toast({ title: `Sede ${editingSede ? 'Actualizada' : 'Creada'}`, description: `La sede "${data.municipio}" ha sido guardada.` });
            handleCloseForm();
            fetchSedes();
        } else {
            toast({ title: "Error", description: result.error || "No se pudo guardar la sede.", variant: "destructive" });
        }
    };

    const handleDelete = async () => {
        if (!sedeToDelete) return;
        const result = await deleteSede(sedeToDelete.id);
        if (result.success) {
            toast({ title: "Sede Eliminada", description: `La sede "${sedeToDelete.municipio}" ha sido eliminada.` });
            setSedeToDelete(null);
            fetchSedes();
        } else {
            toast({ title: "Error", description: result.error || "No se pudo eliminar la sede.", variant: "destructive" });
        }
    };

    const handleOpenForm = (sede: (SedeData & { id: string }) | null = null) => {
        setEditingSede(sede);
        setIsFormOpen(true);
    };

    const handleCloseForm = () => {
        setEditingSede(null);
        setIsFormOpen(false);
    };

    const handleExport = () => {
        const dataToExport = filteredSedes.map(s => ({
            Municipio: s.municipio,
            Regional: s.regional,
            Direccion: s.direccion || '',
            Telefono: s.telefono || '',
            Celular: s.celular || '',
            Codigo: s.codigo || ''
        }));

        const csv = Papa.unparse(dataToExport);
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
        saveAs(blob, "sedes.csv");
        toast({ title: "Exportación Completa", description: "La lista de sedes ha sido exportada a un archivo CSV." });
    };

    return (
        <TooltipProvider>
            <div className="w-full space-y-6">
                 <div className="relative">
                    <PageHeader
                        title="Gestión de Sedes"
                        description="Administra todas las oficinas y sedes de la organización."
                    />
                    <div className="absolute top-1/2 right-6 -translate-y-1/2 flex items-center gap-2">
                        <div className="relative w-full max-w-sm hidden sm:block">
                             <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                            <Input
                                placeholder="Buscar por regional o municipio..."
                                className="pl-10 h-10"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                            />
                        </div>
                        <Button variant="outline" onClick={handleExport} className="h-10">
                            <FileDown className="mr-2 h-4 w-4"/>
                            Exportar
                        </Button>
                        <Tooltip>
                            <TooltipTrigger asChild>
                                <Button className="h-12 w-12 rounded-full" onClick={() => handleOpenForm()}>
                                    <PlusCircle className="h-6 w-6" />
                                    <span className="sr-only">Agregar Sede</span>
                                </Button>
                            </TooltipTrigger>
                            <TooltipContent>
                                <p>Agregar Sede</p>
                            </TooltipContent>
                        </Tooltip>
                    </div>
                </div>
                 <div className="relative w-full sm:hidden">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                        placeholder="Buscar..."
                        className="pl-10"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>
                
                 {loading ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {Array.from({ length: 6 }).map((_, i) => (
                             <Card key={i} className="animate-pulse h-48 mutual-card">
                                <CardHeader><Skeleton className="h-6 w-3/4" /></CardHeader>
                                <CardContent><Skeleton className="h-16 w-full" /></CardContent>
                            </Card>
                        ))}
                    </div>
                ) : filteredSedes.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                       {filteredSedes.map(sede => (
                           <div key={sede.id} className="mutual-card flex flex-col">
                               <div className="flex justify-between items-start">
                                 <div>
                                     <h3 className="font-bold text-lg uppercase text-gray-800">{sede.municipio}</h3>
                                     <p className="text-sm text-gray-500 uppercase">{sede.regional}</p>
                                 </div>
                                  <DropdownMenu>
                                      <DropdownMenuTrigger asChild>
                                          <Button variant="ghost" size="icon" className="h-8 w-8 -mt-2 -mr-2"><MoreHorizontal className="h-4 w-4" /></Button>
                                      </DropdownMenuTrigger>
                                      <DropdownMenuContent>
                                          <DropdownMenuItem onClick={() => handleOpenForm(sede)}><Edit className="mr-2 h-4 w-4" /> Editar</DropdownMenuItem>
                                          <DropdownMenuItem className="text-destructive focus:text-destructive focus:bg-destructive/10" onClick={() => setSedeToDelete(sede)}><Trash2 className="mr-2 h-4 w-4" /> Eliminar</DropdownMenuItem>
                                      </DropdownMenuContent>
                                  </DropdownMenu>
                               </div>
                                <div className="mt-4 space-y-3 text-sm text-gray-600 flex-grow">
                                  <div className="flex items-start gap-2"><MapPin className="h-4 w-4 mt-0.5 text-gray-400"/><p>{sede.direccion || 'N/A'}</p></div>
                                  <div className="flex items-start gap-2"><Phone className="h-4 w-4 mt-0.5 text-gray-400"/><p>{sede.telefono || 'N/A'}</p></div>
                                </div>
                                {sede.codigo && <div className="mt-4 pt-4 border-t border-gray-100 flex items-center gap-2 text-xs font-mono text-gray-400"><Hash className="h-3 w-3"/>{sede.codigo}</div>}
                           </div>
                       ))}
                    </div>
                ) : (
                    <div className="text-center py-16 text-gray-500">
                        <p>No se encontraron sedes que coincidan con la búsqueda.</p>
                    </div>
                )}
                <div className="mt-4 text-xs text-muted-foreground">Mostrando <strong>{filteredSedes.length}</strong> de <strong>{sedes.length}</strong> sedes.</div>


                <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
                    <DialogContent>
                        <SedeForm
                            sede={editingSede}
                            onSave={handleSave}
                            onCancel={handleCloseForm}
                            isSaving={isSaving}
                        />
                    </DialogContent>
                </Dialog>

                <AlertDialog open={!!sedeToDelete} onOpenChange={(open) => !open && setSedeToDelete(null)}>
                    <AlertDialogContent>
                        <AlertDialogHeader>
                            <AlertDialogTitle>¿Estás seguro?</AlertDialogTitle>
                            <AlertDialogDescription>
                                Esta acción eliminará permanentemente la sede <strong>{sedeToDelete?.municipio}</strong>.
                            </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                            <AlertDialogCancel>Cancelar</AlertDialogCancel>
                            <AlertDialogAction onClick={handleDelete} className="bg-destructive hover:bg-destructive/90">
                                Confirmar Eliminación
                            </AlertDialogAction>
                        </AlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>
            </div>
        </TooltipProvider>
    );
}
