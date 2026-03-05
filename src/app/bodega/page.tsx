
"use client";

import { useEffect, useState, useMemo } from 'react';
import { getSolicitudesBodega, gestionarSolicitudBodega } from '@/lib/actions';
import { useAuth } from '@/hooks/use-auth';
import type { SolicitudBodegaData } from '@/lib/schema';
import { AppShell } from "@/components/app-shell";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Loader2, Inbox, Check, X, Building, User, Calendar, PlusCircle, PackagePlus, ArrowLeftRight, Archive } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { getBodegaItems, saveBodegaItem, deleteBodegaItem, saveBodegaMovementAndUpdateStock } from '@/lib/actions/bodega';
import { BodegaItemForm } from '@/components/bodega/bodega-item-form';
import { MovementForm } from '@/components/bodega/movement-form';
import type { BodegaItemData, StockMovementData } from '@/lib/schema';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger, DialogFooter, DialogClose } from '@/components/ui/dialog';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { MoreHorizontal, Edit, Trash2 } from 'lucide-react';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { regionalData } from '@/lib/nomenclatura-data';
import { getSuppliers } from '@/lib/actions/suppliers';
import { formatCurrency } from '@/lib/utils';

function BodegaPageComponent() {
    const [items, setItems] = useState<(BodegaItemData & { id: string })[]>([]);
    const [loading, setLoading] = useState(true);
    const { toast } = useToast();
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [editingItem, setEditingItem] = useState<Partial<BodegaItemData> & { id?: string } | null>(null);
    const [deletingItem, setDeletingItem] = useState<(BodegaItemData & { id: string }) | null>(null);
    
    const { userProfile } = useAuth();
    const isAdmin = userProfile?.role?.includes('admin');
    const userRegional = userProfile?.regional;
    const [selectedBodega, setSelectedBodega] = useState<string>(isAdmin ? 'todos' : userRegional || 'todos');
    
    const [movementType, setMovementType] = useState<'in' | 'out' | null>(null);
    const [isMovementFormOpen, setIsMovementFormOpen] = useState(false);
    const [isMovementSaving, setIsMovementSaving] = useState(false);
    const [suppliers, setSuppliers] = useState<{ label: string; value: string; }[]>([]);


    const regionales = useMemo(() => {
        return ['todos', ...new Set(regionalData.map(item => item.departamento))].sort();
    }, []);

    const fetchItems = async () => {
        setLoading(true);
        let regionalToFilter = isAdmin ? (selectedBodega === 'todos' ? undefined : selectedBodega) : userRegional;
        
        const [itemsData, suppliersData] = await Promise.all([
            getBodegaItems({ isAdmin, userRegional: regionalToFilter }),
            getSuppliers()
        ]);
        setItems(itemsData);
        setSuppliers(suppliersData.map(s => ({ label: s.nombre, value: s.nombre })));
        setLoading(false);
    };

    useEffect(() => {
        if(userProfile) { // Ensure userProfile is loaded
             setSelectedBodega(isAdmin ? 'todos' : userRegional || 'todos');
             fetchItems();
        }
    }, [userProfile, selectedBodega]);

    const handleFormSubmit = async (data: BodegaItemData) => {
        setIsSaving(true);
        const result = await saveBodegaItem(data, editingItem?.id);
        if (result.success) {
            toast({ title: "Guardado", description: `El artículo "${data.nombre}" ha sido guardado.` });
            setIsFormOpen(false);
            setEditingItem(null);
            await fetchItems();
        } else {
            toast({ title: "Error", description: result.error, variant: 'destructive' });
        }
        setIsSaving(false);
    };

    const openForm = (item: (BodegaItemData & { id: string }) | null = null) => {
        if (!item && !isAdmin && userRegional) {
            setEditingItem({ bodegaId: userRegional });
        } else {
            setEditingItem(item);
        }
        setIsFormOpen(true);
    };
    
    const handleDeleteConfirm = async () => {
        if (!deletingItem) return;
        const result = await deleteBodegaItem(deletingItem.id!);
        if (result.success) {
            toast({ title: "Eliminado", description: `El artículo "${deletingItem.nombre}" ha sido eliminado.` });
            await fetchItems();
        } else {
            toast({ title: "Error", description: result.error, variant: 'destructive' });
        }
        setDeletingItem(null);
    };

    const openMovementForm = (type: 'in' | 'out') => {
        setMovementType(type);
        setIsMovementFormOpen(true);
    };
    
    const handleMovementSubmit = async (data: Omit<StockMovementData, 'id' | 'date'>) => {
        setIsMovementSaving(true);
        const result = await saveBodegaMovementAndUpdateStock(data);
        if (result.success) {
          toast({ title: "Movimiento Registrado", description: `La ${data.type === 'in' ? 'entrada' : 'salida'} ha sido registrada.` });
          setIsMovementFormOpen(false);
          await fetchItems();
        } else {
          toast({ title: "Error", description: result.error, variant: 'destructive' });
        }
        setIsMovementSaving(false);
    };

    return (
        <div className="w-full space-y-6">
            <PageHeader 
                title="Bodega Administrativa"
                description="Gestiona el inventario de artículos de oficina, aseo y cafetería."
            >
                 <div className="flex items-center gap-2">
                    {isAdmin && (
                        <Select value={selectedBodega} onValueChange={setSelectedBodega}>
                            <SelectTrigger className="w-[200px]">
                                <SelectValue placeholder="Seleccionar Bodega..." />
                            </SelectTrigger>
                            <SelectContent>
                                 <SelectItem value="todos">Todas las Bodegas</SelectItem>
                                 {regionales.filter(r => r !== 'todos').map(r => <SelectItem key={r} value={r}>{r}</SelectItem>)}
                            </SelectContent>
                        </Select>
                    )}
                    <Button variant="outline" onClick={() => openMovementForm('in')}><PackagePlus className="mr-2 h-4 w-4"/> Registrar Entrada</Button>
                    <Button variant="outline" onClick={() => openMovementForm('out')}><ArrowLeftRight className="mr-2 h-4 w-4"/> Registrar Salida</Button>
                     <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
                        <DialogTrigger asChild>
                            <Button onClick={() => openForm()}>
                                <PlusCircle className="mr-2 h-4 w-4" /> Nuevo Artículo
                            </Button>
                        </DialogTrigger>
                         <DialogContent>
                            <DialogHeader>
                                <DialogTitle>{editingItem?.id ? 'Editar Artículo' : 'Nuevo Artículo de Bodega'}</DialogTitle>
                                <DialogDescription>Completa los detalles del artículo.</DialogDescription>
                            </DialogHeader>
                            <BodegaItemForm
                                initialData={editingItem || (userRegional ? { bodegaId: userRegional } : {})}
                                onSubmit={handleFormSubmit}
                                isLoading={isSaving}
                                onCancel={() => setIsFormOpen(false)}
                            />
                        </DialogContent>
                    </Dialog>
                </div>
            </PageHeader>

            <Card>
                <CardHeader>
                    <CardTitle>Stock Actual en {isAdmin && selectedBodega !== 'todos' ? `Bodega ${selectedBodega}` : isAdmin ? 'Todas las Bodegas' : `Bodega ${userRegional}`}</CardTitle>
                </CardHeader>
                <CardContent>
                    {loading ? <div className="flex justify-center p-8"><Loader2 className="h-8 w-8 animate-spin"/></div> :
                    items.length === 0 ? (
                        <div className="text-center text-muted-foreground py-16">
                            <Archive className="mx-auto h-12 w-12" />
                            <p className="mt-4">El inventario de la bodega está vacío.</p>
                        </div>
                    ) : (
                         <div className="table-responsive">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        {isAdmin && <TableHead>Bodega</TableHead>}
                                        <TableHead>Nombre</TableHead>
                                        <TableHead>Categoría</TableHead>
                                        <TableHead className="text-right">Stock</TableHead>
                                        <TableHead className="text-right">Precio Unitario</TableHead>
                                        <TableHead>Unidad</TableHead>
                                        <TableHead>Última Actualización</TableHead>
                                        <TableHead className="text-right">Acciones</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {items.map(item => (
                                        <TableRow key={item.id}>
                                            {isAdmin && <TableCell className="font-semibold"><Building className="h-4 w-4 inline-block mr-2 text-muted-foreground"/>{item.bodegaId}</TableCell>}
                                            <TableCell className="font-medium">{item.nombre}</TableCell>
                                            <TableCell>{item.categoria}</TableCell>
                                            <TableCell className="text-right font-bold">{item.stock}</TableCell>
                                            <TableCell className="text-right">{formatCurrency(item.precioUnitario || 0)}</TableCell>
                                            <TableCell>{item.unidadMedida}</TableCell>
                                            <TableCell>{item.lastUpdated ? format(new Date(item.lastUpdated), 'dd/MM/yyyy HH:mm', { locale: es }) : 'N/A'}</TableCell>
                                            <TableCell className="text-right">
                                                <DropdownMenu>
                                                    <DropdownMenuTrigger asChild>
                                                        <Button variant="ghost" size="icon" className="h-8 w-8"><MoreHorizontal className="h-4 w-4"/></Button>
                                                    </DropdownMenuTrigger>
                                                    <DropdownMenuContent align="end">
                                                        <DropdownMenuItem onSelect={() => openForm(item)}><Edit className="mr-2 h-4 w-4"/>Editar</DropdownMenuItem>
                                                        <DropdownMenuItem className="text-destructive focus:text-destructive" onSelect={() => setDeletingItem(item)}><Trash2 className="mr-2 h-4 w-4"/>Eliminar</DropdownMenuItem>
                                                    </DropdownMenuContent>
                                                </DropdownMenu>
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </div>
                    )}
                </CardContent>
            </Card>
             <AlertDialog open={!!deletingItem} onOpenChange={() => setDeletingItem(null)}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>¿Estás seguro?</AlertDialogTitle>
                        <AlertDialogDescription>
                            Esta acción eliminará permanentemente el artículo "{deletingItem?.nombre}".
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancelar</AlertDialogCancel>
                        <AlertDialogAction onClick={handleDeleteConfirm} className="bg-destructive hover:bg-destructive/90">
                            Eliminar
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
            <Dialog open={isMovementFormOpen} onOpenChange={setIsMovementFormOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Registrar {movementType === 'in' ? 'Entrada' : 'Salida'}</DialogTitle>
                        <DialogDescription>
                            Registra un nuevo movimiento de stock para un artículo de la bodega.
                        </DialogDescription>
                    </DialogHeader>
                    {movementType && <MovementForm 
                        items={items}
                        type={movementType}
                        suppliers={suppliers}
                        onSubmit={handleMovementSubmit}
                        isLoading={isMovementSaving}
                        onCancel={() => setIsMovementFormOpen(false)}
                    />}
                </DialogContent>
            </Dialog>
        </div>
    );
}

export default function BodegaPage() {
    return (
        <AppShell>
            <BodegaPageComponent />
        </AppShell>
    );
}
