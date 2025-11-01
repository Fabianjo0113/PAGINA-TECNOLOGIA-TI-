
"use client";

import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogClose, DialogTrigger } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { TelepresenciaEventSchema, type TelepresenciaEventData, TelepresenciaRoomEnum } from '@/lib/schema';
import { saveTelepresenciaEvent, getTelepresenciaEvents, deleteTelepresenciaEvent, updateTelepresenciaEvent, generateIcsFile } from '@/lib/actions';
import { useToast } from '@/hooks/use-toast';
import { es } from 'date-fns/locale';
import { format, startOfWeek, addDays, setHours, setMinutes, isSameDay, getDay, eachHourOfInterval, startOfDay, endOfDay, isAfter, isBefore, parse, parseISO, addMinutes } from 'date-fns';
import { Loader2, Trash2, Video, Clock, PlusCircle, Pencil, Calendar as CalendarIconLucide, ChevronLeft, ChevronRight, AlertCircle, Sparkles } from 'lucide-react';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import AgendaLoading from './loading';
import { ScrollArea } from '@/components/ui/scroll-area';
import { saveAs } from 'file-saver';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { getColombianHolidays } from '@/lib/holidays';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"


type Evento = TelepresenciaEventData & { id: string };

const roomTranslations: Record<typeof TelepresenciaRoomEnum[number], string> = {
    'SALA_TI': 'Sala TI',
    'SALA_GERENCIA': 'Sala Gerencia',
    'SALA_MAGANGUE': 'Magangué',
    'SALA_EL_CARMEN': 'El Carmen de Bolívar',
    'SALA_RONDA_REAL': 'Ronda Real Piso 2',
    'SALA_CONCEPCION': 'Concepción',
    'SALA_BARRANQUILLA': 'Barranquilla',
    'SALA_SANTA_MARTA': 'Santa Marta',
    'SALA_SINCELEJO': 'Sincelejo',
    'SALA_MONTERIA': 'Montería',
    'OTRA': 'Otra',
    'TODAS': 'TODAS LAS SALAS',
};

const allRooms = TelepresenciaRoomEnum.filter(r => r !== 'OTRA' && r !== 'TODAS');

const roomColors: Record<string, string> = {
  'SALA_TI': 'bg-blue-200 border-blue-400 text-blue-800',
  'SALA_GERENCIA': 'bg-red-200 border-red-400 text-red-800',
  'SALA_MAGANGUE': 'bg-green-200 border-green-400 text-green-800',
  'SALA_EL_CARMEN': 'bg-yellow-200 border-yellow-400 text-yellow-800',
  'SALA_RONDA_REAL': 'bg-purple-200 border-purple-400 text-purple-800',
  'SALA_CONCEPCION': 'bg-pink-200 border-pink-400 text-pink-800',
  'SALA_BARRANQUILLA': 'bg-indigo-200 border-indigo-400 text-indigo-800',
  'SALA_SANTA_MARTA': 'bg-teal-200 border-teal-400 text-teal-800',
  'SALA_SINCELEJO': 'bg-orange-200 border-orange-400 text-orange-800',
  'SALA_MONTERIA': 'bg-cyan-200 border-cyan-400 text-cyan-800',
  'OTRA': 'bg-gray-200 border-gray-400 text-gray-800',
  'TODAS': 'bg-gray-600 border-gray-800 text-white',
};

function MeetingProgress({ start, end }: { start: Date; end: Date }) {
    const [now, setNow] = useState(new Date());

    useEffect(() => {
        const timer = setInterval(() => setNow(new Date()), 60000); // Update every minute
        return () => clearInterval(timer);
    }, []);

    const isFuture = isAfter(start, now);
    const isPast = isBefore(end, now);
    const inProgress = !isFuture && !isPast;

    if (isPast) return null;

    let progress = 0;
    if (inProgress) {
        const totalDuration = end.getTime() - start.getTime();
        const elapsed = now.getTime() - start.getTime();
        progress = Math.min(100, (elapsed / totalDuration) * 100);
    }
    
    let colorClass = 'bg-gray-300';
    if (inProgress) {
        if (progress < 10) colorClass = 'bg-green-400';
        else if (progress < 85) colorClass = 'bg-yellow-400';
        else colorClass = 'bg-red-500';
    }

    return (
        <div className="w-full h-1 bg-gray-200 rounded-full overflow-hidden mt-1">
            <div
                className={`h-full rounded-full transition-all duration-500 ${colorClass}`}
                style={{ width: `${progress}%` }}
            ></div>
        </div>
    );
}

