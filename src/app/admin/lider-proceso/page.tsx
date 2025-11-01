
"use client";

import React, { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Briefcase, Download, Upload, Pencil, Search, MoreHorizontal } from 'lucide-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import Link from 'next/link';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Dialog, DialogTrigger, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogClose } from '@/components/ui/dialog';


const lideres = [
  {
    nombre: 'DIANA CAROLINA GIRALDO ROSERO',
    cargo: 'COORDINADOR DE SOPORTE',
    area: 'GERENCIA DE TI',
  },
  {
    nombre: 'DAYANA ALEJANDRA RODRIGUEZ PEREZ',
    cargo: 'ASISTENTE ADMINISTRATIVO',
    area: 'ADMINISTRATIVA',
  },
  {
    nombre: 'NARVAEZ SAENZ ANGELA ESTHER',
    cargo: 'COORDINADORA REGIONAL BSUR',
    area: 'SERVICIOS',
  },
  {
    nombre: 'CLAUDIA PATRICIA IBAÑEZ PAREDES',
    cargo: 'ANALISTA DE OPERACIONES',
    area: 'OPERACIONES',
  },
];

export default function LiderDeProcesoPage() {
  const [searchTerm, setSearchTerm] = useState('');

  const filteredLideres = useMemo(() => {
    if (!searchTerm) {
      return lideres;
    }
    const lowercasedFilter = searchTerm.toLowerCase();
    return lideres.filter(lider =>
      lider.nombre.toLowerCase().includes(lowercasedFilter) ||
      lider.cargo.toLowerCase().includes(lowercasedFilter) ||
      lider.area.toLowerCase().includes(lowercasedFilter)
    );
  }, [searchTerm]);

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      // The filtering is already happening on change, but this prevents form submission if it's in a form
      event.preventDefault();
    }
  };

  return (
    <div className="w-full space-y-6">
      <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="space-y-1">
          <h1 className="text-xl font-bold tracking-tight">Líder de Proceso</h1>
          <p className="text-muted-foreground">Gestiona los líderes de proceso para las aprobaciones.</p>
        </div>
        <div className="flex items-center gap-2">
           <Dialog>
            <DialogTrigger asChild>
              <Button variant="outline">
                <Upload className="mr-2 h-4 w-4" /> Importar
              </Button>
            </DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Función no disponible</DialogTitle>
                    <DialogDescription>La importación masiva de líderes de proceso aún no está implementada.</DialogDescription>
                </DialogHeader>
                <DialogFooter>
                    <DialogClose asChild><Button>Cerrar</Button></DialogClose>
                </DialogFooter>
            </DialogContent>
           </Dialog>
           <Dialog>
             <DialogTrigger asChild>
                <Button variant="outline">
                    <Download className="mr-2 h-4 w-4" /> Exportar
                </Button>
            </DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Función no disponible</DialogTitle>
                    <DialogDescription>La exportación masiva de líderes de proceso aún no está implementada.</DialogDescription>
                </DialogHeader>
                <DialogFooter>
                    <DialogClose asChild><Button>Cerrar</Button></DialogClose>
                </DialogFooter>
            </DialogContent>
           </Dialog>
        </div>
      </header>
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <Briefcase />
            <span>Listado de Líderes de Proceso</span>
          </CardTitle>
           <div className="relative">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Buscar..."
              className="pl-8"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              onKeyDown={handleKeyDown}
            />
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>NOMBRE DEL SUPERIOR</TableHead>
                <TableHead>DEPENDENCIA DE AREA</TableHead>
                <TableHead>CARGO</TableHead>
                <TableHead className="text-right">ACCIONES</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredLideres.map((lider, index) => (
                <TableRow key={index}>
                  <TableCell className="font-medium">{lider.nombre}</TableCell>
                  <TableCell>{lider.area}</TableCell>
                  <TableCell>{lider.cargo}</TableCell>
                  <TableCell className="text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" className="h-8 w-8 p-0">
                          <span className="sr-only">Abrir menú</span>
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem asChild>
                          <Link href={`/admin/lider-proceso/${index}/edit`}>
                            <Pencil className="mr-2 h-4 w-4" /> Editar
                          </Link>
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
