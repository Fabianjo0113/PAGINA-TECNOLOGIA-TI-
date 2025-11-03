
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
    { id: 0, nombre: 'DIANA CAROLINA GIRALDO ROSERO', cargo: 'COORDINADOR DE SOPORTE', area: 'GERENCIA DE TI' },
    { id: 1, nombre: 'DAYANA ALEJANDRA RODRIGUEZ PEREZ', cargo: 'ASISTENTE ADMINISTRATIVO', area: 'ADMINISTRATIVA' },
    { id: 2, nombre: 'NARVAEZ SAENZ ANGELA ESTHER', cargo: 'COORDINADORA REGIONAL BSUR', area: 'SERVICIOS' },
    { id: 3, nombre: 'CLAUDIA PATRICIA IBAÑEZ PAREDES', cargo: 'ANALISTA DE OPERACIONES', area: 'OPERACIONES' },
    { id: 4, nombre: 'HELMUTH RAFAEL HERNANDEZ MOLINA', cargo: 'GERENTE DE TI', area: 'GERENCIA DE TI' },
    { id: 5, nombre: 'JORGE ELIECER ARIAS LUGO', cargo: 'DIRECTOR DE DATOS E INFORMACION', area: 'GERENCIA DE TI' },
    { id: 6, nombre: 'JESUS DAVID PACHECO LEON', cargo: 'COORDINADOR CLOUD Y SERVICIOS TI', area: 'GERENCIA DE TI' },
    { id: 7, nombre: 'FABIAN JOSE CARBAL GONZALEZ', cargo: 'COORDINADOR DE SOPORTE', area: 'GERENCIA DE TI' },
    { id: 8, nombre: 'ANDRES FELIPE MADERA BECERRA', cargo: 'DIRECTOR DE OPERACIONES', area: 'OPERACIONES' },
    { id: 9, nombre: 'ROSA CAMILA SUAREZ VALENCIA', cargo: 'ANALISTA DE CONTRATACION', area: 'CONTRATACION' },
    { id: 10, nombre: 'ANGELICA PATRICIA ARROYO PEREZ', cargo: 'ASISTENTE DE CONTRATACION', area: 'CONTRATACION' },
    { id: 11, nombre: 'MARIA ANGELICA ALVAREZ ZAPATA', cargo: 'GESTOR DE REDES DE SERVICIO DE SALUD', area: 'SERVICIOS' },
    { id: 12, nombre: 'YULIETH PAOLA DIAZ CARREÑO', cargo: 'ASISTENTE DE GERENCIA FINANCIERA', area: 'FINANCIERA' },
    { id: 13, nombre: 'KATIA LILIBETH QUIROZ BENITEZ', cargo: 'DIRECTOR DEL DEPARTAMENTO DE PAGADURIA', area: 'FINANCIERA' },
    { id: 14, nombre: 'ANA MILENA MEZA HERAZO', cargo: 'DIRECTOR DEL DEPARTAMENTO CONTABILIDAD', area: 'FINANCIERA' },
    { id: 15, nombre: 'LISETH PAOLA CAUSIL BETHIN', cargo: 'COORDINADOR DE CONCILIACION DE CUENTAS', area: 'FINANCIERA' },
    { id: 16, nombre: 'MARIA VICTORIA BERMUDEZ NAVARRO', cargo: 'COORDINADOR DE PROYECTOS GERENCIALES', area: 'PROYECTOS' },
    { id: 17, nombre: 'CARMEN CECILIA CASTILLO BADEL', cargo: 'DIRECTOR DE AUDITORIA', area: 'AUDITORIA' },
    { id: 18, nombre: 'YENIFER PAOLA BARRIOS GONZALEZ', cargo: 'DIRECTOR DPTO DE GESTION HUMANA', area: 'GESTION HUMANA' },
    { id: 19, nombre: 'SANDRA MILENA ALVAREZ MONTERROSA', cargo: 'GERENTE DE GESTION DEL RIESGO', area: 'GESTION DEL RIESGO' },
    { id: 20, nombre: 'AURA ELENA GARRIDO CONTRERAS', cargo: 'GERENTE REGIONAL', area: 'GERENCIA REGIONAL' },
    { id: 21, nombre: 'MANUEL GUILLERMO BUELVAS PEREZ', cargo: 'GERENTE REGIONAL', area: 'GERENCIA REGIONAL' },
    { id: 22, nombre: 'MARIA VICTORIA RAMOS GONZALEZ', cargo: 'GERENTE REGIONAL', area: 'GERENCIA REGIONAL' },
    { id: 23, nombre: 'CLAUDIA PATRICIA CONTRERAS SUAREZ', cargo: 'GERENTE REGIONAL', area: 'GERENCIA REGIONAL' },
    { id: 24, nombre: 'JORGE ARMANDO PANTOJA Coral', cargo: 'GERENTE REGIONAL', area: 'GERENCIA REGIONAL' }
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
          <CardTitle className="text-base font-semibold">Listado de Líderes</CardTitle>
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
