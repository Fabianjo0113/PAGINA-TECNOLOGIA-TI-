
"use client";

import { useState, useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from '@/components/ui/input';
import { Search } from 'lucide-react';
import { nomenclatureData, regionalData } from '@/lib/nomenclatura-data';

const NomenclaturaSection = ({ title, headers, data, example, exampleDescription }: { title: string; headers: string[]; data: { text: string; color: string }[]; example: string; exampleDescription?: React.ReactNode }) => (
  <div className="space-y-3">
    <h3 className="font-semibold text-lg text-center text-foreground">{title}</h3>
    <div className="border rounded-lg overflow-hidden">
      <Table>
        <TableHeader>
          <TableRow className="bg-muted">
            {headers.map((header, index) => (
              <TableHead key={index} className="text-center font-bold text-card-foreground">{header}</TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow>
            {data.map((cell, index) => (
              <TableCell key={index} className="text-center" style={{ backgroundColor: cell.color }}>{cell.text}</TableCell>
            ))}
          </TableRow>
        </TableBody>
      </Table>
    </div>
    <div className="bg-gray-100 p-2 rounded-md text-center font-mono text-sm">
      {example}
    </div>
    {exampleDescription && (
        <div className="bg-blue-50 text-blue-800 p-2 rounded-md text-center font-mono text-sm">
            {exampleDescription}
        </div>
    )}
  </div>
);

const NomenclatureTable = ({ data, title }: { data: typeof nomenclatureData, title: string }) => (
    <div className="space-y-2">
        {title && <h4 className="font-medium text-center">{title}</h4>}
        <div className="border rounded-lg overflow-hidden">
            <Table>
                <TableHeader>
                    <TableRow className="bg-muted">
                        <TableHead className="w-16 text-center font-bold text-card-foreground">ITEM</TableHead>
                        <TableHead className="text-center font-bold text-card-foreground">CARGOS</TableHead>
                        <TableHead className="text-center font-bold text-card-foreground">NOM</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {data.map(({ item, cargo, nom }) => (
                        <TableRow key={item}>
                            <TableCell className="text-center font-medium">{item}</TableCell>
                            <TableCell>{cargo}</TableCell>
                            <TableCell className="text-center">{nom}</TableCell>
                        </TableRow>
                    ))}
                </TableBody>
            </Table>
        </div>
    </div>
);

const RegionalTable = ({ data, title }: { data: { departamento: string, municipio: string, nom: string }[], title: string }) => {
  const half = Math.ceil(data.length / 2);
  const firstHalf = data.slice(0, half);
  const secondHalf = data.slice(half);

  if (data.length === 0) return null;

  return (
    <div className="space-y-4">
      <h3 className="font-semibold text-xl text-center text-foreground">{title}</h3>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {[firstHalf, secondHalf].map((columnData, colIndex) => (
          columnData.length > 0 && (
            <div key={colIndex} className="border rounded-lg overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted">
                    <TableHead className="text-center font-bold text-card-foreground">DEPARTAMENTO</TableHead>
                    <TableHead className="text-center font-bold text-card-foreground">MUNICIPIO</TableHead>
                    <TableHead className="text-center font-bold text-card-foreground">NOM</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {columnData.map(({ departamento, municipio, nom }, rowIndex) => (
                    <TableRow key={rowIndex}>
                      <TableCell className="text-center">{departamento}</TableCell>
                      <TableCell className="text-center">{municipio}</TableCell>
                      <TableCell className="text-center font-medium">{nom}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )
        ))}
      </div>
    </div>
  );
};


export default function NomenclaturaPage() {
    const [searchTerm, setSearchTerm] = useState('');

    const filteredNomenclatureData = useMemo(() => {
        if (!searchTerm) return nomenclatureData;
        const lowercasedFilter = searchTerm.toLowerCase();
        return nomenclatureData.filter(item =>
            item.cargo.toLowerCase().includes(lowercasedFilter) ||
            item.nom.toLowerCase().includes(lowercasedFilter) ||
            String(item.item).toLowerCase().includes(lowercasedFilter)
        );
    }, [searchTerm]);
    
    const filteredRegionalData = useMemo(() => {
      if (!searchTerm) return regionalData;
      const lowercasedFilter = searchTerm.toLowerCase();
      return regionalData.filter(item =>
        item.departamento.toLowerCase().includes(lowercasedFilter) ||
        item.municipio.toLowerCase().includes(lowercasedFilter) ||
        item.nom.toLowerCase().includes(lowercasedFilter)
      );
    }, [searchTerm]);

    const firstHalf = filteredNomenclatureData.slice(0, Math.ceil(filteredNomenclatureData.length / 2));
    const secondHalf = filteredNomenclatureData.slice(Math.ceil(filteredNomenclatureData.length / 2));

  return (
    <div className="w-full space-y-8">
      <header className="space-y-1">
        <h1 className="text-3xl font-bold tracking-tight">ESTANDAR PARA NOMBRAR LAS ESTACIONES DE TRABAJO DE USUARIO FINAL</h1>
        <p className="text-muted-foreground">
          Utilizamos un sistema de nomenclatura estandarizado para identificar y clasificar a nuestros equipos de trabajo. Este sistema facilita una rápida identificación de los equipos que hacen parte de nuestro parque tecnológico.
        </p>
      </header>

      <div className="relative w-full max-w-md">
        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
        <Input
          type="search"
          placeholder="Buscar cargo, nomenclatura o municipio..."
          className="pl-8"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-xl">1. Estructura General de la Nomenclatura</CardTitle>
          <CardDescription>La nomenclatura de los equipos sigue la siguiente estructura:</CardDescription>
        </CardHeader>
        <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                <NomenclaturaSection 
                    title="USUARIOS GERENCIAS"
                    headers={["CARGO", "AREA", "INICIALES USUARIO", "REGIONAL"]}
                    data={[
                        { text: 'AUX', color: '#a5f3fc' },
                        { text: 'FIN', color: '#bbf7d0' },
                        { text: 'EMO', color: '#f0abfc' },
                        { text: 'BNT', color: '#bfdbfe' }
                    ]}
                    example="EJEMPLO: AUX-FIN-EMO-BNT"
                    exampleDescription={(
                        <span>
                            <span style={{color: '#00BFFF'}}>AUXILIAR</span> <span style={{color: '#32CD32'}}>FINACIERO</span> <span style={{color: '#DA70D6'}}>EMORALES</span> <span style={{color: '#6495ED'}}>BOLIVAR NORTE</span>
                        </span>
                    )}
                />
                <NomenclaturaSection 
                    title="EQUIPOS SOPORTE"
                    headers={["TIPO EQUIPO", "CONSECUTIVO", "CIUDAD/MUNICIPIO", "REGIONAL"]}
                    data={[
                        { text: 'SOP', color: '#a5f3fc' },
                        { text: '1', color: '#bbf7d0' },
                        { text: 'TUR', color: '#fde047' },
                        { text: 'BNT', color: '#bfdbfe' }
                    ]}
                    example="EJEMPLO: SOP-001-TUR-BNT"
                />
                <NomenclaturaSection 
                    title="USUARIOS ATUS"
                    headers={["CARGO", "MODULO", "CIUDAD/MUNICIPIO", "REGIONAL"]}
                    data={[
                        { text: 'ATU', color: '#a5f3fc' },
                        { text: 'UNO', color: '#bbf7d0' },
                        { text: 'TUR', color: '#f0abfc' },
                        { text: 'BNT', color: '#bfdbfe' }
                    ]}
                    example="EJEMPLO: ATU-UNO-TUR-BNT"
                />
            </div>
        </CardContent>
      </Card>
      
      <Card>
          <CardHeader>
              <CardTitle className="text-xl">2. Nomenclaturas de cargos</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {firstHalf.length > 0 ? <NomenclatureTable data={firstHalf} title="" /> : <p className="text-muted-foreground">No se encontraron cargos.</p>}
              {secondHalf.length > 0 && <NomenclatureTable data={secondHalf} title="" />}
          </CardContent>
      </Card>

      <Card>
        <CardHeader>
            <CardTitle className="text-xl">3. Nomenclaturas de Regional</CardTitle>
        </CardHeader>
        <CardContent>
           <RegionalTable data={filteredRegionalData} title="" />
           {filteredRegionalData.length === 0 && <p className="text-muted-foreground text-center">No se encontraron regionales.</p>}
        </CardContent>
      </Card>
      
      <Card>
        <CardHeader>
            <CardTitle className="text-xl">4. Propósitos de la Nomenclatura</CardTitle>
        </CardHeader>
        <CardContent>
            <p>El uso de esta nomenclatura tiene como objetivos principales:</p>
            <ul className="list-disc list-inside mt-2 space-y-1">
                <li>Claridad organizacional.</li>
                <li>Facilidad de reporte y análisis.</li>
                <li>Rápida identificación.</li>
            </ul>
        </CardContent>
      </Card>
      
      <Card>
        <CardHeader>
            <CardTitle className="text-xl">5. Actualización y Uso Correcto</CardTitle>
        </CardHeader>
        <CardContent>
            <p>
                Cada miembro del equipo de soporte es responsable de mantener actualizado el nombre y estado del equipo en los sistemas corporativos e inventarios. Es fundamental utilizar correctamente la nomenclatura en plataformas de gestión y documentos, para garantizar consistencia y transparencia.
            </p>
        </CardContent>
      </Card>

    </div>
  );
}
