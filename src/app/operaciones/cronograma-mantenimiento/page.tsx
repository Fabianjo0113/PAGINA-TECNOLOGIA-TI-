

"use client";

import React, { useState, useEffect, useMemo, useCallback, useRef, Suspense } from 'react';
import {
    getMantenimientosProgramados,
    updateMantenimientoProgramado,
    saveMantenimientosBatch,
    checkOverdueMaintenance,
    saveMaintenanceVisit,
    deleteMaintenanceVisit
} from '@/lib/actions/maintenance-schedule';
import { getActas, saveActa } from '@/lib/actions/actas';
import type { InventarioEquipoData, MantenimientoProgramadoData, ActaData, SedeData } from '@/lib/schema';
import { useInventory } from '@/contexts/inventory-context';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { PlusCircle, Loader2, Calendar, AlertTriangle, Bot } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogClose } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/use-auth';
import { Card, CardHeader, CardTitle, CardContent, CardDescription, CardFooter } from '@/components/ui/card';
import { format, addMonths, subMonths, startOfWeek, endOfWeek, startOfMonth, endOfMonth, eachDayOfInterval, isSameMonth, isSameDay, getDay, isPast, isValid, addDays, isWithinInterval, startOfDay } from 'date-fns';
import { es } from 'date-fns/locale';
import { cn } from '@/lib/utils';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { ActaForm } from '@/components/acta-form';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useForm, FormProvider } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { SaveMantenimientoProgramadoSchema } from '@/lib/schema';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ScrollArea } from '@/components/ui/scroll-area';
import { DatePicker } from '@/components/ui/date-picker';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import ReporteMantenimientoLoading from '@/app/operaciones/reporte-mantenimiento/loading';
import { useRouter } from 'next/navigation';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter as ShadcnAlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { AppShell } from '@/components/app-shell';
import { Label } from '@/components/ui/label';
import { regions } from '@/lib/regional-data';


// --- COMPONENT DEFINITIONS ---

const visitStatusStyle = {
    'Pendiente': 'bg-yellow-100 text-yellow-800 hover:bg-yellow-200 border border-yellow-200',
    'En Curso': 'bg-blue-100 text-blue-800 hover:bg-blue-200 border border-blue-200',
    'Completado': 'bg-green-100 text-green-800 hover:bg-green-200 border border-green-200',
    'Cancelado': 'bg-red-100 text-red-800 hover:bg-red-200 border border-red-200',
    'Vencido': 'bg-destructive/10 text-destructive hover:bg-destructive/20 border border-destructive/20',
};


const MonthViewCalendar = ({ onVisitClick, allVisits, onDayClick }: { onVisitClick: (visit: any) => void; allVisits: any[]; onDayClick: (day: Date) => void }) => {
  const [currentDate, setCurrentDate] = useState(new Date());

  const start = startOfWeek(startOfMonth(currentDate), { weekStartsOn: 1 });
  const end = endOfWeek(endOfMonth(currentDate), { weekStartsOn: 1 });
  const days = eachDayOfInterval({ start, end });
  const weekdays = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];

  const changeMonth = (amount: number) => {
    setCurrentDate(prev => addMonths(prev, amount));
  };
  
  return (
      <Card>
          <CardHeader>
              <div className="flex justify-between items-center">
                  <h2 className="text-lg font-semibold capitalize w-36 text-center">
                      {format(currentDate, 'MMMM yyyy', { locale: es })}
                  </h2>
                   <div className="flex items-center gap-2">
                      <Button variant="outline" size="icon" onClick={() => changeMonth(-1)}><ChevronLeft className="h-4 w-4" /></Button>
                      <Button variant="outline" size="sm" onClick={() => setCurrentDate(new Date())}>Hoy</Button>
                      <Button variant="outline" size="icon" onClick={() => changeMonth(1)}><ChevronRight className="h-4 w-4" /></Button>
                  </div>
              </div>
          </CardHeader>
          <CardContent>
              <div className="grid grid-cols-7 border-t border-l">
                  {weekdays.map(day => (
                      <div key={day} className="text-center font-semibold text-xs p-2 border-b border-r bg-muted">
                          {day}
                      </div>
                  ))}
                  {days.map(day => {
                      if (!isValid(day)) return <div key={day.toString()} className="h-24 border-b border-r bg-red-50"></div>;
                      
                      const isCurrentMonth = isSameMonth(day, currentDate);
                      const isTodayFlag = isSameDay(day, new Date());
                      
                      const dayVisits = allVisits.filter(v => {
                          if (!v || !v.startDate || !isValid(new Date(v.startDate as string))) return false;
                          
                          const eventStart = startOfDay(new Date(v.startDate as string));
                          const eventEnd = v.endDate && isValid(new Date(v.endDate as string))
                              ? startOfDay(new Date(v.endDate as string))
                              : eventStart;

                          if (!isValid(eventStart) || !isValid(eventEnd)) return false;
                          
                          const currentDay = startOfDay(day);
                          return isWithinInterval(currentDay, { start: eventStart, end: eventEnd });
                      });
                      
                      return (
                          <div
                              key={day.toString()}
                              className={cn(
                                  "h-24 border-b border-r p-1 flex flex-col gap-1 overflow-y-auto text-xs relative group cursor-pointer hover:bg-muted/50 transition-colors",
                                  !isCurrentMonth && "bg-gray-50 text-muted-foreground"
                              )}
                              onClick={() => onDayClick(day)}
                          >
                               <Button variant="ghost" size="icon" className="absolute top-0.5 right-0.5 h-6 w-6 rounded-full opacity-0 group-hover:opacity-100 transition-opacity bg-background/50 hover:bg-primary/20">
                                  <PlusCircle className="h-4 w-4 text-primary" />
                              </Button>
                              <span className={cn("font-medium", isTodayFlag && "bg-primary text-primary-foreground rounded-full w-5 h-5 flex items-center justify-center")}>
                                  {format(day, 'd')}
                              </span>
                              <div className="space-y-1">
                                  {dayVisits.map(visit => {
                                      const currentStyle = visit.isImplicit
                                          ? visitStatusStyle['Vencido']
                                          : visitStatusStyle[visit.status as keyof typeof visitStatusStyle] || 'bg-gray-100 text-gray-800 hover:bg-gray-200 border border-gray-200';
                                      return (
                                          <div key={visit.id} className={cn("p-1 rounded-md text-[10px] truncate cursor-pointer", currentStyle)} onClick={(e) => { e.stopPropagation(); onVisitClick(visit); }}>
                                              {visit.title}
                                          </div>
                                      )
                                  })}
                              </div>
                          </div>
                      );
                  })}
              </div>
          </CardContent>
           <CardFooter className="p-4 border-t">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs">
                  <div className="flex items-center gap-2"><span className="h-3 w-3 rounded-full bg-yellow-100 border border-yellow-300"></span>Pendiente</div>
                  <div className="flex items-center gap-2"><span className="h-3 w-3 rounded-full bg-blue-100 border border-blue-300"></span>En Curso</div>
                  <div className="flex items-center gap-2"><span className="h-3 w-3 rounded-full bg-green-100 border border-green-300"></span>Completado</div>
                  <div className="flex items-center gap-2"><span className="h-3 w-3 rounded-full bg-red-100 border border-red-300"></span>Cancelado</div>
                  <div className="flex items-center gap-2"><span className="h-3 w-3 rounded-full bg-destructive/10 border border-destructive/20"></span>Vencido</div>
              </div>
          </CardFooter>
      </Card>
  );
};


