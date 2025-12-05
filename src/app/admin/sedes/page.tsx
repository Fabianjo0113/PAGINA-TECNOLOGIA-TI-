"use client";

import { useState, useMemo, useEffect, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { MoreHorizontal, Edit, Trash2, PlusCircle, Search, Loader2, ArrowUp, ArrowDown, FileDown } from 'lucide-react';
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

type SortConfig = {
    key: keyof Omit<SedeData, 'id'>;
    direction: 'ascending' | 'descending';
} | null;

export default function GestionSedesPage() {
    const [sedes, setSedes] = useState<(SedeData & { id: string })[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [sortConfig, setSortConfig] = useState<SortConfig>(null);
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

    const sortedAndFilteredSedes = useMemo(() => {
        let sortableItems = [...sedes];

        if (searchTerm) {
            const lowercasedTerm = searchTerm.toLowerCase();
            sortableItems = sortableItems.filter(s =>
                s.regional.toLowerCase().includes(lowercasedTerm) ||
                s.municipio.toLowerCase().includes(lowercasedTerm)
            );
        }

        if (sortConfig !== null && sortConfig.key !== 'celular' && sortConfig.key !== 'direccion' && sortConfig.key !== 'telefono' && sortConfig.key !== 'codigo') {
            sortableItems.sort((a, b) => {
                const aValue = a[sortConfig.key] || '';
                const bValue = b[sortConfig.key] || '';
                if (aValue < bValue) {
                    return sortConfig.direction === 'ascending' ? -1 : 1;
                }
                if (aValue > bValue) {
                    return sortConfig.direction === 'ascending' ? 1 : -1;
                }
                return 0;
            });
        }
        return sortableItems;
    }, [sedes, searchTerm, sortConfig]);
    
    const requestSort = (key: keyof Omit<SedeData, 'id'>) => {
        let direction: 'ascending' | 'descending' = 'ascending';
        if (sortConfig && sortConfig.key === key && sortConfig.direction === 'ascending') {
            direction = 'descending';
        }
        setSortConfig({ key, direction });
    };

    const getSortIcon = (key: keyof Omit<SedeData, 'id'>) => {
        if (!sortConfig || sortConfig.key !== key) {
            return null;
        }
        return sortConfig.direction === 'ascending' ? <ArrowUp className="ml-2 h-4 w-4" /> : <ArrowDown className="ml-2 h-4 w-4" />;
    };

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
        const dataToExport = sortedAndFilteredSedes.map(s => ({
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


                <Card>
                    <CardContent className="pt-6">
                        {loading ? (
                            <div className="flex justify-center items-center h-48">
                                <Loader2 className="h-8 w-8 animate-spin text-primary" />
                            </div>
                        ) : (
                           <div className="overflow-auto max-h-[60vh] border rounded-lg">
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>
                                                <Button variant="ghost" onClick={() => requestSort('municipio')}>
                                                    Municipio {getSortIcon('municipio')}
                                                </Button>
                                            </TableHead>
                                            <TableHead>
                                                <Button variant="ghost" onClick={() => requestSort('regional')}>
                                                    Regional {getSortIcon('regional')}
                                                </Button>
                                            </TableHead>
                                            <TableHead>Dirección</TableHead>
                                            <TableHead>Teléfono</TableHead>
                                            <TableHead>Celular</TableHead>
                                            <TableHead className="text-right">Acciones</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {sortedAndFilteredSedes.length > 0 ? sortedAndFilteredSedes.map(sede => (
                                            <TableRow key={sede.id}>
                                                <TableCell className="font-medium uppercase">{sede.municipio}</TableCell>
                                                <TableCell className="uppercase">{sede.regional}</TableCell>
                                                <TableCell>{sede.direccion || 'N/A'}</TableCell>
                                                <TableCell>{sede.telefono || 'N/A'}</TableCell>
                                                <TableCell>{sede.celular || 'N/A'}</TableCell>
                                                <TableCell className="text-right">
                                                    <DropdownMenu>
                                                        <DropdownMenuTrigger asChild>
                                                            <Button variant="ghost" size="icon"><MoreHorizontal className="h-4 w-4" /></Button>
                                                        </DropdownMenuTrigger>
                                                        <DropdownMenuContent>
                                                            <DropdownMenuItem onClick={() => handleOpenForm(sede)}>
                                                                <Edit className="mr-2 h-4 w-4" /> Editar
                                                            </DropdownMenuItem>
                                                            <DropdownMenuItem className="text-destructive focus:text-destructive focus:bg-destructive/10" onClick={() => setSedeToDelete(sede)}>
                                                                <Trash2 className="mr-2 h-4 w-4" /> Eliminar
                                                            </DropdownMenuItem>
                                                        </DropdownMenuContent>
                                                    </DropdownMenu>
                                                </TableCell>
                                            </TableRow>
                                        )) : (
                                            <TableRow>
                                                <TableCell colSpan={6} className="text-center h-24">No se encontraron sedes.</TableCell>
                                            </TableRow>
                                        )}
                                    </TableBody>
                                </Table>
                           </div>
                        )}
                    </CardContent>
                    <CardFooter>
                        <div className="text-xs text-muted-foreground">
                            Mostrando <strong>{sortedAndFilteredSedes.length}</strong> de <strong>{sedes.length}</strong> sedes.
                        </div>
                    </CardFooter>
                </Card>

                <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>{editingSede ? 'Editar Sede' : 'Agregar Nueva Sede'}</DialogTitle>
                            <DialogDescription>Complete la información de la sede.</DialogDescription>
                        </DialogHeader>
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