// Dialog for showing availability
function AvailabilityDialog({
    isOpen,
    onClose,
    conflictingEvent,
    requestedRooms,
    onSelectSlot,
    allDayEvents
}: {
    isOpen: boolean;
    onClose: () => void;
    conflictingEvent: (Evento & { error: string, start: string, end: string }) | null;
    requestedRooms: (typeof TelepresenciaRoomEnum)[number][];
    onSelectSlot: (start: Date, end: Date) => void;
    allDayEvents: Evento[];
}) {
    const suggestedSlots = useMemo(() => {
        if (!conflictingEvent) return [];

        const dayStart = startOfDay(new Date(conflictingEvent.start));
        const workingHoursStart = setHours(dayStart, 7);
        const workingHoursEnd = setHours(dayStart, 18);
        
        const eventsForRooms = allDayEvents.filter(event => 
            requestedRooms.some(room => event.rooms.includes(room)) &&
            isSameDay(event.start, dayStart)
        ).sort((a, b) => a.start.getTime() - b.start.getTime());

        const slots = [];
        let currentTime = workingHoursStart;

        eventsForRooms.forEach(event => {
            if (isAfter(event.start, currentTime)) {
                slots.push({ start: currentTime, end: event.start });
            }
            currentTime = event.end;
        });

        if (isBefore(currentTime, workingHoursEnd)) {
            slots.push({ start: currentTime, end: workingHoursEnd });
        }

        const requestedDuration = new Date(conflictingEvent.end).getTime() - new Date(conflictingEvent.start).getTime();

        return slots
            .filter(slot => slot.end.getTime() - slot.start.getTime() >= requestedDuration)
            .slice(0, 5); // Return up to 5 suggestions

    }, [conflictingEvent, requestedRooms, allDayEvents]);

    if (!isOpen || !conflictingEvent) return null;

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <AlertCircle className="h-6 w-6 text-destructive" />
                        Conflicto de Horario
                    </DialogTitle>
                    <DialogDescription>
                        {conflictingEvent.error}
                    </DialogDescription>
                </DialogHeader>
                <div className="py-4">
                    <h4 className="font-semibold text-sm mb-2 flex items-center gap-2">
                        <Sparkles className="h-4 w-4 text-primary" />
                        Horarios alternativos sugeridos:
                    </h4>
                    {suggestedSlots.length > 0 ? (
                        <div className="space-y-2">
                            {suggestedSlots.map((slot, index) => (
                                <Button
                                    key={index}
                                    variant="outline"
                                    className="w-full justify-start"
                                    onClick={() => {
                                        const duration = new Date(conflictingEvent!.end).getTime() - new Date(conflictingEvent!.start).getTime();
                                        onSelectSlot(slot.start, new Date(slot.start.getTime() + duration));
                                        onClose();
                                    }}
                                >
                                    {format(slot.start, 'p', { locale: es })} - {format(slot.end, 'p', { locale: es })}
                                </Button>
                            ))}
                        </div>
                    ) : (
                        <p className="text-sm text-muted-foreground text-center py-4">
                            No se encontraron horarios alternativos disponibles para hoy.
                        </p>
                    )}
                </div>
                <DialogFooter>
                    <Button onClick={onClose}>Cerrar</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

export default function TelepresenciaPage() {
    const [events, setEvents] = useState<Evento[]>([]);
    const [currentDate, setCurrentDate] = useState<Date>(new Date());
    const [isFormDialogOpen, setIsFormDialogOpen] = useState(false);
    const [editingEvent, setEditingEvent] = useState<Evento | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [userEmail, setUserEmail] = useState<string | null>(null);
    const { toast } = useToast();
    const lastEventCount = useRef(0);
    const [isDatePickerOpen, setIsDatePickerOpen] = useState(false);

    // State for conflict dialog
    const [isAvailabilityDialogOpen, setIsAvailabilityDialogOpen] = useState(false);
    const [conflictingEventInfo, setConflictingEventInfo] = useState<(Evento & { error: string, start: string, end: string }) | null>(null);

    const holidays = useMemo(() => getColombianHolidays(currentDate.getFullYear()), [currentDate]);
    const isHoliday = (date: Date) => holidays.some(h => isSameDay(h.date, date));

    const form = useForm<TelepresenciaEventData>({
        resolver: zodResolver(TelepresenciaEventSchema),
        defaultValues: {
            title: '',
            observation: '',
            rooms: [],
            user: '',
            start: new Date(),
            end: new Date(),
        },
    });
    
    const { watch, setValue } = form;
    const selectedRooms = watch('rooms');
    
    const fetchEvents = useCallback(async () => {
        const fetchedEvents = await getTelepresenciaEvents();
        const freshEvents = fetchedEvents
          .map(e => ({
            ...e,
            start: new Date(e.start),
            end: new Date(e.end),
        }))
        .filter(e => isAfter(e.end, addDays(new Date(), -1)));
      
        if (freshEvents.length !== lastEventCount.current || JSON.stringify(freshEvents) !== JSON.stringify(events)) {
          setEvents(freshEvents);
          lastEventCount.current = freshEvents.length;
        }
        setIsLoading(false); 
    }, [events]);

    useEffect(() => {
        onAuthStateChanged(auth, (user) => {
            if (user) {
                setUserEmail(user.email);
            }
        });
        fetchEvents();
        const timer = setInterval(fetchEvents, 60000); // Refresh every minute
        return () => clearInterval(timer);
    }, [fetchEvents]);
    
    const weekStartsOn = 1; // Lunes
    const weekDays = useMemo(() => {
        const start = startOfWeek(currentDate, { weekStartsOn });
        return Array.from({ length: 7 }, (_, i) => addDays(start, i));
    }, [currentDate]);

    const timeSlots = useMemo(() => {
        const slots = [];
        const start = startOfDay(currentDate);
        // From 7:00 AM (i=14) to 6:00 PM (i=36)
        for (let i = 14; i < 36; i++) {
            slots.push(addMinutes(start, i * 30));
        }
        return slots;
    }, [currentDate]);
    
    const timeOptions = useMemo(() => {
      const options = [];
      const start = setHours(startOfDay(currentDate), 7);
      const end = setHours(startOfDay(currentDate), 18);
      let currentTime = start;
      while (isBefore(currentTime, end)) {
          options.push(currentTime);
          currentTime = addMinutes(currentTime, 30);
      }
      return options;
    }, [currentDate]);

    const handleOpenDialog = (eventToEdit: Evento | null = null, date: Date | null = null, hour: number | null = null, minute: number | null = null) => {
        setEditingEvent(eventToEdit);
        if (eventToEdit) {
            form.reset({
                ...eventToEdit,
                start: new Date(eventToEdit.start),
                end: new Date(eventToEdit.end),
            });
        } else {
            const startDate = date || new Date();
            const startHour = hour !== null ? hour : new Date().getHours();
            const startMinute = minute !== null ? minute : 0;
            const start = setMinutes(setHours(startDate, startHour), startMinute);
            const end = addMinutes(start, 60);
            form.reset({
                title: '',
                observation: '',
                rooms: [],
                user: userEmail || '',
                start: start,
                end: end,
            });
        }
        setIsFormDialogOpen(true);
    };

    const onSubmit = async (data: TelepresenciaEventData) => {
        const result = editingEvent 
            ? await updateTelepresenciaEvent(editingEvent.id, data)
            : await saveTelepresenciaEvent(data);

        if (result.success) {
            toast({ title: 'Éxito', description: `La sala ha sido ${editingEvent ? 'actualizada' : 'agendada'} correctamente.` });
            setIsFormDialogOpen(false);
            setEditingEvent(null);
            fetchEvents();
        } else if (result.conflictError && result.conflictingEvent) {
            setConflictingEventInfo({
                ...result.conflictingEvent,
                start: result.conflictingEvent.start,
                end: result.conflictingEvent.end,
                error: result.error || 'Conflicto de horario.'
            });
            setIsAvailabilityDialogOpen(true);
        } else {
            toast({ title: 'Error al Agendar', description: result.error || 'No se pudo agendar la sala.', variant: "destructive" });
        }
    };
    
    const handleDelete = async (id: string) => {
      const result = await deleteTelepresenciaEvent(id);
      if (result.success) {
        toast({ title: 'Éxito', description: 'El agendamiento ha sido eliminado.' });
        fetchEvents();
      } else {
        toast({ title: 'Error', description: result.error || 'No se pudo eliminar el agendamiento.', variant: "destructive" });
      }
    };

    const handleDownloadIcs = async (event: Evento) => {
      const result = await generateIcsFile(event);
      if (result.value) {
        const blob = new Blob([result.value], { type: 'text/calendar;charset=utf-8' });
        saveAs(blob, `${event.title.replace(/ /g, '_')}.ics`);
      } else {
        toast({ title: 'Error', description: result.error, variant: "destructive" });
      }
    };

    if (isLoading) {
      return <AgendaLoading />;
    }

    return (
        <>
            <div className="flex h-[calc(100vh-10rem)] bg-card rounded-lg border shadow-sm">
                <div className="w-full max-w-[280px] border-r p-4 flex flex-col gap-4">
                    <Dialog open={isDatePickerOpen} onOpenChange={setIsDatePickerOpen}>
                        <DialogTrigger asChild>
                            <Button variant="ghost" className="text-lg font-semibold w-full justify-center capitalize">
                                {format(currentDate, "MMMM 'de' yyyy", { locale: es })}
                            </Button>
                        </DialogTrigger>
                        <DialogContent className="w-auto">
                            <Calendar
                                mode="single"
                                selected={currentDate}
                                onSelect={(date) => {
                                    if (date) {
                                        setCurrentDate(date);
                                        setIsDatePickerOpen(false);
                                    }
                                }}
                                locale={es}
                                fromYear={new Date().getFullYear()}
                                toYear={2040}
                                captionLayout="dropdown-nav"
                                holidays={holidays}
                            />
                        </DialogContent>
                    </Dialog>
                     <Calendar
                        mode="single"
                        selected={currentDate}
                        onSelect={(date) => {
                            if (date) {
                                setCurrentDate(date);
                            }
                        }}
                        locale={es}
                        holidays={holidays}
                        className="w-full"
                        classNames={{
                          caption_label: "hidden", // Hide the default month/year label
                           caption: "relative flex justify-center items-center h-0", // Effectively hide the default caption controls
                        }}
                    />
                     <Card>
                        <CardHeader className="p-3">
                            <CardTitle className="text-base">Salas</CardTitle>
                        </CardHeader>
                        <CardContent className="p-3">
                            <ScrollArea className="h-48">
                                <div className="space-y-2">
                                {allRooms.map(room => (
                                    <div key={room} className="flex items-center gap-2">
                                        <div className={`w-3 h-3 rounded-full ${roomColors[room] || 'bg-gray-300'}`}></div>
                                        <span className="text-sm">{roomTranslations[room]}</span>
                                    </div>
                                ))}
                                </div>
                            </ScrollArea>
                        </CardContent>
                    </Card>
                </div>
                <div className="flex-1 flex flex-col">
                    <header className="flex items-center justify-between p-4 border-b">
                         <div className="flex items-center gap-2">
                            <Button variant="outline" size="sm" onClick={() => setCurrentDate(new Date())}>Hoy</Button>
                            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setCurrentDate(prev => addDays(prev, -7))}><ChevronLeft className="h-4 w-4" /></Button>
                            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setCurrentDate(prev => addDays(prev, 7))}><ChevronRight className="h-4 w-4" /></Button>
                            <h2 className="text-lg font-semibold capitalize">{format(weekDays[0], 'd MMM', {locale: es})} - {format(weekDays[6], 'd MMM, yyyy', {locale: es})}</h2>
                        </div>
                        <Dialog open={isFormDialogOpen} onOpenChange={setIsFormDialogOpen}>
                           <DialogTrigger asChild>
                              <Button><PlusCircle className="mr-2 h-4 w-4"/>Nuevo Evento</Button>
                           </DialogTrigger>
                           <DialogContent>
                              <DialogHeader>
                                  <DialogTitle>{editingEvent ? 'Editar Agendamiento' : 'Agendar Sala de Telepresencia'}</DialogTitle>
                                  <DialogDescription>Para el {format(form.getValues('start'), 'PPP', { locale: es })}</DialogDescription>
                              </DialogHeader>
                              <Form {...form}>
                                  <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                                      <FormField control={form.control} name="title" render={({ field }) => (
                                          <FormItem><FormLabel>Título de la Reunión</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                                      )} />
                                      <FormField control={form.control} name="observation" render={({ field }) => (
                                          <FormItem><FormLabel>Observación (Opcional)</FormLabel><FormControl><Textarea {...field} placeholder="Ej: Requiere proyector, reunión con Gerencia..." /></FormControl><FormMessage /></FormItem>
                                      )} />
                                      <FormField
                                          control={form.control}
                                          name="rooms"
                                          render={({ field }) => (
                                              <FormItem>
                                                  <div className="mb-4">
                                                      <FormLabel className="text-base">Salas</FormLabel>
                                                      <DialogDescription>Selecciona una o más salas para agendar.</DialogDescription>
                                                  </div>
                                                  <div className="border p-2 rounded-md space-y-2">
                                                      <div className="flex items-center space-x-3">
                                                          <Checkbox
                                                              id="select-all-rooms"
                                                              checked={selectedRooms.length === allRooms.length}
                                                              onCheckedChange={(checked) => {
                                                                  setValue('rooms', checked ? allRooms : [], { shouldValidate: true });
                                                              }}
                                                          />
                                                          <label
                                                              htmlFor="select-all-rooms"
                                                              className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                                                          >
                                                              Seleccionar Todas las Salas
                                                          </label>
                                                      </div>
                                                      <div className="grid grid-cols-2 gap-2 pt-2 border-t">
                                                          {allRooms.map((room) => (
                                                              <FormField
                                                                  key={room}
                                                                  control={form.control}
                                                                  name="rooms"
                                                                  render={({ field }) => (
                                                                      <FormItem key={room} className="flex flex-row items-start space-x-3 space-y-0">
                                                                          <FormControl>
                                                                              <Checkbox
                                                                                  checked={field.value?.includes(room)}
                                                                                  onCheckedChange={(checked) => {
                                                                                      return checked
                                                                                          ? field.onChange([...(field.value || []), room])
                                                                                          : field.onChange(field.value?.filter((value) => value !== room));
                                                                                  }}
                                                                              />
                                                                          </FormControl>
                                                                          <FormLabel className="font-normal">{roomTranslations[room]}</FormLabel>
                                                                      </FormItem>
                                                                  )}
                                                              />
                                                          ))}
                                                      </div>
                                                  </div>
                                                  <FormMessage />
                                              </FormItem>
                                          )}
                                      />
                                      <div className="grid grid-cols-2 gap-4">
                                          <FormField
                                              control={form.control}
                                              name="start"
                                              render={({ field }) => (
                                                  <FormItem>
                                                      <FormLabel>Hora de Inicio</FormLabel>
                                                      <Select
                                                          onValueChange={(value) => {
                                                              const [hour, minute] = value.split(':').map(Number);
                                                              field.onChange(setMinutes(setHours(new Date(field.value), hour), minute));
                                                          }}
                                                          value={format(new Date(field.value), 'HH:mm')}
                                                      >
                                                          <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                                                          <SelectContent>
                                                              {timeOptions.map((time, i) => (
                                                                  <SelectItem key={i} value={format(time, 'HH:mm')}>{format(time, 'p', { locale: es })}</SelectItem>
                                                              ))}
                                                          </SelectContent>
                                                      </Select>
                                                      <FormMessage />
                                                  </FormItem>
                                              )}
                                          />
                                          <FormField
                                              control={form.control}
                                              name="end"
                                              render={({ field }) => (
                                                  <FormItem>
                                                      <FormLabel>Hora de Fin</FormLabel>
                                                      <Select
                                                          onValueChange={(value) => {
                                                              const [hour, minute] = value.split(':').map(Number);
                                                              field.onChange(setMinutes(setHours(new Date(field.value), hour), minute));
                                                          }}
                                                          value={format(new Date(field.value), 'HH:mm')}
                                                      >
                                                          <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                                                          <SelectContent>
                                                              {timeOptions.map((time, i) => (
                                                                  <SelectItem key={i} value={format(time, 'HH:mm')}>{format(time, 'p', { locale: es })}</SelectItem>
                                                              ))}
                                                          </SelectContent>
                                                      </Select>
                                                      <FormMessage />
                                                  </FormItem>
                                              )}
                                          />
                                      </div>
                                      <FormField control={form.control} name="user" render={({ field }) => (
                                          <FormItem><FormLabel>Agendado por</FormLabel><FormControl><Input {...field} disabled /></FormControl><FormMessage /></FormItem>
                                      )} />
                                      <DialogFooter>
                                          {editingEvent && (
                                              <>
                                                  <Button type="button" variant="outline" size="icon" onClick={() => handleDelete(editingEvent.id)} disabled={form.formState.isSubmitting}><Trash2 className="h-4 w-4 text-destructive"/></Button>
                                                  <Button type="button" variant="outline" size="icon" onClick={() => handleDownloadIcs(editingEvent)} disabled={form.formState.isSubmitting}><CalendarIconLucide className="h-4 w-4"/></Button>
                                              </>
                                          )}
                                          <div className="flex-grow"></div>
                                          <DialogClose asChild><Button type="button" variant="outline">Cancelar</Button></DialogClose>
                                          <Button type="submit" disabled={form.formState.isSubmitting}>
                                              {form.formState.isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                              {editingEvent ? 'Actualizar' : 'Agendar'}
                                          </Button>
                                      </DialogFooter>
                                  </form>
                              </Form>
                           </DialogContent>
                        </Dialog>
                    </header>
                    <div className="flex-1 overflow-auto">
                        <div
                            key={weekDays[0].toISOString()}
                            className="grid grid-cols-[auto_1fr] h-full"
                        >
                            {/* Time column */}
                            <div className="border-r">
                                <div className="h-[65px] border-b"></div> {/* Header space */}
                                {timeSlots.map(slot => (
                                    <div key={slot.toISOString()} className="h-10 text-right pr-2 pt-1 border-b text-xs text-muted-foreground">
                                        {slot.getMinutes() === 0 ? format(slot, 'p', {locale: es}) : ''}
                                    </div>
                                ))}
                            </div>

                            {/* Calendar grid */}
                            <div className="grid grid-cols-7 relative">
                                 {weekDays.map((day, dayIndex) => (
                                    <div key={day.toISOString()} className={cn("border-r", (getDay(day) === 0 || isHoliday(day)) ? "bg-red-50/50" : isSameDay(day, new Date()) ? 'bg-blue-50' : '')}>
                                        <div className="text-center py-2 border-b h-[65px]">
                                            <p className={cn("text-sm font-medium capitalize", (getDay(day) === 0 || isHoliday(day)) && 'text-red-600')}>{format(day, 'EEE', {locale: es})}</p>
                                            <p className={`text-2xl font-bold ${isSameDay(day, currentDate) ? 'text-primary' : (getDay(day) === 0 || isHoliday(day)) ? 'text-red-600' : ''}`}>{format(day, 'd')}</p>
                                        </div>
                                        <div className="relative h-full">
                                            {timeSlots.map((slot, hourIndex) => (
                                                <div key={hourIndex} className="h-10 border-b" onClick={(e) => {
                                                    if (e.target === e.currentTarget) {
                                                        handleOpenDialog(null, day, slot.getHours(), slot.getMinutes());
                                                    }
                                                }}></div>
                                            ))}
                                            {events.filter(e => isSameDay(e.start, day)).map(event => {
                                                const startTotalMinutes = event.start.getHours() * 60 + event.start.getMinutes();
                                                const endTotalMinutes = event.end.getHours() * 60 + event.end.getMinutes();
                                                const durationInMinutes = endTotalMinutes - startTotalMinutes;
                                                
                                                // 2.5rem per 30 minutes since h-10 is 2.5rem (40px)
                                                // Offset by 7:00 AM start time
                                                const topOffsetMinutes = 7 * 60;
                                                const top = ((startTotalMinutes - topOffsetMinutes) / 30) * 2.5;
                                                const height = (durationInMinutes / 30) * 2.5;
                                                
                                                const roomKey = Array.isArray(event.rooms) ? event.rooms[0] : 'OTRA';
                                                const colorClass = roomColors[roomKey] || 'bg-gray-200 border-gray-400';

                                                return (
                                                    <div 
                                                        key={event.id}
                                                        className={`absolute w-[calc(100%-0.5rem)] left-1 p-2 rounded-lg text-xs overflow-hidden cursor-pointer ${colorClass}`}
                                                        style={{ top: `${top}rem`, height: `${height}rem` }}
                                                        onClick={() => handleOpenDialog(event)}
                                                    >
                                                        <p className="font-bold truncate">{event.title}</p>
                                                        <p className="truncate">{format(event.start, 'p', {locale:es})} - {format(event.end, 'p', {locale:es})}</p>
                                                        <p className="truncate opacity-70">{Array.isArray(event.rooms) ? event.rooms.map(r => roomTranslations[r]).join(', ') : ''}</p>
                                                        <MeetingProgress start={event.start} end={event.end} />
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
            
             <AvailabilityDialog
                isOpen={isAvailabilityDialogOpen}
                onClose={() => setIsAvailabilityDialogOpen(false)}
                conflictingEvent={conflictingEventInfo}
                requestedRooms={form.getValues('rooms')}
                onSelectSlot={(start, end) => {
                    form.setValue('start', start, { shouldValidate: true });
                    form.setValue('end', end, { shouldValidate: true });
                }}
                allDayEvents={events.filter(e => conflictingEventInfo && isSameDay(e.start, new Date(conflictingEventInfo.start)))}
            />
        </>
    );
}