const WeekViewCalendar = ({ visits, onVisitClick }: { visits: any[], onVisitClick: (visit: any) => void }) => {
    const [currentWeek, setCurrentWeek] = useState(startOfWeek(new Date(), { weekStartsOn: 1 }));
    
    const changeWeek = (amount: number) => {
        setCurrentWeek(prev => addDays(prev, amount * 7));
    };

    const daysInWeek = eachDayOfInterval({
        start: currentWeek,
        end: endOfWeek(currentWeek, { weekStartsOn: 1 }),
    });

    return (
        <Card>
            <CardHeader>
                <div className="flex justify-between items-center">
                    <h2 className="text-lg font-semibold capitalize">
                        Semana del {format(currentWeek, 'dd MMM', { locale: es })}
                    </h2>
                     <div className="flex items-center gap-2">
                        <Button variant="outline" size="icon" onClick={() => changeWeek(-1)}><ChevronLeft className="h-4 w-4" /></Button>
                         <Button variant="outline" size="sm" onClick={() => setCurrentWeek(startOfWeek(new Date(), { weekStartsOn: 1 }))}>Esta Semana</Button>
                        <Button variant="outline" size="icon" onClick={() => changeWeek(1)}><ChevronRight className="h-4 w-4" /></Button>
                    </div>
                </div>
            </CardHeader>
            <CardContent>
                <div className="grid grid-cols-7 border-t">
                    {daysInWeek.map(day => {
                        const dayVisits = visits.filter(v => v.startDate && isValid(new Date(v.startDate)) && isSameDay(new Date(v.startDate), day));
                        return (
                             <div key={day.toString()} className="border-l p-2 min-h-[300px]">
                                <h3 className="font-semibold text-center text-sm">{format(day, 'EEE', { locale: es })}</h3>
                                <p className="text-center text-xs text-muted-foreground mb-2">{format(day, 'd')}</p>
                                <div className="space-y-2">
                                     {dayVisits.map(visit => (
                                          <div key={visit.id} className={cn("p-2 rounded-md text-xs truncate cursor-pointer", visitStatusStyle[visit.status as keyof typeof visitStatusStyle] || 'bg-gray-100')} onClick={() => onVisitClick(visit)}>
                                            <p className="font-semibold">{visit.title}</p>
                                            <p className="text-muted-foreground">{visit.municipio}</p>
                                          </div>
                                     ))}
                                </div>
                             </div>
                        )
                    })}
                </div>
            </CardContent>
        </Card>
    );
};

