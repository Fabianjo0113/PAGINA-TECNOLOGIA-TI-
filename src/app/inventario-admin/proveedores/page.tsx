"use client";

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { PlusCircle, Building, Edit, Trash2, Loader2, Info } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { initialSuppliers, setSuppliers as saveSuppliers } from '@/lib/suppliers'; // Mocked data and save function

export default function ProveedoresPage() {
    const [suppliers, setSuppliers] = useState<string[]>([]);
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [editingSupplier, setEditingSupplier] = useState<string | null>(null);
    const [currentName, setCurrentName] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const { toast } = useToast();

    useEffect(() => {
        // In a real app, you would fetch this from a database.
        setSuppliers(initialSuppliers);
    }, []);

    const openDialog = (supplier: string | null = null) => {
        setEditingSupplier(supplier);
        setCurrentName(supplier || '');
        setIsDialogOpen(true);
    };

    const closeDialog = () => {
        setIsDialogOpen(false);
        setEditingSupplier(null);
        setCurrentName('');
    };

    const handleSave = () => {
        if (!currentName.trim()) {
            toast({ title: "Error", description: "El nombre del proveedor no puede estar vacío.", variant: "destructive" });
            return;
        }

        setIsLoading(true);

        // Simulate async save operation
        setTimeout(() => {
            let updatedSuppliers;
            if (editingSupplier) {
                // Edit existing supplier
                const index = suppliers.findIndex(s => s === editingSupplier);
                updatedSuppliers = [...suppliers];
                if (index > -1) {
                    updatedSuppliers[index] = currentName;
                }
            } else {
                // Add new supplier
                updatedSuppliers = [...suppliers, currentName];
            }

            // This is where you would call the server action to save the data
            saveSuppliers(updatedSuppliers);
            setSuppliers(updatedSuppliers.sort());
            
            toast({
                title: `Proveedor ${editingSupplier ? 'Actualizado' : 'Creado'}`,
                description: `El proveedor "${currentName}" ha sido guardado.`,
            });
            
            setIsLoading(false);
            closeDialog();
        }, 500);
    };

    const handleDelete = (supplierToDelete: string) => {
        const updatedSuppliers = suppliers.filter(s => s !== supplierToDelete);
        saveSuppliers(updatedSuppliers);
        setSuppliers(updatedSuppliers);
        toast({ title: "Proveedor Eliminado", description: `El proveedor "${supplierToDelete}" ha sido eliminado.` });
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
                    </DialogContent>
                  </Dialog>
                </div>
                <Button onClick={() => openDialog(null)}>
                    <PlusCircle className="mr-2 h-4 w-4" /> Nuevo Proveedor
                </Button>
            </header>

            <Card>
                <CardHeader>
                    <CardTitle>Listado de Proveedores</CardTitle>
                    <CardDescription>Aquí puedes ver y administrar todos tus proveedores.</CardDescription>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Nombre del Proveedor</TableHead>
                                <TableHead className="text-right">Acciones</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {suppliers.length > 0 ? (
                                suppliers.map((supplier) => (
                                    <TableRow key={supplier}>
                                        <TableCell className="font-medium">{supplier}</TableCell>
                                        <TableCell className="text-right space-x-2">
                                            <Button variant="outline" size="sm" onClick={() => openDialog(supplier)}>
                                                <Edit className="mr-2 h-4 w-4" /> Editar
                                            </Button>
                                            <Button variant="destructive" size="sm" onClick={() => handleDelete(supplier)}>
                                                <Trash2 className="mr-2 h-4 w-4" /> Eliminar
                                            </Button>
                                        </TableCell>
                                    </TableRow>
                                ))
                            ) : (
                                <TableRow>
                                    <TableCell colSpan={2} className="h-24 text-center">
                                        No hay proveedores registrados.
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>

            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>{editingSupplier ? 'Editar Proveedor' : 'Nuevo Proveedor'}</DialogTitle>
                        <DialogDescription>
                            {editingSupplier ? 'Edita el nombre del proveedor.' : 'Añade un nuevo proveedor a tu lista.'}
                        </DialogDescription>
                    </DialogHeader>
                    <div className="py-4">
                        <Label htmlFor="supplier-name">Nombre del Proveedor</Label>
                        <Input
                            id="supplier-name"
                            value={currentName}
                            onChange={(e) => setCurrentName(e.target.value)}
                            className="mt-2"
                        />
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={closeDialog}>Cancelar</Button>
                        <Button onClick={handleSave} disabled={isLoading}>
                            {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            Guardar
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}
