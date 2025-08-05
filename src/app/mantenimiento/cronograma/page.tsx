
"use client";

import { useState, useMemo, useEffect, useCallback } from 'react';
import { Calendar } from "@/components/ui/calendar";
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { PlusCircle, Loader2, Calendar as CalendarIcon, Edit, Trash2, ListChecks } from 'lucide-react';
import { getMantenimientosProgramados, saveMantenimientoProgramado } from '@/app/actions';
import type { MantenimientoProgramadoData } from '@/lib/schema';
import { format, isSameDay, isSameMonth } from 'date-fns';
import { es } from 'date-fns/locale';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import CronogramaLoading from './loading';
import { getColombianHolidays } from '@/lib/holidays';
import { Badge } from '@/components/ui/badge';

export default function CronogramaPage() {
  const [date, setDate] = useState<Date>(new Date());
  const [events, setEvents] = useState<(MantenimientoProgramadoData & { id: string })[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [newEventTitle, setNewEventTitle] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const { toast } = useToast();

  const fetchEvents = useCallback(async () => {
    setIsLoading(true);
    const fetchedEvents = await getMantenimientosProgramados();
    setEvents(fetchedEvents);
    setIsLoading(false);
  }, []);

  useEffect(() => {
    fetchEvents();
  }, [fetchEvents]);
  
  const holidays = useMemo(() => getColombianHolidays(date.getFullYear()), [date]);
  
  const isHoliday = (day: Date) => holidays.some(h => isSameDay(h, day));

  const eventsForSelectedDay = useMemo(() => {
    return events
      .filter(event => isSameDay(new Date(event.date), date))
      .sort((a,b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  }, [date, events]);
  
  const eventsForSelectedMonth = useMemo(() => {
    return events
      .filter(event => isSameMonth(new Date(event.date), date))
      .sort((a,b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  }, [date, events]);


  const handleAddEvent = async () => {
    if (!newEventTitle.trim()) {
        toast({ title: "Error", description: "El título del mantenimiento no puede estar vacío.", variant: "destructive" });
        return;
    }
    
    setIsSaving(true);
    const newEvent: MantenimientoProgramadoData = {
        title: newEventTitle,
        date: date,
    };
    const result = await saveMantenimientoProgramado(newEvent);
    setIsSaving(false);

    if (result.success) {
        toast({ title: "Éxito", description: "Mantenimiento programado correctamente." });
        setIsDialogOpen(false);
        setNewEventTitle('');
        await fetchEvents(); // Refresh events list
    } else {
        toast({ title: "Error", description: result.error || "No se pudo guardar el evento.", variant: "destructive" });
    }
  };

  if (isLoading) {
    return <CronogramaLoading />;
  }

  return (
    <div className="w-full space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <h1 className="text-3xl font-bold">Cronograma de Mantenimientos</h1>
        <Button onClick={() => setIsDialogOpen(true)}>
          <PlusCircle className="mr-2 h-4 w-4" /> Programar Nuevo Mantenimiento
        </Button>
      </div>

      <Card>
        <CardContent className="p-2 md:p-6">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 flex justify-center">
                    <Calendar
                        mode="single"
                        selected={date}
                        onSelect={(newDate) => setDate(newDate || new Date())}
                        className="p-0"
                        locale={es}
                        modifiers={{
                            scheduled: events.map(e => new Date(e.date)),
                            holiday: holidays,
                            sunday: { dayOfWeek: [0] }
                        }}
                        modifiersClassNames={{
                            scheduled: 'bg-primary/20 text-primary-foreground font-bold',
                            holiday: 'text-red-600',
                            sunday: 'text-red-500',
                        }}
                    />
                </div>
                <div className="lg:col-span-1">
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2 text-lg">
                               <CalendarIcon className="h-5 w-5" />
                               <span>Tareas para el {format(date, "PPP", { locale: es })}</span>
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            {isHoliday(date) && <p className="text-sm font-semibold text-red-600 mb-2">Día festivo</p>}
                            {eventsForSelectedDay.length > 0 ? (
                                <ul className="space-y-3">
                                {eventsForSelectedDay.map(event => (
                                    <li key={event.id} className="flex justify-between items-center text-sm p-2 bg-muted rounded-md">
                                        <span>{event.title}</span>
                                        <div className="flex gap-1">
                                            <Button variant="ghost" size="icon" className="h-7 w-7"><Edit className="h-4 w-4 text-muted-foreground"/></Button>
                                            <Button variant="ghost" size="icon" className="h-7 w-7"><Trash2 className="h-4 w-4 text-destructive"/></Button>
                                        </div>
                                    </li>
                                ))}
                                </ul>
                            ) : (
                                <p className="text-sm text-muted-foreground">No hay mantenimientos programados para este día.</p>
                            )}
                        </CardContent>
                    </Card>
                </div>
            </div>
        </CardContent>
      </Card>
      
       <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ListChecks className="h-6 w-6 text-primary" />
            <span>Agenda Mensual - {format(date, "MMMM 'de' yyyy", { locale: es })}</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {eventsForSelectedMonth.length > 0 ? (
            <div className="space-y-4">
              {eventsForSelectedMonth.map(event => (
                <div key={event.id} className="flex items-start gap-4 p-3 border rounded-lg">
                  <div className="text-center w-16 flex-shrink-0">
                    <p className="font-bold text-lg text-primary">{format(new Date(event.date), 'dd', { locale: es })}</p>
                    <p className="text-xs text-muted-foreground capitalize">{format(new Date(event.date), 'EEEE', { locale: es })}</p>
                  </div>
                  <div className="border-l pl-4 flex-1">
                    <p className="font-medium">{event.title}</p>
                    <Badge variant="outline" className="mt-1">
                      {isHoliday(new Date(event.date)) ? 'Festivo' : 'Día Laboral'}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground text-center py-8">
              No hay mantenimientos programados para {format(date, "MMMM", { locale: es })}.
            </p>
          )}
        </CardContent>
      </Card>
      
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogContent>
              <DialogHeader>
                  <DialogTitle>Programar Nuevo Mantenimiento</DialogTitle>
                  <DialogDescription>
                      Agrega una nueva tarea de mantenimiento para el día: {format(date, "PPP", { locale: es })}.
                  </DialogDescription>
              </DialogHeader>
              <div className="py-4 space-y-2">
                  <Label htmlFor="event-title">Título del Mantenimiento</Label>
                  <Input 
                    id="event-title" 
                    value={newEventTitle} 
                    onChange={(e) => setNewEventTitle(e.target.value)} 
                    placeholder="Ej: Mantenimiento preventivo Sede Ronda Real"
                  />
              </div>
              <DialogFooter>
                  <Button variant="outline" onClick={() => setIsDialogOpen(false)}>Cancelar</Button>
                  <Button onClick={handleAddEvent} disabled={isSaving}>
                      {isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : null}
                      {isSaving ? 'Guardando...' : 'Guardar'}
                  </Button>
              </DialogFooter>
          </DialogContent>
      </Dialog>
    </div>
  );
}

