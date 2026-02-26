
"use client";

import * as React from "react";
import { format, addMonths, subMonths } from 'date-fns';
import { es } from 'date-fns/locale';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Calendar } from "@/components/ui/calendar";
import { PageHeader } from "@/components/page-header";
import { AppShell } from "@/components/app-shell";
import { buildFestivosCO, type FestivosMap } from "@/lib/calendario/festivosCO";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

function CalendarioFestivosPageComponent() {
  const [currentDate, setCurrentDate] = React.useState(new Date());
  
  const holidaysMap: FestivosMap = React.useMemo(() => buildFestivosCO(currentDate.getFullYear()), [currentDate]);
  
  const holidaysForMonth = React.useMemo(() => {
    return Object.entries(holidaysMap)
      .filter(([dateStr]) => new Date(dateStr + 'T12:00:00').getMonth() === currentDate.getMonth())
      .map(([dateStr, names]) => ({
        date: new Date(dateStr + 'T12:00:00'),
        name: names.join(', ')
      }))
      .sort((a, b) => a.date.getDate() - b.date.getDate());
  }, [holidaysMap, currentDate]);

  const changeMonth = (amount: number) => {
    setCurrentDate(prev => addMonths(prev, amount));
  };

  return (
    <div className="w-full space-y-6">
      <PageHeader
        title="Calendario de Festivos de Colombia"
        description="Consulta los días festivos oficiales para el año en curso."
      />
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
            <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                    <CardTitle className="capitalize text-lg font-semibold">{format(currentDate, 'MMMM yyyy', { locale: es })}</CardTitle>
                    <div className="flex items-center gap-2">
                        <Button variant="outline" size="icon" onClick={() => changeMonth(-1)}><ChevronLeft className="h-4 w-4" /></Button>
                        <Button variant="outline" onClick={() => setCurrentDate(new Date())}>Hoy</Button>
                        <Button variant="outline" size="icon" onClick={() => changeMonth(1)}><ChevronRight className="h-4 w-4" /></Button>
                    </div>
                </CardHeader>
                <CardContent className="flex justify-center">
                    <Calendar
                        mode="single"
                        selected={new Date()}
                        onMonthChange={setCurrentDate}
                        month={currentDate}
                        className="p-0"
                        classNames={{
                          day_today: "bg-accent text-accent-foreground rounded-full",
                        }}
                        holidays={holidaysForMonth}
                        showOutsideDays={false}
                    />
                </CardContent>
            </Card>
        </div>
        <div className="lg:col-span-1">
            <Card>
                <CardHeader>
                    <CardTitle>Festivos de {format(currentDate, 'MMMM', { locale: es })}</CardTitle>
                </CardHeader>
                <CardContent>
                    {holidaysForMonth.length > 0 ? (
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead className="w-[80px]">Fecha</TableHead>
                                    <TableHead>Nombre</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {holidaysForMonth.map(holiday => (
                                    <TableRow key={holiday.date.toString()}>
                                        <TableCell className="font-medium">{format(holiday.date, 'dd MMM', { locale: es })}</TableCell>
                                        <TableCell>{holiday.name}</TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    ) : (
                        <p className="text-sm text-muted-foreground text-center py-8">No hay días festivos este mes.</p>
                    )}
                </CardContent>
            </Card>
        </div>
      </div>
    </div>
  );
}

export default function CalendarioFestivosPage() {
    return (
        <AppShell>
            <CalendarioFestivosPageComponent />
        </AppShell>
    );
}
