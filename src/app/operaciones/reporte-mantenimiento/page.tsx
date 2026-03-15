
"use client";

import React, { useState, useEffect, useMemo } from 'react';
import { getSedes } from '@/lib/actions/sedes';
import { getInventarioEquipos } from '@/lib/actions/inventory';
import { getActas } from '@/lib/actions/actas';
import type { SedeData, InventarioEquipoData, ActaData } from '@/lib/schema';

import { AppShell } from "@/components/app-shell";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import ReporteMantenimientoLoading from './loading';
import { useInventory } from '@/contexts/inventory-context';

export default function ReporteMantenimientoPage() {
    const { equipos, sedes, loading: inventoryLoading } = useInventory();
    const [actas, setActas] = useState<ActaData[]>([]);
    const [loadingActas, setLoadingActas] = useState(true);
    const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
    const [selectedSemester, setSelectedSemester] = useState<'1' | '2'>(Math.floor(new Date().getMonth() / 6) + 1 === 1 ? '1' : '2');

    useEffect(() => {
        async function loadActas() {
            setLoadingActas(true);
            const actasData = await getActas();
            setActas(actasData);
            setLoadingActas(false);
        }
        loadActas();
    }, []);

    const loading = inventoryLoading || loadingActas;

    const processedData = useMemo(() => {
        if (loading) return [];

        const actasForYear = actas.filter(a => a.fechaMantenimiento && new Date(a.fechaMantenimiento as string).getFullYear() === selectedYear);
        
        const equiposPorSede = new Map<string, number>();
        equipos.forEach(eq => {
            if (eq.ubicacion && eq.tipo && ['LAPTOP', 'ESCRITORIO', 'TODO EN UNO'].includes(eq.tipo.toUpperCase())) {
                equiposPorSede.set(eq.ubicacion, (equiposPorSede.get(eq.ubicacion) || 0) + 1);
            }
        });
        
        const actasPorSedeMes = new Map<string, number[]>();
        actasForYear.forEach(acta => {
            if (acta.sede) {
                const month = new Date(acta.fechaMantenimiento as string).getMonth(); // 0-11
                if (!actasPorSedeMes.has(acta.sede)) {
                    actasPorSedeMes.set(acta.sede, Array(12).fill(0));
                }
                const counts = actasPorSedeMes.get(acta.sede)!;
                counts[month]++;
            }
        });
        
        return sedes.map(sede => {
            const sedeName = sede.municipio;
            const totalEquipos = equiposPorSede.get(sedeName) || 0;
            const monthlyCounts = actasPorSedeMes.get(sedeName) || Array(12).fill(0);
            return {
                sede: sedeName,
                dependencia: sede.regional,
                cantidadEquipos: totalEquipos,
                monthlyCounts: monthlyCounts
            };
        }).filter(row => row.cantidadEquipos > 0).sort((a,b) => a.sede.localeCompare(b.sede));

    }, [sedes, equipos, actas, selectedYear, loading]);

    const monthsToShow = selectedSemester === '1' ? [0, 1, 2, 3, 4, 5] : [6, 7, 8, 9, 10, 11];
    const monthLabels = ["ENE", "FEB", "MAR", "ABR", "MAY", "JUN", "JUL", "AGO", "SEP", "OCT", "NOV", "DIC"];

    const totals = useMemo(() => {
        const monthlyTotals = Array(12).fill(0);
        processedData.forEach(row => {
            row.monthlyCounts.forEach((count, index) => {
                monthlyTotals[index] += count;
            });
        });
        const totalEquiposGeneral = processedData.reduce((acc, row) => acc + row.cantidadEquipos, 0);
        const percentages = monthlyTotals.map(total => totalEquiposGeneral > 0 ? (total / totalEquiposGeneral) * 100 : 0);
        return { monthlyTotals, percentages };
    }, [processedData]);

    const years = Array.from({ length: 5 }, (_, i) => new Date().getFullYear() - i);

    if (loading) {
        return <ReporteMantenimientoLoading />;
    }

    return (
        <AppShell>
            <div className="w-full space-y-6">
                <PageHeader title="Reporte de Cumplimiento de Mantenimientos" description="Visualiza el progreso de los mantenimientos preventivos por sede y semestre." />
                <Card>
                    <CardHeader>
                        <div className="flex flex-col sm:flex-row gap-4">
                            <Select value={String(selectedYear)} onValueChange={(val) => setSelectedYear(Number(val))}>
                                <SelectTrigger className="w-full sm:w-[180px]"><SelectValue /></SelectTrigger>
                                <SelectContent>{years.map(y => <SelectItem key={y} value={String(y)}>Año {y}</SelectItem>)}</SelectContent>
                            </Select>
                            <Select value={selectedSemester} onValueChange={(val) => setSelectedSemester(val as '1' | '2')}>
                                <SelectTrigger className="w-full sm:w-[180px]"><SelectValue /></SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="1">I Semestre</SelectItem>
                                    <SelectItem value="2">II Semestre</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </CardHeader>
                    <CardContent className="overflow-x-auto">
                        <Table>
                            <TableHeader>
                                <TableRow className="bg-muted/50">
                                    <TableHead className="font-bold">SEDE</TableHead>
                                    <TableHead className="font-bold text-center">CANT. EQUIPOS</TableHead>
                                    {monthsToShow.map(monthIndex => (
                                        <TableHead key={monthIndex} className="font-bold text-center">{monthLabels[monthIndex]}</TableHead>
                                    ))}
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {processedData.map((row, index) => (
                                    <TableRow key={index}>
                                        <TableCell className="font-medium">{row.sede}</TableCell>
                                        <TableCell className="text-center">{row.cantidadEquipos}</TableCell>
                                        {monthsToShow.map(monthIndex => (
                                            <TableCell key={monthIndex} className="text-center">
                                                {row.monthlyCounts[monthIndex] > 0 ? (
                                                    <span className="inline-block bg-green-100 text-green-800 text-xs font-semibold px-2 py-1 rounded-full">{row.monthlyCounts[monthIndex]}</span>
                                                ) : 0}
                                            </TableCell>
                                        ))}
                                    </TableRow>
                                ))}
                            </TableBody>
                            <TableRow className="bg-muted font-bold">
                                <TableCell>TOTAL EJECUTADOS</TableCell>
                                <TableCell></TableCell>
                                {monthsToShow.map(monthIndex => (
                                    <TableCell key={monthIndex} className="text-center">{totals.monthlyTotals[monthIndex]}</TableCell>
                                ))}
                            </TableRow>
                             <TableRow className="bg-blue-50 font-bold text-blue-800">
                                <TableCell>PORCENTAJE CUMPLIMIENTO</TableCell>
                                <TableCell></TableCell>
                                {monthsToShow.map(monthIndex => (
                                    <TableCell key={monthIndex} className="text-center">{totals.percentages[monthIndex].toFixed(1)}%</TableCell>
                                ))}
                            </TableRow>
                        </Table>
                    </CardContent>
                </Card>
            </div>
        </AppShell>
    );
}
