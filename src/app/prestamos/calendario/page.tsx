
"use client";

import React, { useState, useEffect, useMemo } from 'react';
import { getPrestamosEquipos } from '@/lib/actions';
import type { PrestamoEquipoData } from '@/lib/schema';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, startOfWeek, endOfWeek, isSameMonth, isSameDay, differenceInCalendarDays, startOfDay } from 'date-fns';
import { es } from 'date-fns/locale';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ChevronLeft, ChevronRight, Eye, AlertTriangle, Clock } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogTrigger, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Separator } from '@/components/ui/separator';
import CalendarioLoading from './loading';
import { AppShell } from '@/components/app-shell';

type EventoPrestamo = PrestamoEquipoData & { id: string };

const statusColors: { [key in NonNullable<PrestamoEquipoData['status']>]: string } = {
  Pendiente: 'bg-gray-100 text-gray-800 border-gray-300',
  Aprobado: 'bg-blue-100 text-blue-800 border-blue-300',
  Rechazado: 'bg-red-100 text-red-800 border-red-300',
  Entregado: 'bg-purple-100 text-purple-800 border-purple-300',
  Devuelto: 'bg-green-100 text-green-800 border-green-300',
};

const getReturnStatus = (returnDate: Date): { text: string; color: string; daysLeft: number } => {
    const today = startOfDay(new Date());
    const endDate = startOfDay(returnDate);
    const daysLeft = differenceInCalendarDays(endDate, today);

    if (daysLeft < 0) {
        return { text: "Vencido", color: 'bg-red-500 text-white', daysLeft };
    }
    if (daysLeft === 0) {
        return { text: "Vence Hoy", color: 'bg-red-500 text-white', daysLeft };
    }
    if (daysLeft < 3) { // Changed from <= 3 to < 3
        return { text: "Próximo", color: 'bg-yellow-400 text-yellow-900', daysLeft };
    }
    return { text: "En Tiempo", color: 'bg-green-500 text-white', daysLeft };
};


const EventoCard = ({ evento }: { evento: EventoPrestamo }) => {
    const returnStatus = getReturnStatus(new Date(evento.fechaFin));
    
    return (
      <Dialog>
        <DialogTrigger asChild>
          <div className={cn("p-1.5 rounded-md text-xs cursor-pointer truncate", statusColors[evento.status])}>
            <div className="flex justify-between items-center">
              <p className="font-semibold truncate">{evento.solicitanteNombre}</p>
              {evento.status !== 'Devuelto' && (
                <Badge className={cn("px-1.5 py-0.5 text-[10px] h-fit", returnStatus.color)}>
                  {returnStatus.text}
                </Badge>
              )}
            </div>
            <p className="truncate text-black/60">{evento.equipos.map(e => e.tipo).join(', ')}</p>
          </div>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Detalle del Préstamo #{evento.consecutivo}</DialogTitle>
            <DialogDescription>Solicitado por {evento.solicitanteNombre}</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="flex justify-between items-center">
              <span className="text-sm font-medium">Estado del Préstamo:</span>
              <Badge variant="outline" className={cn(statusColors[evento.status])}>
                {evento.status}
              </Badge>
            </div>

            {evento.status !== 'Devuelto' && (
                 <div className="flex justify-between items-center">
                    <span className="text-sm font-medium">Estado de Devolución:</span>
                    <Badge className={cn("text-xs", returnStatus.color)}>
                        {returnStatus.daysLeft < 0
                            ? `Vencido por ${Math.abs(returnStatus.daysLeft)} día(s)`
                            : returnStatus.daysLeft === 0
                            ? "Vence Hoy"
                            : `Faltan ${returnStatus.daysLeft} día(s)`}
                    </Badge>
                </div>
            )}

            <Separator />
            <p><strong>Cédula:</strong> {evento.solicitanteCedula}</p>
            <p><strong>Cargo:</strong> {evento.solicitanteCargo}</p>
            <p><strong>Desde:</strong> {format(new Date(evento.fechaInicio), 'PPP', { locale: es })}</p>
            <p><strong>Hasta:</strong> {format(new Date(evento.fechaFin), 'PPP', { locale: es })}</p>
            <div>
              <h4 className="font-semibold mb-2">Equipos Solicitados:</h4>
              <ul className="list-disc list-inside space-y-1 text-sm">
                {evento.equipos.map((eq, i) => (
                  <li key={i}>{eq.cantidad}x {eq.tipo} {eq.accesorios && `(${eq.accesorios})`}</li>
                ))}
              </ul>
            </div>
            <div>
                <h4 className="font-semibold">Justificación:</h4>
                <p className="text-sm text-muted-foreground mt-1">{evento.justificacion}</p>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    );
};


function CalendarioPrestamosPageComponent() {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [prestamos, setPrestamos] = useState<EventoPrestamo[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchData() {
      setLoading(true);
      const data = await getPrestamosEquipos();
      setPrestamos(data.filter(p => p.status !== 'Rechazado' && p.status !== 'Pendiente'));
      setLoading(false);
    }
    fetchData();
  }, []);

  const start = startOfWeek(startOfMonth(currentDate));
  const end = endOfWeek(endOfMonth(currentDate));
  const days = eachDayOfInterval({ start, end });
  const weekdays = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];

  const changeMonth = (amount: number) => {
    setCurrentDate(prev => {
      const newDate = new Date(prev);
      newDate.setMonth(newDate.getMonth() + amount);
      return newDate;
    });
  };

  if (loading) {
    return <CalendarioLoading />;
  }

  return (
    <Card className="w-full">
      <CardHeader>
        <div className="flex justify-between items-center">
            <div>
                <CardTitle>Calendario de Préstamos</CardTitle>
                <CardDescription>Visualización de equipos prestados por fecha.</CardDescription>
            </div>
            <div className="flex items-center gap-2">
                <Button variant="outline" size="icon" onClick={() => changeMonth(-1)}>
                    <ChevronLeft className="h-4 w-4" />
                </Button>
                <h2 className="text-lg font-semibold capitalize w-36 text-center">
                    {format(currentDate, 'MMMM yyyy', { locale: es })}
                </h2>
                <Button variant="outline" size="icon" onClick={() => changeMonth(1)}>
                    <ChevronRight className="h-4 w-4" />
                </Button>
            </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-7 border-t border-l">
          {weekdays.map(day => (
            <div key={day} className="text-center font-semibold text-sm p-2 border-b border-r bg-muted">
              {day}
            </div>
          ))}
          {days.map(day => {
            const isCurrentMonth = isSameMonth(day, currentDate);
            const isToday = isSameDay(day, new Date());
            const eventsForDay = prestamos.filter(p => 
              day >= new Date(p.fechaInicio) && day <= new Date(p.fechaFin)
            );

            return (
              <div
                key={day.toString()}
                className={cn(
                  "h-32 border-b border-r p-1 flex flex-col gap-1 overflow-y-auto",
                  !isCurrentMonth && "bg-gray-50 text-muted-foreground"
                )}
              >
                <span className={cn("font-medium", isToday && "bg-primary text-primary-foreground rounded-full w-6 h-6 flex items-center justify-center")}>
                  {format(day, 'd')}
                </span>
                <div className="space-y-1">
                  {eventsForDay.map(evento => (
                    <EventoCard key={evento.id} evento={evento} />
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}

export default function CalendarioPrestamosPage() {
    return (
        <AppShell>
            <CalendarioPrestamosPageComponent />
        </AppShell>
    );
}
