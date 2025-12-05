"use client";

import { useState, useMemo, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { MoreHorizontal, Edit, Trash2, PlusCircle, Search } from 'lucide-react';
import { PageHeader } from '@/components/page-header';
import { lideresDeProceso as initialLideres, type LiderProceso } from '@/lib/options';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogTrigger } from '@/components/ui/dialog';
import { useForm } from 'react-hook-form';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger, AlertDialogFooter } from "@/components/ui/alert-dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import Link from 'next/link';


const LiderForm = ({ lider, onSave, onCancel }: { lider?: LiderProceso | null, onSave: (data: LiderProceso) => void, onCancel: () => void }) => {
    const form = useForm<LiderProceso>({
        defaultValues: lider || { id: Math.random(), nombre: '', cargo: '', area: '' },
    });

    const onSubmit = (data: LiderProceso) => {
        onSave(data);
    };

    return (
        <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <DialogHeader className="bg-primary text-primary-foreground p-4 rounded-t-lg -mx-6 -mt-6 mb-4">
                    <DialogTitle>{lider ? 'Editar Líder' : 'Agregar Nuevo Líder'}</DialogTitle>
                    <DialogDescription className="text-primary-foreground/80">
                        Complete la información del líder de proceso.
                    </DialogDescription>
                </DialogHeader>
                 <div className="p-6 pt-0 space-y-4">
                    <FormField control={form.control} name="nombre" render={({ field }) => (<FormItem><FormLabel>Nombre Completo</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>)} />
                    <FormField control={form.control} name="cargo" render={({ field }) => (<FormItem><FormLabel>Cargo</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>)} />
                    <FormField control={form.control} name="area" render={({ field }) => (<FormItem><FormLabel>Área/Gerencia</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>)} />
                </div>
                <DialogFooter className="p-6 pt-0">
                    <Button type="button" variant="ghost" onClick={onCancel}>Cancelar</Button>
                    <Button type="submit">Guardar Cambios</Button>
                </DialogFooter>
            </form>
        </Form>
    );
};


export default function LiderDeProcesoPage() {
  const [lideres, setLideres] = useState(initialLideres.map((l, i) => ({ ...l, id: i })));
  const [searchTerm, setSearchTerm] = useState('');
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingLider, setEditingLider] = useState<LiderProceso | null>(null);
  const [liderToDelete, setLiderToDelete] = useState<LiderProceso | null>(null);
  const { toast } = useToast();

  const filteredLideres = useMemo(() => {
    if (!searchTerm) return lideres;
    const lowercasedTerm = searchTerm.toLowerCase();
    return lideres.filter(l => 
        l.nombre.toLowerCase().includes(lowercasedTerm) ||
        l.cargo.toLowerCase().includes(lowercasedTerm) ||
        l.area.toLowerCase().includes(lowercasedTerm)
    );
  }, [lideres, searchTerm]);

  const handleSave = (data: LiderProceso) => {
      if (editingLider) {
          setLideres(lideres.map(l => l.id === data.id ? data : l));
          toast({ title: "Líder Actualizado", description: "Los datos del líder han sido modificados." });
      } else {
          setLideres([...lideres, { ...data, id: Math.random() }]);
          toast({ title: "Líder Agregado", description: "El nuevo líder ha sido añadido a la lista." });
      }
      setIsFormOpen(false);
      setEditingLider(null);
  };
  
  const handleDelete = () => {
    if (!liderToDelete) return;
    setLideres(lideres.filter(l => l.id !== liderToDelete.id));
    toast({ title: "Líder Eliminado", description: "El líder ha sido eliminado de la lista." });
    setLiderToDelete(null);
  };

  return (
    <div className="w-full space-y-6">
       <div className="relative">
        <PageHeader
            title="Líderes de Proceso"
            description="Gestiona los líderes de proceso para las solicitudes de viáticos."
        />
        <div className="absolute top-1/2 right-6 -translate-y-1/2">
             <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
                <DialogTrigger asChild>
                    <Button variant="outline" onClick={() => setEditingLider(null)}>
                        <PlusCircle className="mr-2 h-4 w-4" />
                        Agregar Líder
                    </Button>
                </DialogTrigger>
                <DialogContent className="p-0">
                    <LiderForm 
                        lider={editingLider}
                        onSave={handleSave}
                        onCancel={() => { setIsFormOpen(false); setEditingLider(null); }}
                    />
                </DialogContent>
            </Dialog>
        </div>
      </div>

      <Card>
        <CardHeader>
            <div className="relative w-full max-w-sm">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input 
                    placeholder="Buscar líder, cargo o área..."
                    className="pl-10 h-10"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                />
            </div>
        </CardHeader>
        <CardContent className="pt-0">
            <div className="rounded-md border">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Nombre</TableHead>
                            <TableHead>Cargo</TableHead>
                            <TableHead>Área / Gerencia</TableHead>
                            <TableHead className="text-right">Acciones</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {filteredLideres.length > 0 ? filteredLideres.map(lider => (
                            <TableRow key={lider.id}>
                                <TableCell className="font-medium">{lider.nombre}</TableCell>
                                <TableCell>{lider.cargo}</TableCell>
                                <TableCell>{lider.area}</TableCell>
                                <TableCell className="text-right">
                                    <DropdownMenu>
                                        <DropdownMenuTrigger asChild>
                                            <Button variant="ghost" size="icon"><MoreHorizontal className="h-4 w-4" /></Button>
                                        </DropdownMenuTrigger>
                                        <DropdownMenuContent>
                                            <DropdownMenuItem onClick={() => { setEditingLider(lider); setIsFormOpen(true); }}>
                                                <Edit className="mr-2 h-4 w-4" /> Editar
                                            </DropdownMenuItem>
                                             <DropdownMenuItem className="text-destructive focus:text-destructive focus:bg-destructive/10" onClick={() => setLiderToDelete(lider)}>
                                                <Trash2 className="mr-2 h-4 w-4" /> Eliminar
                                            </DropdownMenuItem>
                                        </DropdownMenuContent>
                                    </DropdownMenu>
                                </TableCell>
                            </TableRow>
                        )) : (
                            <TableRow>
                                <TableCell colSpan={4} className="text-center h-24">No se encontraron resultados.</TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
            </div>
        </CardContent>
      </Card>

      <AlertDialog open={!!liderToDelete} onOpenChange={(open) => !open && setLiderToDelete(null)}>
          <AlertDialogContent>
              <AlertDialogHeader>
                  <AlertDialogTitle>¿Estás seguro?</AlertDialogTitle>
                  <AlertDialogDescription>
                    Esta acción eliminará a <strong>{liderToDelete?.nombre}</strong> de la lista de líderes.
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
  );
}
