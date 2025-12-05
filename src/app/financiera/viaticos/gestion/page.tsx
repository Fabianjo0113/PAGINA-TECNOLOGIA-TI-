"use client";

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Card, CardContent, CardDescription, CardFooter } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { MoreHorizontal, Edit, Trash2, PlusCircle, Search, Loader2 } from 'lucide-react';
import { PageHeader } from '@/components/page-header';
import { getViaticosData, saveViaticoRate, deleteViaticoRate, type ViaticoRate } from '@/lib/actions';
import { Dialog, DialogContent, DialogTrigger } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { ViaticoRateForm } from '@/components/viatico-rate-form';
import Link from 'next/link';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

const formatCurrency = (value: number | undefined | null) => {
    if (value === undefined || value === null) return 'N/A';
    return new Intl.NumberFormat('es-CO', {
        style: 'currency',
        currency: 'COP',
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
    }).format(value);
};

export default function GestionViaticosPage() {
    const [viaticos, setViaticos] = useState<(ViaticoRate & { id: string })[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [editingRate, setEditingRate] = useState<(ViaticoRate & { id: string }) | null>(null);
    const [rateToDelete, setRateToDelete] = useState<(ViaticoRate & { id: string }) | null>(null);
    const { toast } = useToast();

    const fetchRates = useCallback(async () => {
        setLoading(true);
        const data = await getViaticosData();
        setViaticos(data);
        setLoading(false);
    }, []);

    useEffect(() => {
        fetchRates();
    }, [fetchRates]);

    const filteredRates = useMemo(() => {
        if (!searchTerm) return viaticos;
        const lowercasedTerm = searchTerm.toLowerCase();
        return viaticos.filter(v =>
            v.municipio.toLowerCase().includes(lowercasedTerm) ||
            v.section.toLowerCase().includes(lowercasedTerm)
        );
    }, [viaticos, searchTerm]);

    const handleSave = async (data: ViaticoRate) => {
        setIsSaving(true);
        const result = await saveViaticoRate(data, editingRate?.id);
        setIsSaving(false);

        if (result.success) {
            toast({ title: `Tarifa ${editingRate ? 'Actualizada' : 'Creada'}`, description: `La tarifa para "${data.municipio}" ha sido guardada.` });
            handleCloseForm();
            fetchRates();
        } else {
            toast({ title: "Error", description: result.error || "No se pudo guardar la tarifa.", variant: "destructive" });
        }
    };

    const handleDelete = async () => {
        if (!rateToDelete) return;
        const result = await deleteViaticoRate(rateToDelete.id);
        if (result.success) {
            toast({ title: "Tarifa Eliminada", description: `La tarifa para "${rateToDelete.municipio}" ha sido eliminada.` });
            setRateToDelete(null);
            fetchRates();
        } else {
            toast({ title: "Error", description: result.error || "No se pudo eliminar la tarifa.", variant: "destructive" });
        }
    };

    const handleOpenForm = (rate: (ViaticoRate & { id: string }) | null = null) => {
        setEditingRate(rate);
        setIsFormOpen(true);
    };

    const handleCloseForm = () => {
        setEditingRate(null);
        setIsFormOpen(false);
    };

    const cities = ['cartagena', 'barranquilla', 'santamarta', 'monteria', 'sincelejo', 'elcarmendebolivar', 'magangue'];

    return (
        <TooltipProvider>
            <div className="w-full space-y-6">
                <div className="relative">
                    <PageHeader
                        title="Gestión de Tarifas de Viáticos"
                        description="Administra todas las tarifas de transporte y viáticos por municipio."
                    />
                     <div className="absolute top-1/2 right-6 -translate-y-1/2 flex items-center gap-2">
                         <div className="relative w-full max-w-sm hidden sm:block">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                            <Input
                                placeholder="Buscar por municipio o sección..."
                                className="pl-10 h-10"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                            />
                        </div>
                         <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
                            <Tooltip>
                                <TooltipTrigger asChild>
                                     <DialogTrigger asChild>
                                        <Button asChild className="h-12 w-12 rounded-full" onClick={() => handleOpenForm()}>
                                             <Link href="#">
                                                <PlusCircle className="h-6 w-6" />
                                                <span className="sr-only">Agregar Tarifa</span>
                                            </Link>
                                        </Button>
                                    </DialogTrigger>
                                </TooltipTrigger>
                                <TooltipContent>
                                    <p>Agregar Tarifa</p>
                                </TooltipContent>
                            </Tooltip>
                            <DialogContent className="max-w-4xl p-0">
                                <ViaticoRateForm
                                    rate={editingRate}
                                    onSave={handleSave}
                                    onCancel={handleCloseForm}
                                    isSaving={isSaving}
                                />
                            </DialogContent>
                        </Dialog>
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
                           <div className="overflow-x-auto border rounded-lg">
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>Municipio</TableHead>
                                            <TableHead>Sección</TableHead>
                                            {cities.map(city => <TableHead key={city} className="capitalize text-center">{city.replace('elcarmendebolivar', 'El Carmen')}</TableHead>)}
                                            <TableHead className="text-right">Acciones</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {filteredRates.length > 0 ? filteredRates.map(rate => (
                                            <TableRow key={rate.id}>
                                                <TableCell className="font-medium">{rate.municipio}</TableCell>
                                                <TableCell>{rate.section}</TableCell>
                                                {cities.map(city => (
                                                    <TableCell key={`${rate.id}-${city}`} className="text-center">
                                                        {formatCurrency((rate[city as keyof ViaticoRate] as number[] | undefined)?.[2]) || 'N/A'}
                                                    </TableCell>
                                                ))}
                                                <TableCell className="text-right">
                                                    <DropdownMenu>
                                                        <DropdownMenuTrigger asChild>
                                                            <Button variant="ghost" size="icon"><MoreHorizontal className="h-4 w-4" /></Button>
                                                        </DropdownMenuTrigger>
                                                        <DropdownMenuContent>
                                                            <DropdownMenuItem onClick={() => handleOpenForm(rate)}>
                                                                <Edit className="mr-2 h-4 w-4" /> Editar
                                                            </DropdownMenuItem>
                                                            <DropdownMenuItem className="text-destructive focus:text-destructive focus:bg-destructive/10" onClick={() => setRateToDelete(rate)}>
                                                                <Trash2 className="mr-2 h-4 w-4" /> Eliminar
                                                            </DropdownMenuItem>
                                                        </DropdownMenuContent>
                                                    </DropdownMenu>
                                                </TableCell>
                                            </TableRow>
                                        )) : (
                                            <TableRow>
                                                <TableCell colSpan={cities.length + 3} className="text-center h-24">No se encontraron tarifas.</TableCell>
                                            </TableRow>
                                        )}
                                    </TableBody>
                                </Table>
                           </div>
                        )}
                    </CardContent>
                     <CardFooter>
                        <div className="text-xs text-muted-foreground">
                            Mostrando <strong>{filteredRates.length}</strong> de <strong>{viaticos.length}</strong> tarifas.
                        </div>
                    </CardFooter>
                </Card>
                
                <AlertDialog open={!!rateToDelete} onOpenChange={(open) => !open && setRateToDelete(null)}>
                    <AlertDialogContent>
                        <AlertDialogHeader>
                            <AlertDialogTitle>¿Estás seguro?</AlertDialogTitle>
                            <AlertDialogDescription>
                                Esta acción eliminará permanentemente la tarifa para <strong>{rateToDelete?.municipio}</strong>.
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