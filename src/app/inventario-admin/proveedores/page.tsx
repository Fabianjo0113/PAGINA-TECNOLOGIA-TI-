
"use client";

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogTrigger, DialogClose } from '@/components/ui/dialog';
import { PlusCircle, Building, Edit, Trash2, Loader2, Info } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { getSuppliers, saveSupplier, deleteSupplier } from '@/lib/actions/suppliers';
import { type SupplierData } from '@/lib/schema';
import { SupplierForm, type SupplierFormValues } from '@/components/supplier-form';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";


export default function ProveedoresPage() {
    const [suppliers, setSuppliers] = useState<(SupplierData & { id: string })[]>([]);
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [editingSupplier, setEditingSupplier] = useState<(SupplierData & { id: string }) | null>(null);
    const [deletingSupplier, setDeletingSupplier] = useState<(SupplierData & { id: string }) | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const { toast } = useToast();

    const fetchSuppliers = async () => {
        setIsLoading(true);
        const data = await getSuppliers();
        setSuppliers(data);
        setIsLoading(false);
    };

    useEffect(() => {
        fetchSuppliers();
    }, []);

    const openDialog = (supplier: (SupplierData & { id: string }) | null = null) => {
        setEditingSupplier(supplier);
        setIsDialogOpen(true);
    };

    const closeDialog = () => {
        setIsDialogOpen(false);
        setEditingSupplier(null);
    };

    const handleSave = async (data: SupplierFormValues) => {
        setIsSaving(true);
        const result = await saveSupplier(data, editingSupplier?.id);
        
        if (result.success) {
            toast({
                title: `Proveedor ${editingSupplier ? 'Actualizado' : 'Creado'}`,
                description: `El proveedor "${data.nombre}" ha sido guardado.`,
            });
            await fetchSuppliers();
            closeDialog();
        } else {
            toast({
                title: "Error",
                description: result.error || "No se pudo guardar el proveedor.",
                variant: "destructive",
            });
        }
        setIsSaving(false);
    };

    const handleDeleteConfirm = async () => {
        if (!deletingSupplier) return;
        
        setIsSaving(true); // Reuse isSaving to disable buttons
        const result = await deleteSupplier(deletingSupplier.id);
        if (result.success) {
            toast({ title: "Proveedor Eliminado", description: `El proveedor "${deletingSupplier.nombre}" ha sido eliminado.` });
            await fetchSuppliers();
        } else {
            toast({ title: "Error", description: result.error || "No se pudo eliminar el proveedor.", variant: "destructive" });
        }
        setIsSaving(false);
        setDeletingSupplier(null);
    };

    return (
        <div className="w-full space-y-6">
            <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div className="flex items-center gap-2">
                  <h1 className="text-2xl font-bold tracking-tight">Gestión de Proveedores</h1>
                  <Dialog>
                    <DialogTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-8 w-8">
                            <Info className="h-5 w-5 text-muted-foreground" />
                        </Button>
                    </DialogTrigger>
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>Gestión de Proveedores</DialogTitle>
                            <DialogDescription>
                                Administra la lista de proveedores para el registro de compras.
                            </DialogDescription>
                        </DialogHeader>
                        <DialogFooter>
                            <DialogClose asChild>
                                <Button type="button">Cerrar</Button>
                            </DialogClose>
                        </DialogFooter>
                    </DialogContent>
                  </Dialog>
                </div>
                 <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                    <DialogTrigger asChild>
                        <Button onClick={() => openDialog(null)}>
                            <PlusCircle className="mr-2 h-4 w-4" /> Nuevo Proveedor
                        </Button>
                    </DialogTrigger>
                    <DialogContent className="sm:max-w-2xl">
                        <DialogHeader>
                            <DialogTitle>{editingSupplier ? 'Editar Proveedor' : 'Nuevo Proveedor'}</DialogTitle>
                            <DialogDescription>
                                {editingSupplier ? 'Edita la información del proveedor.' : 'Completa los detalles para el nuevo proveedor.'}
                            </DialogDescription>
                        </DialogHeader>
                        <SupplierForm 
                            initialData={editingSupplier || undefined}
                            onSubmit={handleSave}
                            isLoading={isSaving}
                            className="py-4"
                        />
                         <DialogFooter>
                           <Button type="button" variant="secondary" onClick={closeDialog}>Cancelar</Button>
                           <Button type="submit" form="supplier-form-id" disabled={isSaving}>
                               {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                               Guardar
                           </Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>
            </header>

            <Card>
                <CardHeader>
                    <CardTitle>Listado de Proveedores</CardTitle>
                    <CardDescription>Aquí puedes ver y administrar todos tus proveedores.</CardDescription>
                </CardHeader>
                <CardContent>
                    {isLoading ? (
                        <div className="flex justify-center p-8"><Loader2 className="h-8 w-8 animate-spin" /></div>
                    ) : (
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Nombre</TableHead>
                                    <TableHead>NIT</TableHead>
                                    <TableHead>Contacto</TableHead>
                                    <TableHead>Teléfono</TableHead>
                                    <TableHead className="text-right">Acciones</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {suppliers.length > 0 ? (
                                    suppliers.map((supplier) => (
                                        <TableRow key={supplier.id}>
                                            <TableCell className="font-medium">{supplier.nombre}</TableCell>
                                            <TableCell>{supplier.nit}</TableCell>
                                            <TableCell>{supplier.contacto}</TableCell>
                                            <TableCell>{supplier.telefono}</TableCell>
                                            <TableCell className="text-right space-x-2">
                                                <Button variant="outline" size="sm" onClick={() => openDialog(supplier)}>
                                                    <Edit className="mr-2 h-4 w-4" /> Editar
                                                </Button>
                                                <Button variant="destructive" size="sm" onClick={() => setDeletingSupplier(supplier)}>
                                                    <Trash2 className="mr-2 h-4 w-4" /> Eliminar
                                                </Button>
                                            </TableCell>
                                        </TableRow>
                                    ))
                                ) : (
                                    <TableRow>
                                        <TableCell colSpan={5} className="h-24 text-center">
                                            No hay proveedores registrados.
                                        </TableCell>
                                    </TableRow>
                                )}
                            </TableBody>
                        </Table>
                    )}
                </CardContent>
            </Card>
            
            <AlertDialog open={!!deletingSupplier} onOpenChange={() => setDeletingSupplier(null)}>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>¿Estás absolutamente seguro?</AlertDialogTitle>
                  <AlertDialogDescription>
                    Esta acción no se puede deshacer. Esto eliminará permanentemente al proveedor <strong>{deletingSupplier?.nombre}</strong>.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancelar</AlertDialogCancel>
                  <AlertDialogAction onClick={handleDeleteConfirm} disabled={isSaving} className="bg-destructive hover:bg-destructive/90">
                    {isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : "Eliminar"}
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
        </div>
    );
}