const AgendaView = ({ visits, onVisitClick }: { visits: any[], onVisitClick: (visit: any) => void }) => {
    const upcomingVisits = useMemo(() => {
        return visits
            .filter(v => {
                if (!v.startDate) return false;
                const startDate = new Date(v.startDate as string);
                return isValid(startDate) && !isPast(addDays(startDate, 1));
            })
            .sort((a, b) => new Date(a.startDate as string).getTime() - new Date(b.startDate as string).getTime());
    }, [visits]);
    
    const groupedVisits = useMemo(() => {
        return upcomingVisits.reduce((acc, visit) => {
            const dateKey = format(new Date(visit.startDate as string), 'yyyy-MM-dd');
            if (!acc[dateKey]) acc[dateKey] = [];
            acc[dateKey].push(visit);
            return acc;
        }, {} as Record<string, any[]>);
    }, [upcomingVisits]);

    return (
        <Card>
            <CardHeader>
                <CardTitle>Agenda de Próximos Eventos</CardTitle>
                <CardDescription>Listado de visitas programadas y mantenimientos vencidos.</CardDescription>
            </CardHeader>
            <CardContent>
                {Object.keys(groupedVisits).length > 0 ? (
                    <div className="space-y-6">
                        {Object.entries(groupedVisits).map(([date, dayVisits]) => (
                            <div key={date}>
                                <h3 className="text-base font-semibold border-b pb-2 mb-3 capitalize">
                                    {format(new Date(date + 'T12:00:00'), 'EEEE, dd \'de\' MMMM', { locale: es })}
                                </h3>
                                <div className="space-y-2">
                                    {dayVisits.map(visit => (
                                        <div key={visit.id} onClick={() => onVisitClick(visit)} className="p-3 rounded-lg border flex justify-between items-center cursor-pointer hover:bg-muted/50">
                                            <div>
                                                <p className="font-semibold">{visit.title}</p>
                                                <p className="text-sm text-muted-foreground">{visit.municipio}</p>
                                            </div>
                                            <Badge className={cn(visit.isImplicit ? visitStatusStyle['Vencido'] : visitStatusStyle[visit.status as keyof typeof visitStatusStyle] || 'bg-gray-100 text-gray-800')}>
                                                {visit.status}
                                            </Badge>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        ))}
                    </div>
                ) : (
                    <p className="text-sm text-center py-8 text-muted-foreground">No hay eventos próximos.</p>
                )}
            </CardContent>
        </Card>
    );
};


const MaintenanceReportTable = ({ equipos, actas, loading }: { equipos: (InventarioEquipoData & { id: string })[], actas: ActaData[], loading: boolean }) => {
    const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
    const [selectedSemester, setSelectedSemester] = useState<'1' | '2'>(Math.floor(new Date().getMonth() / 6) + 1 === 1 ? '1' : '2');

    const processedData = useMemo(() => {
        if (loading || !equipos || !actas) return [];
        const actasForYear = actas.filter(a => {
            if (!a.fechaMantenimiento) return false;
            const fecha = new Date(a.fechaMantenimiento as string);
            return isValid(fecha) && fecha.getFullYear() === selectedYear;
        });
        
        const equiposPorSede = new Map<string, { total: number; regional: string }>();
        equipos.forEach(eq => {
            if (eq.ubicacion) {
                const current = equiposPorSede.get(eq.ubicacion) || { total: 0, regional: 'Sin Regional' };
                current.total++;
                 if (current.regional === 'Sin Regional' && eq.regional) {
                    current.regional = eq.regional;
                }
                equiposPorSede.set(eq.ubicacion, current);
            }
        });

        const actasPorSedeMes = new Map<string, number[]>();
        actasForYear.forEach(acta => {
            if (acta.sede) {
               const month = new Date(acta.fechaMantenimiento as string).getMonth();
                if (!actasPorSedeMes.has(acta.sede)) {
                    actasPorSedeMes.set(acta.sede, Array(12).fill(0));
                }
                const counts = actasPorSedeMes.get(acta.sede)!;
                counts[month]++;
            }
        });

        const allSedesFromInventory = Array.from(equiposPorSede.keys());

        return allSedesFromInventory.map(sedeName => {
            const info = equiposPorSede.get(sedeName)!;
            const totalEquipos = info.total;
            const monthlyCounts = actasPorSedeMes.get(sedeName) || Array(12).fill(0);
            return {
                sede: sedeName,
                dependencia: info.regional,
                cantidadEquipos: totalEquipos,
                monthlyCounts: monthlyCounts
            };
        }).sort((a,b) => a.sede.localeCompare(b.sede));
    }, [equipos, actas, selectedYear, loading]);

    const normalizeRegionalName = (name?: string | null): string => {
        if (!name) return 'Sin Regional';
        return name
            .trim()
            .toUpperCase()
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .replace(/\s+/g, ' ')
            .replace(/^REGIONAL\s+/, '');
    };

    const dataByRegional = useMemo(() => {
        const regionalMap: Record<string, typeof processedData> = {};
        processedData.forEach(row => {
            const normalizedKey = normalizeRegionalName(row.dependencia);
            if (!regionalMap[normalizedKey]) {
                regionalMap[normalizedKey] = [];
            }
            regionalMap[normalizedKey].push(row);
        });
        return regionalMap;
    }, [processedData]);

    const regionalSummary = useMemo(() => {
        return Object.entries(dataByRegional).map(([normalizedName, sedesInRegional]) => {
            const displayName = sedesInRegional[0]?.dependencia || normalizedName;
            const totalEquipos = sedesInRegional.reduce((sum, sede) => sum + sede.cantidadEquipos, 0);
            const monthlyCounts = Array(12).fill(0);
            sedesInRegional.forEach(sede => {
                sede.monthlyCounts.forEach((count, index) => {
                    monthlyCounts[index] += count;
                });
            });
            return { regional: displayName, totalEquipos, monthlyCounts };
        }).sort((a,b) => a.regional.localeCompare(b.regional));
    }, [dataByRegional]);
    
    const grandTotals = useMemo(() => {
        const totalEquipos = regionalSummary.reduce((sum, reg) => sum + reg.totalEquipos, 0);
        const monthlyTotals = Array(12).fill(0);
        regionalSummary.forEach(reg => {
            reg.monthlyCounts.forEach((count, index) => {
                monthlyTotals[index] += count;
            });
        });
        const percentages = monthlyTotals.map(total => totalEquipos > 0 ? (total / totalEquipos) * 100 : 0);
        return { totalEquipos, monthlyTotals, percentages };
    }, [regionalSummary]);

    if (loading) {
        return <ReporteMantenimientoLoading />;
    }

    const monthsToShow = selectedSemester === '1' ? [0, 1, 2, 3, 4, 5] : [6, 7, 8, 9, 10, 11];
    const monthLabels = ["ENE", "FEB", "MAR", "ABR", "MAY", "JUN", "JUL", "AGO", "SEP", "OCT", "NOV", "DIC"];
    const years = Array.from({ length: 5 }, (_, i) => new Date().getFullYear() - i);


    return (
        <Card>
            <CardHeader>
                <CardTitle>Reporte de Cumplimiento de Mantenimientos</CardTitle>
                <CardDescription>Visualiza el progreso de los mantenimientos preventivos.</CardDescription>
                <div className="flex flex-col sm:flex-row gap-4 pt-4">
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
            <CardContent>
                <Tabs defaultValue="resumen">
                    <TabsList className="grid w-full grid-cols-2">
                        <TabsTrigger value="resumen">Resumen por Regional</TabsTrigger>
                        <TabsTrigger value="detalle">Detalle por Sede</TabsTrigger>
                    </TabsList>
                    
                    <TabsContent value="resumen" className="mt-4">
                        <div className="overflow-x-auto">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead className="font-bold">REGIONAL</TableHead>
                                        <TableHead className="font-bold text-center">EQUIPOS</TableHead>
                                        {monthsToShow.map(m => <TableHead key={m} className="font-bold text-center">{monthLabels[m]}</TableHead>)}
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {regionalSummary.map(row => (
                                        <TableRow key={row.regional}>
                                            <TableCell className="font-medium">{row.regional}</TableCell>
                                            <TableCell className="text-center">{row.totalEquipos}</TableCell>
                                            {monthsToShow.map(m => <TableCell key={m} className="text-center">{row.monthlyCounts[m] > 0 ? <span className="inline-block bg-green-100 text-green-800 text-xs font-semibold px-2 py-1 rounded-full">{row.monthlyCounts[m]}</span> : 0}</TableCell>)}
                                        </TableRow>
                                    ))}
                                </TableBody>
                                 <TableRow className="bg-muted font-bold">
                                    <TableCell>TOTAL GENERAL</TableCell>
                                    <TableCell className="text-center">{grandTotals.totalEquipos}</TableCell>
                                    {monthsToShow.map(monthIndex => (
                                        <TableCell key={monthIndex} className="text-center">{grandTotals.monthlyTotals[monthIndex]}</TableCell>
                                    ))}
                                </TableRow>
                                <TableRow className="bg-blue-50 font-bold text-blue-800">
                                    <TableCell>CUMPLIMIENTO</TableCell>
                                    <TableCell></TableCell>
                                    {monthsToShow.map(monthIndex => (
                                        <TableCell key={monthIndex} className="text-center">{grandTotals.percentages[monthIndex].toFixed(1)}%</TableCell>
                                    ))}
                                </TableRow>
                            </Table>
                        </div>
                    </TabsContent>
                    
                    <TabsContent value="detalle" className="mt-4">
                        <Accordion type="single" collapsible className="w-full">
                            {Object.entries(dataByRegional).sort(([a], [b]) => a.localeCompare(b)).map(([regional, sedesInRegional]) => {
                                const regionalTotalEquipos = sedesInRegional.reduce((sum, sede) => sum + sede.cantidadEquipos, 0);
                                const regionalMonthlyTotals = Array(12).fill(0);
                                sedesInRegional.forEach(sede => {
                                    sede.monthlyCounts.forEach((count, i) => regionalMonthlyTotals[i] += count);
                                });
                                const regionalTotalGeneral = regionalMonthlyTotals.reduce((a,b) => a + b, 0);
                                const regionalCumplimiento = regionalTotalEquipos > 0 ? (regionalTotalGeneral / (regionalTotalEquipos * 2)) * 100 : 0; // Assuming 2 maintenances per year

                                return (
                                <AccordionItem value={regional} key={regional}>
                                    <AccordionTrigger>
                                        <div className="flex justify-between w-full pr-4 items-center">
                                            <span className="font-semibold">{sedesInRegional[0]?.dependencia || regional}</span>
                                            <div className="flex gap-4 text-xs">
                                                <span>Equipos: <Badge>{regionalTotalEquipos}</Badge></span>
                                                <span>Ejecutados: <Badge>{regionalTotalGeneral}</Badge></span>
                                                <span>Cumplimiento: <Badge variant={regionalCumplimiento > 80 ? 'default' : 'destructive'}>{regionalCumplimiento.toFixed(1)}%</Badge></span>
                                            </div>
                                        </div>
                                    </AccordionTrigger>
                                    <AccordionContent>
                                        <div className="overflow-x-auto">
                                            <Table>
                                                 <TableHeader>
                                                    <TableRow>
                                                        <TableHead>SEDE</TableHead>
                                                        <TableHead className="text-center">EQUIPOS</TableHead>
                                                        {monthsToShow.map(m => <TableHead key={m} className="text-center">{monthLabels[m]}</TableHead>)}
                                                    </TableRow>
                                                </TableHeader>
                                                <TableBody>
                                                     {sedesInRegional.map(row => (
                                                        <TableRow key={row.sede}>
                                                            <TableCell className="font-medium">{row.sede}</TableCell>
                                                            <TableCell className="text-center">{row.cantidadEquipos}</TableCell>
                                                            {monthsToShow.map(monthIndex => (
                                                                <TableCell key={monthIndex} className="text-center">
                                                                    {row.monthlyCounts[monthIndex] > 0 ? <span className="inline-block bg-green-100 text-green-800 text-xs font-semibold px-2 py-1 rounded-full">{row.monthlyCounts[monthIndex]}</span> : 0}
                                                                </TableCell>
                                                            ))}
                                                        </TableRow>
                                                    ))}
                                                </TableBody>
                                                 <TableRow className="bg-muted font-bold">
                                                    <TableCell>TOTAL REGIONAL</TableCell>
                                                    <TableCell className="text-center">{regionalTotalEquipos}</TableCell>
                                                    {monthsToShow.map(monthIndex => (
                                                        <TableCell key={monthIndex} className="text-center">{regionalMonthlyTotals[monthIndex]}</TableCell>
                                                    ))}
                                                </TableRow>
                                            </Table>
                                        </div>
                                    </AccordionContent>
                                </AccordionItem>
                                )
                            })}
                        </Accordion>
                    </TabsContent>
                </Tabs>
            </CardContent>
        </Card>
    );
};

const ScheduleVisitForm = ({ onSuccess, onCancel, initialDate }: { onSuccess: () => void; onCancel: () => void; initialDate?: Date }) => {
  const { toast } = useToast();
  const [isSaving, setIsSaving] = useState(false);
  const { sedes, equipos } = useInventory();
  
    const form = useForm<z.infer<typeof SaveMantenimientoProgramadoSchema>>({
      resolver: zodResolver(SaveMantenimientoProgramadoSchema),
      defaultValues: {
        title: '',
        status: 'Pendiente',
        observaciones: '',
        municipio: '',
        regional: '',
        startDate: initialDate || new Date(),
        endDate: initialDate || new Date(),
        equipmentIds: [],
      }
    });
  
    const { watch, control, setValue, reset } = form;
    const watchedRegional = watch('regional');
    const watchedMunicipio = watch('municipio');
    
    useEffect(() => {
        if(initialDate){
            form.setValue('startDate', initialDate);
            form.setValue('endDate', initialDate);
        }
    }, [initialDate, form]);

    const equipmentInMunicipio = useMemo(() => {
      if (!watchedMunicipio) return [];
      
      const normalizedMunicipio = watchedMunicipio.trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
      
      return equipos.filter(e => {
          if (!e.ubicacion) return false;
          
          const normalizedUbicacion = e.ubicacion.trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
          return normalizedUbicacion === normalizedMunicipio;
      });
    }, [watchedMunicipio, equipos]);
  
    const regionalOptions = useMemo(() => {
        return [...new Set((sedes || []).map(s => s.regional).filter(Boolean))].sort().map(r => ({ label: r, value: r }));
    }, [sedes]);
    
    const prevRegional = useRef(watchedRegional);
    useEffect(() => {
        if (prevRegional.current !== watchedRegional) {
            setValue('municipio', '');
        }
        prevRegional.current = watchedRegional;
    }, [watchedRegional, setValue]);

    const municipioOptions = useMemo(() => {
        if (!watchedRegional || !sedes) return [];
        return (sedes || [])
            .filter(s => s.regional === watchedRegional && s.municipio)
            .map(s => ({ label: `${s.municipio}`, value: s.municipio }))
            .sort((a, b) => a.label.localeCompare(b.label));
    }, [watchedRegional, sedes]);
  
    const onSubmit = async (data: z.infer<typeof SaveMantenimientoProgramadoSchema>) => {
        setIsSaving(true);
        const result = await saveMaintenanceVisit(data);
        setIsSaving(false);
        if (result.success && result.newVisit) {
            onSuccess();
        } else {
            toast({ title: 'Error', description: result.error, variant: 'destructive' });
        }
    };
  
    const handleMunicipioChange = (municipio: string) => {
      form.setValue('municipio', municipio);
      form.setValue('equipmentIds', []);
      const sedeInfo = sedes.find(s => s.municipio === municipio);
      if (sedeInfo) {
        form.setValue('title', `Mantenimiento General - ${municipio}`);
      }
    };

    const equipmentIds = watch('equipmentIds') || [];
    const allEquipmentIdsInMunicipio = useMemo(() => equipmentInMunicipio.map(e => e.id), [equipmentInMunicipio]);
    const areAllSelected = useMemo(() => allEquipmentIdsInMunicipio.length > 0 && allEquipmentIdsInMunicipio.every(id => equipmentIds.includes(id)), [allEquipmentIdsInMunicipio, equipmentIds]);
    
    const handleSelectAll = (checked: boolean) => {
        if (checked) {
            setValue('equipmentIds', allEquipmentIdsInMunicipio, { shouldValidate: true });
        } else {
            setValue('equipmentIds', [], { shouldValidate: true });
        }
    };
    
    return (
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
             <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <FormField control={form.control} name="regional" render={({ field }) => ( <FormItem className="md:col-span-1"><FormLabel>Regional</FormLabel><Select onValueChange={field.onChange} value={field.value || ''}><FormControl><SelectTrigger><SelectValue placeholder="Seleccionar..." /></SelectTrigger></FormControl><SelectContent><ScrollArea className="h-60">{regionalOptions.map(o => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}</ScrollArea></SelectContent></Select><FormMessage /></FormItem>)} />
                <FormField control={form.control} name="municipio" render={({ field }) => ( <FormItem className="md:col-span-1"><FormLabel>Municipio</FormLabel><Select onValueChange={(value) => handleMunicipioChange(value)} value={field.value || ''} disabled={!watchedRegional}><FormControl><SelectTrigger><SelectValue placeholder={!watchedRegional ? 'Selecciona regional' : 'Seleccionar...'} /></SelectTrigger></FormControl><SelectContent><ScrollArea className="h-60">{municipioOptions.map(o => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}</ScrollArea></SelectContent></Select><FormMessage /></FormItem> )} />
                <FormField control={form.control} name="startDate" render={({ field }) => ( <FormItem className="md:col-span-1"><FormLabel>Fecha Inicio</FormLabel><DatePicker date={field.value as Date} setDate={field.onChange} /></FormItem> )} />
                <FormField control={form.control} name="endDate" render={({ field }) => ( <FormItem className="md:col-span-1"><FormLabel>Fecha Fin</FormLabel><DatePicker date={field.value as Date} setDate={field.onChange} /></FormItem> )} />
             </div>
          <FormField control={form.control} name="title" render={({ field }) => ( <FormItem><FormLabel>Título</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>)} />
          <FormField
                control={form.control}
                name="equipmentIds"
                render={() => (
                    <FormItem>
                        <div className="flex justify-between items-center">
                            <div>
                                <FormLabel>Equipos para la Visita</FormLabel>
                                <p className="text-xs text-muted-foreground">Selecciona los equipos a los que se les realizará mantenimiento en esta visita.</p>
                            </div>
                             {equipmentInMunicipio.length > 0 && (
                                <div className="flex items-center space-x-2 pr-4">
                                    <Checkbox
                                        id="select-all-equipos"
                                        checked={areAllSelected}
                                        onCheckedChange={handleSelectAll}
                                    />
                                    <Label htmlFor="select-all-equipos" className="text-xs font-normal">
                                        Seleccionar todo
                                    </Label>
                                </div>
                            )}
                        </div>
                        <ScrollArea className="h-40 rounded-md border p-4">
                            {equipmentInMunicipio.length > 0 ? (
                                equipmentInMunicipio.map((item) => (
                                    <FormField
                                        key={item.id}
                                        control={form.control}
                                        name="equipmentIds"
                                        render={({ field }) => {
                                            return (
                                                <FormItem key={item.id} className="flex flex-row items-start space-x-3 space-y-0 py-2">
                                                    <FormControl>
                                                        <Checkbox
                                                            checked={field.value?.includes(item.id)}
                                                            onCheckedChange={(checked) => {
                                                                return checked
                                                                    ? field.onChange([ ...(field.value || []), item.id, ])
                                                                    : field.onChange( (field.value || []).filter( (value) => value !== item.id ) )
                                                            }}
                                                        />
                                                    </FormControl>
                                                    <FormLabel className="text-sm font-normal">{item.nombreEquipo} <span className="text-muted-foreground">({item.serial || item.placa})</span></FormLabel>
                                                </FormItem>
                                            )
                                        }}
                                    />
                                ))
                            ) : <p className="text-sm text-center text-muted-foreground py-4">{watchedMunicipio ? 'No hay equipos en esta sede.' : 'Selecciona un municipio para ver los equipos.'}</p>}
                        </ScrollArea>
                        <FormMessage />
                    </FormItem>
                )}
            />
          <FormField control={form.control} name="observaciones" render={({ field }) => (<FormItem><FormLabel>Observaciones</FormLabel><FormControl><Textarea {...field} /></FormControl><FormMessage /></FormItem>)} />
           <DialogFooter className="pt-4">
               <Button type="button" variant="outline" onClick={onCancel}>Cancelar</Button>
              <Button type="submit" disabled={isSaving}>
                  {isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : <PlusCircle className="mr-2 h-4 w-4" />}
                  Programar Visita
              </Button>
          </DialogFooter>
      </form>
    </Form>
  );
};

const VisitDetailView = ({ visit, onClose, onCreateActa, onDelete }: { visit: MantenimientoProgramadoData & { id: string, isImplicit?: boolean }, onClose: () => void, onCreateActa: (equipos: (InventarioEquipoData & { id: string })[]) => void, onDelete: () => void }) => {
    const { equipos } = useInventory();
    const equipmentForVisit = useMemo(() => {
        if (!visit.equipmentIds || visit.equipmentIds.length === 0) {
            return equipos.filter(e => e.ubicacion === visit.municipio);
        }
        return equipos.filter(e => visit.equipmentIds!.includes(e.id));
    }, [visit.equipmentIds, visit.municipio, equipos]);

    return (
        <>
            <DialogHeader>
                <DialogTitle>{visit.title}</DialogTitle>
                <DialogDescription>
                    {visit.isImplicit
                        ? "Mantenimiento preventivo vencido."
                        : `Programada del ${visit.startDate ? format(new Date(visit.startDate as string), 'PPP', { locale: es }) : ''} al ${visit.endDate ? format(new Date(visit.endDate as string), 'PPP', { locale: es }) : ''}.`
                    }
                    <br />
                    Estado: <Badge>{visit.status}</Badge>
                </DialogDescription>
            </DialogHeader>
            <div className="py-4">
                <h4 className="font-semibold mb-2">Equipos en esta visita:</h4>
                <ScrollArea className="h-40 border rounded-md p-2">
                    {equipmentForVisit.length > 0 ? (
                        equipmentForVisit.map(eq => (
                            <div key={eq.id} className="text-sm p-1">{eq.nombreEquipo} ({eq.serial || 'S/N Desconocido'})</div>
                        ))
                    ) : <p className="text-sm text-muted-foreground p-2">No hay equipos específicos asignados a esta visita.</p>}
                </ScrollArea>
                {visit.observaciones && (
                    <div className="mt-4">
                        <h4 className="font-semibold">Observaciones:</h4>
                        <p className="text-sm text-muted-foreground">{visit.observaciones}</p>
                    </div>
                )}
            </div>
            <DialogFooter className="flex-col sm:flex-row gap-2">
                 {!visit.isImplicit && <Button variant="destructive" onClick={onDelete}>Eliminar Visita</Button>}
                <div className="flex-grow"></div>
                <DialogClose asChild><Button variant="outline">Cerrar</Button></DialogClose>
                <Button onClick={() => onCreateActa(equipmentForVisit)}>Crear Acta de Mantenimiento</Button>
            </DialogFooter>
        </>
    );
};

function CronogramaMantenimientoPageComponent() {
    const { equipos, sedes, loading: inventoryLoading, fetchAllData } = useInventory();
    const { toast } = useToast();
    const { user } = useAuth();
    const router = useRouter();

    const [actas, setActas] = useState<ActaData[]>([]);
    const [scheduledVisits, setScheduledVisits] = useState<(MantenimientoProgramadoData & { id: string })[]>([]);
    const [overdueMaintenance, setOverdueMaintenance] = useState<(InventarioEquipoData & { id: string })[]>([]);
    const [loadingData, setLoadingData] = useState(true);
    const [managingVisit, setManagingVisit] = useState<(MantenimientoProgramadoData & { id: string, isImplicit?: boolean }) | null>(null);
    const [viewMode, setViewMode] = useState<'month' | 'week' | 'agenda'>('month');
    
    const [isActaFormOpen, setIsActaFormOpen] = useState(false);
    const [actaInitialData, setActaInitialData] = useState<Partial<ActaData> | null>(null);
    const [isSavingActa, setIsSavingActa] = useState(false);

    const [isScheduleModalOpen, setIsScheduleModalOpen] = useState(false);
    const [scheduleInitialDate, setScheduleInitialDate] = useState<Date | undefined>();
    const [isGeneratingTasks, setIsGeneratingTasks] = useState(false);
    
    const fetchData = useCallback(async () => {
        setLoadingData(true);
        try {
            await fetchAllData();
            const [actasData, visitsData, overdueResult] = await Promise.all([
                getActas(),
                getMantenimientosProgramados(),
                checkOverdueMaintenance(),
            ]);
            setActas(actasData);
            setScheduledVisits(visitsData);
            if (overdueResult.success) {
                setOverdueMaintenance(overdueResult.overdueItems);
            }
        } catch (error) {
            toast({ title: 'Error', description: 'No se pudieron cargar todos los datos del cronograma.', variant: 'destructive'});
        } finally {
            setLoadingData(false);
        }
    }, [toast, fetchAllData]);

    useEffect(() => {
        fetchData(); 
    }, [fetchData]);
    
    const handleSaveSuccess = useCallback(async () => {
        setIsScheduleModalOpen(false);
        toast({ title: 'Visita Programada', description: 'El calendario se ha actualizado con el nuevo evento.' });
        await fetchData(); // Re-fetch all data to ensure calendar updates
    }, [toast, fetchData]);

    const implicitVisits = useMemo(() => {
        const implicitVisitData = (overdueMaintenance || []).map(equipo => {
            if (!equipo) return null;
            const lastMaintenance = equipo.ultimoEscaneo || equipo.createdAt;
            if (!lastMaintenance) return null;
            const lastMaintenanceDate = new Date(lastMaintenance as string);
            if (!isValid(lastMaintenanceDate)) return null;
            let nextDueDate = addMonths(lastMaintenanceDate, 6);
            if (getDay(nextDueDate) === 6) nextDueDate = addDays(nextDueDate, 2);
            if (getDay(nextDueDate) === 0) nextDueDate = addDays(nextDueDate, 1);
            return {
                id: `implicit-${equipo.id}`,
                title: `${equipo.nombreEquipo}`,
                startDate: nextDueDate.toISOString(),
                endDate: nextDueDate.toISOString(),
                status: 'Vencido',
                municipio: equipo.ubicacion,
                equipmentIds: [equipo.id],
                isImplicit: true,
            };
        });
        return implicitVisitData.filter((v): v is MantenimientoProgramadoData & { id: string, isImplicit?: boolean } => v !== null);
    }, [overdueMaintenance]);
    
    const allVisits = useMemo(() => {
        const scheduled = Array.isArray(scheduledVisits) ? scheduledVisits : [];
        const implicit = Array.isArray(implicitVisits) ? implicitVisits : [];
        const explicitVisitEquipmentIds = new Set(scheduled.flatMap(v => v.equipmentIds || []));
        const filteredImplicit = implicit.filter(v => v.equipmentIds && !explicitVisitEquipmentIds.has(v.equipmentIds[0]));
        return [...scheduled, ...filteredImplicit];
    }, [scheduledVisits, implicitVisits]);

    const handleDeleteVisit = async () => {
        if (!managingVisit || managingVisit.isImplicit) return;
        const visitIdToDelete = managingVisit.id;
        
        setManagingVisit(null);
    
        const result = await deleteMaintenanceVisit(visitIdToDelete);
        
        if (result.success) {
             toast({ title: 'Visita Eliminada', description: 'Actualizando calendario...' });
             await fetchData();
        } else {
             toast({ title: 'Error al eliminar', description: result.error, variant: 'destructive' });
        }
    }
    
    const handleCreateActaFromVisit = (equiposSeleccionados: (InventarioEquipoData & { id: string })[]) => {
      if (!equiposSeleccionados || equiposSeleccionados.length === 0) {
          toast({ title: "Sin equipos", description: "No hay equipos seleccionados para crear un acta.", variant: "destructive" });
          return;
      }
      const primerEquipo = equiposSeleccionados[0];
  
      const initialDataForActa: Partial<ActaData> = {
          nombreUsuario: primerEquipo.usuarioAsignado || '',
          cedula: primerEquipo.cedula || '',
          cargo: primerEquipo.cargo || '',
          sede: primerEquipo.ubicacion || '',
          equipos: equiposSeleccionados.map(eq => ({
              tipo: eq.tipo || '',
              marca: eq.marca || '',
              modelo: eq.modelo || '',
              serial: eq.serial || '',
              placa: eq.placa || '',
          })),
          sourceTaskId: managingVisit?.id,
      };
      
      setActaInitialData(initialDataForActa);
      setIsActaFormOpen(true);
      setManagingVisit(null);
    };

    const handleSaveActa = async (data: ActaData, status: 'Borrador' | 'Finalizado') => {
        setIsSavingActa(true);
        const result = await saveActa(data);
        setIsSavingActa(false);
        if(result.id) {
            toast({ title: `Acta ${status === 'Borrador' ? 'guardada como borrador' : 'finalizada'}`, description: 'El acta se ha creado exitosamente.' });
            setIsActaFormOpen(false);
            await fetchData();
        } else {
            toast({ title: "Error", description: result.error || 'No se pudo guardar el acta.', variant: 'destructive' });
        }
    };
    
    const handleSedeClick = (sede: string) => {
        router.push(`/inventario?search=${encodeURIComponent(sede)}`);
    };

    const handleOpenVisitManager = (visit: (MantenimientoProgramadoData & { id: string, isImplicit?: boolean })) => {
        setManagingVisit(visit);
    };
    
    const handleGenerateOverdueTasks = async () => {
        if (!user) {
            toast({ title: 'Error', description: 'Debes iniciar sesión.', variant: 'destructive'});
            return;
        }
        setIsGeneratingTasks(true);
        toast({ title: 'Iniciando proceso...', description: 'La IA está generando y asignando tareas para los mantenimientos vencidos.'});
        
        // This server action seems to be missing, but we'll assume it's defined elsewhere for now.
        // const result = await generateOverdueMaintenanceTasks(user.uid);
        const result = { success: false, error: 'Función `generateOverdueMaintenanceTasks` no implementada.' };


        if (result.success) {
            // toast({ title: '¡Éxito!', description: `${result.count} tareas de mantenimiento fueron creadas y asignadas automáticamente.`});
            await fetchData();
        } else {
            toast({ title: 'Error', description: result.error || 'No se pudieron generar las tareas.', variant: 'destructive'});
        }
        setIsGeneratingTasks(false);
    };
    
    const handleDayClick = (day: Date) => {
        setScheduleInitialDate(day);
        setIsScheduleModalOpen(true);
    };
    
    const handleOpenNewVisit = () => {
        setScheduleInitialDate(new Date());
        setIsScheduleModalOpen(true);
    };

    const combinedLoading = loadingData || inventoryLoading;
    const panicMode = overdueMaintenance.length > 0;

    const overdueByLocation = (overdueMaintenance || []).reduce((acc, itemId) => {
        const item = (equipos || []).find(e => e.id === itemId.id);
        if (item && item.ubicacion) {
            if (!acc[item.ubicacion]) acc[item.ubicacion] = 0;
            acc[item.ubicacion]++;
        }
        return acc;
      }, {} as Record<string, number>);

    if (combinedLoading && !scheduledVisits.length) {
        return <ReporteMantenimientoLoading />;
    }

    return (
        <AppShell>
            <div className="w-full space-y-6">
                <PageHeader title="Cronograma de Mantenimiento" description="Planifica y visualiza las visitas de mantenimiento y el cumplimiento por sede.">
                    <Button onClick={handleOpenNewVisit}>
                        <PlusCircle className="mr-2 h-4 w-4" />
                        Programar Visita
                    </Button>
                </PageHeader>
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className="md:col-span-2">
                        <Tabs defaultValue="month" onValueChange={(v) => setViewMode(v as any)}>
                            <TabsList className="mb-4">
                                <TabsTrigger value="month">Mes</TabsTrigger>
                                <TabsTrigger value="week">Semana</TabsTrigger>
                                <TabsTrigger value="agenda">Agenda</TabsTrigger>
                            </TabsList>
                            <TabsContent value="month">
                                <MonthViewCalendar allVisits={allVisits} onVisitClick={handleOpenVisitManager} onDayClick={handleDayClick} />
                            </TabsContent>
                            <TabsContent value="week">
                                <WeekViewCalendar visits={allVisits} onVisitClick={handleOpenVisitManager} />
                            </TabsContent>
                             <TabsContent value="agenda">
                                <AgendaView visits={allVisits} onVisitClick={handleOpenVisitManager} />
                            </TabsContent>
                        </Tabs>
                    </div>

                    <div className="md:col-span-1">
                         <Card className={cn(panicMode && 'panic-mode')}>
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2 text-destructive"><AlertTriangle/> Alertas de Mantenimiento</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <p className="text-sm mb-4">Sedes con equipos que tienen más de 180 días sin mantenimiento.</p>
                                <div className="space-y-2">
                                    {Object.entries(overdueByLocation).length > 0 ? Object.entries(overdueByLocation).map(([sede, count]) => (
                                        <div key={sede} onClick={() => handleSedeClick(sede)} className="flex justify-between items-center p-2 rounded-md bg-red-50 hover:bg-red-100 cursor-pointer">
                                            <span className="font-semibold text-red-800">{sede}</span>
                                            <Badge variant="destructive">{count} {count > 1 ? 'equipos' : 'equipo'}</Badge>
                                        </div>
                                    )) : <p className="text-sm text-center py-4 text-muted-foreground">¡Todo al día! No hay equipos con mantenimiento vencido.</p>}
                                </div>
                            </CardContent>
                            {overdueMaintenance.length > 0 && (
                                <CardFooter>
                                    <Button className="w-full" onClick={handleGenerateOverdueTasks} disabled={isGeneratingTasks}>
                                        {isGeneratingTasks ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : <Bot className="mr-2 h-4 w-4" />}
                                        {isGeneratingTasks ? 'Generando Tareas...' : 'Generar Tareas con IA'}
                                    </Button>
                                </CardFooter>
                            )}
                        </Card>
                    </div>
                </div>
                
                <div className="mt-6">
                    <MaintenanceReportTable 
                        equipos={equipos} 
                        actas={actas} 
                        loading={combinedLoading} 
                    />
                </div>
                
                <Dialog open={isScheduleModalOpen} onOpenChange={setIsScheduleModalOpen}>
                    <DialogContent className="sm:max-w-4xl">
                        <DialogHeader>
                            <DialogTitle>Programar Visita</DialogTitle>
                            <DialogDescription>Completa los detalles para añadir una nueva visita al cronograma.</DialogDescription>
                        </DialogHeader>
                        <div className="py-4 max-h-[70vh] overflow-y-auto px-1">
                            <ScheduleVisitForm 
                                onSuccess={handleSaveSuccess} 
                                onCancel={() => setIsScheduleModalOpen(false)}
                                initialDate={scheduleInitialDate}
                            />
                        </div>
                    </DialogContent>
                </Dialog>
                
                <Dialog open={!!managingVisit} onOpenChange={(open) => !open && setManagingVisit(null)}>
                    <DialogContent className="max-w-3xl">
                        {managingVisit && <VisitDetailView visit={managingVisit} onDelete={handleDeleteVisit} onClose={() => setManagingVisit(null)} onCreateActa={handleCreateActaFromVisit} />}
                    </DialogContent>
                </Dialog>
                
                <Dialog open={isActaFormOpen} onOpenChange={setIsActaFormOpen}>
                <DialogContent className="max-w-5xl">
                    <DialogHeader>
                        <DialogTitle>Nueva Acta de Mantenimiento</DialogTitle>
                        <DialogDescription>Diligencia la información para el equipo seleccionado.</DialogDescription>
                    </DialogHeader>
                    <ActaForm initialData={actaInitialData || {}} onSaveDraft={handleSaveActa} onFinalize={handleSaveActa} isLoading={isSavingActa} userNameForSignature={user?.displayName} />
                </DialogContent>
                </Dialog>
            </div>
        </AppShell>
    );
}

export default function CronogramaMantenimientoPage() {
    return (
        <Suspense fallback={<ReporteMantenimientoLoading />}>
            <CronogramaMantenimientoPageComponent />
        </Suspense>
    );
}
