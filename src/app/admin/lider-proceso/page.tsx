
"use client";

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { MoreHorizontal, Edit, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { PageHeader } from '@/components/page-header';

// Hardcoded data as the single source of truth for this feature
const initialLideres = [
  {
    id: 0,
    nombre: 'DIANA CAROLINA GIRALDO ROSERO',
    cargo: 'COORDINADOR DE SOPORTE',
    area: 'GERENCIA DE TI',
  },
  {
    id: 1,
    nombre: 'DAYANA ALEJANDRA RODRIGUEZ PEREZ',
    cargo: 'ASISTENTE ADMINISTRATIVO',
    area: 'ADMINISTRATIVA',
  },
  {
    id: 2,
    nombre: 'NARVAEZ SAENZ ANGELA ESTHER',
    cargo: 'COORDINADORA REGIONAL BSUR',
    area: 'SERVICIOS',
  },
  {
    id: 3,
    nombre: 'CLAUDIA PATRICIA IBAÑEZ PAREDES',
    cargo: 'ANALISTA DE OPERACIONES',
    area: 'OPERACIONES',
  },
];


export default function LiderDeProcesoPage() {
  const [lideres, setLideres] = useState(initialLideres);
  
  return (
    <div className="w-full space-y-6">
      <PageHeader
        title="Líderes de Proceso"
        description="Gestiona los líderes de proceso para las solicitudes de viáticos."
      />

      <Card>
        <CardHeader>
          <CardTitle>Listado de Líderes</CardTitle>
          <CardDescription>
            Estos son los líderes actualmente configurados en el sistema.
          </CardDescription>
        </CardHeader>
        <CardContent>
            <Table>
                <TableHeader>
                    <TableRow>
                    <TableHead>Nombre</TableHead>
                    <TableHead>Cargo</TableHead>
                    <TableHead>Área/Dependencia</TableHead>
                    <TableHead className="text-right">Acciones</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {lideres.map((lider) => (
                    <TableRow key={lider.id}>
                        <TableCell className="font-medium">{lider.nombre}</TableCell>
                        <TableCell>{lider.cargo}</TableCell>
                        <TableCell>{lider.area}</TableCell>
                        <TableCell className="text-right">
                          <Button asChild variant="outline" size="sm">
                            <Link href={`/admin/lider-proceso/${lider.id}/edit`}>
                               <Edit className="mr-2 h-4 w-4"/> Editar
                            </Link>
                          </Button>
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
