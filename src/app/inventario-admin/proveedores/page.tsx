
"use client";

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogTrigger, DialogClose } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { PlusCircle, Building, Edit, Trash2, Loader2, Info } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { initialSuppliers, setSuppliers as saveSuppliers, type Supplier } from '@/lib/suppliers';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';

const supplierSchema = z.object({
  nombre: z.string().min(3, "El nombre es requerido."),
  nit: z.string().min(5, "El NIT es requerido."),
  direccion: z.string().min(5, "La dirección es requerida."),
  ciudad: z.string().min(3, "La ciudad es requerida."),
  telefono: z.string().min(7, "El teléfono es requerido."),
  email: z.string().email("Correo electrónico inválido."),
  contacto: z.string().min(3, "El nombre del contacto es requerido."),
});

type SupplierFormValues = z.infer<typeof supplierSchema>;


export default function ProveedoresPage() {
    const [suppliers, setSuppliers] = useState<Supplier[]>([]);
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [editingSupplier, setEditingSupplier] = useState<Supplier | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const { toast } = useToast();

    const form = useForm<SupplierFormValues>({
        resolver: zodResolver(supplierSchema),
    });

    useEffect(() => {
        // In a real app, you would fetch this from a database.
        setSuppliers(initialSuppliers);
    }, []);

    const openDialog = (supplier: Supplier | null = null) => {
        setEditingSupplier(supplier);
        if (supplier) {
            form.reset(supplier);
        } else {
            form.reset({ nombre: '', nit: '', direccion: '', ciudad: '', telefono: '', email: '', contacto: '' });
        }
        setIsDialogOpen(true);
    };

    const closeDialog = () => {
        setIsDialogOpen(false);
        setEditingSupplier(null);
        form.reset();
    };

    const handleSave = (data: SupplierFormValues) => {
        setIsLoading(true);

        // Simulate async save operation
        setTimeout(() => {
            let updatedSuppliers;
            if (editingSupplier) {
                // Edit existing supplier
                updatedSuppliers = suppliers.map(s => s.id === editingSupplier.id ? { ...s, ...data } : s);
            } else {
                // Add new supplier
                const newSupplier: Supplier = { id: new Date().toISOString(), ...data };
                updatedSuppliers = [...suppliers, newSupplier];
            }

            saveSuppliers(updatedSuppliers);
            setSuppliers(updatedSuppliers.sort((a,b) => a.nombre.localeCompare(b.nombre)));
            
            toast({
                title: `Proveedor ${editingSupplier ? 'Actualizado' : 'Creado'}`,
                description: `El proveedor "${data.nombre}" ha sido guardado.`,
            });
            
            setIsLoading(false);
            closeDialog();
        }, 500);
    };

    const handleDelete = (supplierToDelete: Supplier) => {
        const updatedSuppliers = suppliers.filter(s => s.id !== supplierToDelete.id);
        saveSuppliers(updatedSuppliers);
        setSuppliers(updatedSuppliers);
        toast({ title: "Proveedor Eliminado", description: `El proveedor "${supplierToDelete.nombre}" ha sido eliminado.` });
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
                            <DialogClose asChild><Button>Cerrar</Button></DialogClose>
                        </DialogFooter>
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
                                            <Button variant="destructive" size="sm" onClick={() => handleDelete(supplier)}>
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
                </CardContent>
            </Card>

            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                <DialogContent className="sm:max-w-2xl">
                    <DialogHeader>
                        <DialogTitle>{editingSupplier ? 'Editar Proveedor' : 'Nuevo Proveedor'}</DialogTitle>
                        <DialogDescription>
                            {editingSupplier ? 'Edita la información del proveedor.' : 'Completa los detalles para el nuevo proveedor.'}
                        </DialogDescription>
                    </DialogHeader>
                    <Form {...form}>
                        <form onSubmit={form.handleSubmit(handleSave)} className="grid gap-4 py-4 max-h-[70vh] overflow-y-auto px-1">
                             <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <FormField control={form.control} name="nombre" render={({ field }) => (
                                    <FormItem><FormLabel>Nombre Proveedor</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                                )} />
                                <FormField control={form.control} name="nit" render={({ field }) => (
                                    <FormItem><FormLabel>NIT</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                                )} />
                             </div>
                             <FormField control={form.control} name="direccion" render={({ field }) => (
                                <FormItem><FormLabel>Dirección</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                            )} />
                             <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <FormField control={form.control} name="ciudad" render={({ field }) => (
                                    <FormItem><FormLabel>Ciudad</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                                )} />
                                <FormField control={form.control} name="telefono" render={({ field }) => (
                                    <FormItem><FormLabel>Teléfono</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                                )} />
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <FormField control={form.control} name="email" render={({ field }) => (
                                    <FormItem><FormLabel>Email</FormLabel><FormControl><Input type="email" {...field} /></FormControl><FormMessage /></FormItem>
                                )} />
                                <FormField control={form.control} name="contacto" render={({ field }) => (
                                    <FormItem><FormLabel>Contacto Principal</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                                )} />
                            </div>
                            <DialogFooter className="pt-4">
                                <Button type="button" variant="secondary" onClick={closeDialog}>Cancelar</Button>
                                <Button type="submit" disabled={isLoading}>
                                    {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                    Guardar
                                </Button>
                            </DialogFooter>
                        </form>
                    </Form>
                </DialogContent>
            </Dialog>
        </div>
    );
}
