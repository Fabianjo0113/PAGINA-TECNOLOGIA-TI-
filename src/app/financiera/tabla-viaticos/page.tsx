
"use client";

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { PlusCircle, FileText } from 'lucide-react';
import Link from 'next/link';

// Mock data for display purposes
const mockViaticos = [
  { id: 'VIA-001', fecha: '2024-07-15', solicitante: 'Juan Pérez', destino: 'Barranquilla', total: 150000, estado: 'Aprobado' },
  { id: 'VIA-002', fecha: '2024-07-18', solicitante: 'Ana García', destino: 'Bogotá', total: 250000, estado: 'Pendiente' },
  { id: 'VIA-003', fecha: '2024-07-20', solicitante: 'Carlos López', destino: 'Medellín', total: 180000, estado: 'Rechazado' },
];

export default function TablaViaticosPage() {
  return (
    <div className="w-full">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold">Historial de Viáticos</h1>
        <Button asChild>
          <Link href="/financiera/viaticos">
            <PlusCircle className="mr-2 h-4 w-4" /> Nueva Solicitud
          </Link>
        </Button>
      </div>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText />
            <span>Historial de Viáticos</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>ID Solicitud</TableHead>
                <TableHead>Fecha</TableHead>
                <TableHead>Solicitante</TableHead>
                <TableHead>Destino</TableHead>
                <TableHead>Total</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead className="text-right">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {mockViaticos.map((viatico) => (
                <TableRow key={viatico.id}>
                  <TableCell className="font-medium">{viatico.id}</TableCell>
                  <TableCell>{viatico.fecha}</TableCell>
                  <TableCell>{viatico.solicitante}</TableCell>
                  <TableCell>{viatico.destino}</TableCell>
                  <TableCell>{new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP' }).format(viatico.total)}</TableCell>
                  <TableCell>{viatico.estado}</TableCell>
                  <TableCell className="text-right">
                    <Button variant="outline" size="sm">Ver</Button>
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
