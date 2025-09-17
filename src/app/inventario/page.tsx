
"use client";

import React, { useEffect, useState, useMemo } from 'react';
import { getInventarioEquipos } from '@/lib/actions';
import type { InventarioEquipoData } from '@/lib/schema';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import { PlusCircle, Search, Pencil, Eye, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { DeleteInventarioButton } from '@/components/delete-inventario-button';
import { Skeleton } from '@/components/ui/skeleton';

export default function InventarioPage() {
    const [equipos, setEquipos] = useState<(InventarioEquipoData & { id: string })[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');

    useEffect(() => {
        async function fetchData() {
            setLoading(true);
            const data = await getInventarioEquipos();
            setEquipos(data);
            setLoading(false);
        }
        fetchData();
    }, []);
    
    const filteredEquipos = useMemo(() => {
        if (!searchTerm) {
            return equipos;
        }
        const lowercasedFilter = searchTerm.toLowerCase();
        return equipos.filter(equipo =>
            Object.values(equipo).some(value =>
                String(value).toLowerCase().includes(lowercasedFilter)
            )
        );
    }, [searchTerm, equipos]);

    const renderSkeleton = () => (
        [...Array(5)].map((_, i) => (
            <TableRow key={i}>
                {[...Array(7)].map((_, j) => (
                    <TableCell key={j}><Skeleton className="h-5 w-full" /></TableCell>
                ))}
            </TableRow>
        ))
    );

    return (
        <div className="w-full space-y-6">
            <header className="flex flex-col sm:flex-row justify-between sm:items-center gap-4">
                <div>
                    <h1 className="text-3xl font-bold">Inventario de Equipos</h1>
                    <p className="text-muted-foreground">Consulta, añade y gestiona los activos tecnológicos de la organización.</p>
                </div>
                <Button asChild>
                    <Link href="/inventario/new">
                        <PlusCircle className="mr-2 h-4 w-4" /> Añadir Equipo
                    </Link>
                </Button>
            </header>
            <Card>
                <CardHeader>
                    <div className="flex justify-between items-center">
                        <div>
                            <CardTitle>Listado de Activos</CardTitle>
                            <CardDescription>Actualmente hay {equipos.length} equipos registrados.</CardDescription>
                        </div>
                        <div className="relative w-full max-w-sm">
                            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                            <Input
                                type="search"
                                placeholder="Buscar en todo el inventario..."
                                className="pl-8"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                            />
                        </div>
                    </div>
                </CardHeader>
                <CardContent className="p-0">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Nombre Equipo</TableHead>
                                <TableHead>Serial</TableHead>
                                <TableHead>Responsable</TableHead>
                                <TableHead>Ubicación</TableHead>
                                <TableHead>Fecha de Compra</TableHead>
                                <TableHead>Estado</TableHead>
                                <TableHead className="text-right">Acciones</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {loading ? renderSkeleton() : filteredEquipos.length > 0 ? filteredEquipos.map((equipo) => (
                                <TableRow key={equipo.id}>
                                    <TableCell className="font-medium">{equipo.nombreEquipo || 'N/A'}</TableCell>
                                    <TableCell>{equipo.serial_no}</TableCell>
                                    <TableCell>{equipo.usuario || 'N/A'}</TableCell>
                                    <TableCell>{equipo.localizacion || 'N/A'}</TableCell>
                                    <TableCell>{equipo.fechaCompra ? format(new Date(equipo.fechaCompra), 'dd/MM/yyyy') : 'N/A'}</TableCell>
                                    <TableCell>{equipo.estado || 'N/A'}</TableCell>
                                    <TableCell className="text-right">
                                        <div className="flex justify-end gap-2">
                                            <Button variant="outline" size="icon" asChild>
                                                <Link href={`/inventario/${equipo.id}/edit`}>
                                                    <Pencil className="h-4 w-4" />
                                                </Link>
                                            </Button>
                                            <DeleteInventarioButton equipoId={equipo.id} equipoName={equipo.nombreEquipo || 'Equipo sin nombre'} />
                                        </div>
                                    </TableCell>
                                </TableRow>
                            )) : (
                                <TableRow>
                                    <TableCell colSpan={7} className="h-24 text-center text-muted-foreground">
                                        No se encontraron equipos.
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>
        </div>
    );
}
