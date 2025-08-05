
"use client";

import { useState, useMemo, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { getInventarioEquipos } from '@/app/actions';
import { type InventarioEquipoData } from '@/lib/schema';
import { Button } from '@/components/ui/button';
import { PlusCircle } from 'lucide-react';
import Link from 'next/link';

const DATA_SEDES_PRINCIPALES = [
    "SEDE CONCEPCION CARTAGENA", "SEDE RONDA REAL", "SEDE SANTA LUCIA", "SEDE MAMONAL",
    "SEDE BARRANQUILLA", "SEDE EL CARMEN DE BOLIVAR", "SEDE SINCELEJO", "SEDE MONTERIA",
    "SEDE MAGANGUE", "SEDE SANTA MARTA", "SEDE VALLEDUPAR", "SEDE RIOACHA", "SEDE BOGOTA"
];


const CronogramaTable = ({ title, data }: { title: string, data: string[] }) => {
  const daysInMonth = Array.from({ length: 31 }, (_, i) => i + 1);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-center pt-4">CRONOGRAMA DE MANTENIMIENTO PREVENTIVO {new Date().getFullYear()}</CardTitle>
      </CardHeader>
      <CardContent className="overflow-x-auto">
        <Table className="border border-collapse min-w-full">
          <TableHeader>
            <TableRow className="bg-blue-800 text-white">
              <TableHead colSpan={2} className="border text-center font-bold text-white text-xs p-1">{title}</TableHead>
              <TableHead colSpan={33} className="border text-center font-bold text-white text-xs p-1">FECHAS MANTENIMIENTOS</TableHead>
              <TableHead rowSpan={2} className="border text-center font-bold text-white text-xs p-1 align-bottom">OBSERVACIONES</TableHead>
            </TableRow>
            <TableRow className="bg-blue-800 text-white">
              <TableHead className="border text-center font-bold text-white text-xs p-1 min-w-[200px]" colSpan={2}>MUNICIPIO</TableHead>
              {daysInMonth.map(day => (
                <TableHead key={day} className="border text-center font-bold text-white text-xs p-1">{day}</TableHead>
              ))}
              <TableHead className="border text-center font-bold text-white text-xs p-1">1</TableHead>
              <TableHead className="border text-center font-bold text-white text-xs p-1">2</TableHead>
              <TableHead className="border text-center font-bold text-white text-xs p-1 min-w-[100px]">ESTADO</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.length > 0 ? data.map((municipio, index) => (
              <TableRow key={index}>
                <TableCell colSpan={2} className="border border-slate-300 text-left text-xs p-1">{municipio}</TableCell>
                {daysInMonth.map(day => (
                  <TableCell key={day} className="border border-slate-300 text-center text-xs p-1">
                    <Checkbox id={`${municipio}-${day}`} />
                  </TableCell>
                ))}
                <TableCell className="border border-slate-300 text-center text-xs p-1">
                  <Checkbox id={`${municipio}-sem1`} />
                </TableCell>
                <TableCell className="border border-slate-300 text-center text-xs p-1">
                  <Checkbox id={`${municipio}-sem2`} />
                </TableCell>
                <TableCell className="border border-slate-300 text-center text-xs p-1"></TableCell>
                <TableCell className="border border-slate-300 text-center text-xs p-1"></TableCell>
              </TableRow>
            )) : (
              <TableRow>
                <TableCell colSpan={38} className="text-center h-24 text-muted-foreground">
                    Seleccione un municipio para ver el cronograma.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
};

export default function MantenimientoCronogramaPage() {
  const [selectedView, setSelectedView] = useState("FEBRERO");
  const [municipios, setMunicipios] = useState<string[]>([]);
  const [selectedMunicipio, setSelectedMunicipio] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchMunicipios() {
        setLoading(true);
        const inventario = await getInventarioEquipos();
        const uniqueMunicipios = [...new Set(inventario.map(item => item.ubicacion).filter(Boolean) as string[])];
        setMunicipios(uniqueMunicipios.sort());
        setLoading(false);
    }
    fetchMunicipios();
  }, []);

  const months = ["FEBRERO", "MARZO", "ABRIL", "MAYO", "JUNIO", "JULIO", "AGOSTO", "SEPTIEMBRE", "OCTUBRE", "NOVIEMBRE", "DICIEMBRE"];
  
  const filteredData = useMemo(() => {
    if (selectedView === 'DATA_SEDES_PRINCIPALES') {
        return selectedMunicipio ? DATA_SEDES_PRINCIPALES.filter(s => s === selectedMunicipio) : DATA_SEDES_PRINCIPALES;
    }
    return selectedMunicipio ? [selectedMunicipio] : [];
  }, [selectedMunicipio, selectedView]);

  const handleClearFilter = () => {
    setSelectedMunicipio(null);
  };
  
  return (
    <div className="w-full space-y-4">
        <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
             <div className="flex flex-wrap gap-2 items-center">
                <Select value={selectedView} onValueChange={setSelectedView}>
                    <SelectTrigger className="w-full sm:w-[180px]">
                        <SelectValue placeholder="Seleccionar vista" />
                    </SelectTrigger>
                    <SelectContent>
                        {months.map(view => (
                            <SelectItem key={view} value={view}>{view.replace(/_/g, ' ')}</SelectItem>
                        ))}
                         <SelectItem value="DATA_SEDES_PRINCIPALES">SEDES PRINCIPALES</SelectItem>
                    </SelectContent>
                </Select>
                 <Select value={selectedMunicipio || ''} onValueChange={(value) => setSelectedMunicipio(value || null)}>
                    <SelectTrigger className="w-full sm:w-[220px]">
                        <SelectValue placeholder="Seleccionar municipio..." />
                    </SelectTrigger>
                    <SelectContent>
                        {loading ? (
                            <SelectItem value="loading" disabled>Cargando municipios...</SelectItem>
                        ) : (
                            (selectedView === 'DATA_SEDES_PRINCIPALES' ? DATA_SEDES_PRINCIPALES : municipios).map(municipio => (
                                <SelectItem key={municipio} value={municipio}>{municipio}</SelectItem>
                            ))
                        )}
                    </SelectContent>
                </Select>
                 {selectedMunicipio && (
                    <Button variant="ghost" onClick={handleClearFilter}>Limpiar Filtro</Button>
                )}
            </div>
            <Button asChild>
                <Link href="/mantenimiento/listado">
                    <PlusCircle className="mr-2 h-4 w-4" /> Agregar Tarea
                </Link>
            </Button>
        </div>
        
        <CronogramaTable 
          title={selectedView === 'DATA_SEDES_PRINCIPALES' ? 'SEDES PRINCIPALES' : selectedView} 
          data={filteredData} 
        />
    </div>
  );
}
