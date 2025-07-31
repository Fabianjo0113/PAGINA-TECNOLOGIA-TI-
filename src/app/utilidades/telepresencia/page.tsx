

"use client";

import { useState, useEffect, useCallback, useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogClose } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { TelepresenciaEventSchema, type TelepresenciaEventData, TelepresenciaRoomEnum } from '@/lib/schema';
import { saveTelepresenciaEvent, getTelepresenciaEvents, deleteTelepresenciaEvent, updateTelepresenciaEvent, generateIcsFile } from '@/app/actions';
import { useToast } from '@/hooks/use-toast';
import { es } from 'date-fns/locale';
import { format, setHours, setMinutes, startOfDay, isSameDay } from 'date-fns';
import { Loader2, Trash2, Video, Clock, PlusCircle, Pencil, Calendar as CalendarIconLucide } from 'lucide-react';
import type { DateRange } from 'react-day-picker';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import AgendaLoading from './loading';
import { ScrollArea } from '@/components/ui/scroll-area';
import { saveAs } from 'file-saver';
import { FormDescription } from '@/components/ui/form';
import { Progress } from '@/components/ui/progress';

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

const MeetingProgress = ({ start, end }: { start: Date; end: Date }) => {
    const [progress, setProgress] = useState(0);
    const [color, setColor] = useState('bg-gray-400');

    useEffect(() => {
        const updateProgress = () => {
            const now = new Date().getTime();
            const startTime = new Date(start).getTime();
            const endTime = new Date(end).getTime();

            if (now < startTime) {
                setProgress(0);
                setColor('bg-gray-400');
                return;
            }
            if (now >= endTime) {
                setProgress(100);
                setColor('bg-red-600');
                return;
            }

            const duration = endTime - startTime;
            const elapsed = now - startTime;
            const percentage = (elapsed / duration) * 100;
            setProgress(percentage);

            if (percentage < 25) setColor('bg-green-500');
            else if (percentage < 75) setColor('bg-yellow-500');
            else setColor('bg-orange-500');
        };

        updateProgress();
        const interval = setInterval(updateProgress, 60000); // Update every minute

        return () => clearInterval(interval);
    }, [start, end]);

    return <Progress value={progress} className="h-1" indicatorClassName={color} />;
};


export default function TelepresenciaPage() {
    const [events, setEvents] = useState<Evento[]>([]);
    const [selectedDate, setSelectedDate] = useState<Date>(new Date());
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [editingEvent, setEditingEvent] = useState<Evento | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [userEmail, setUserEmail] = useState<string | null>(null);
    const { toast } = useToast();
    const [now, setNow] = useState(new Date());

    useEffect(() => {
        const timer = setInterval(() => {
            setNow(new Date());
        }, 60000); // Update every minute
        return () => clearInterval(timer);
    }, []);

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

    const fetchEvents = useCallback(async () => {
        setIsLoading(true);
        const fetchedEvents = await getTelepresenciaEvents();
        setEvents(fetchedEvents.map(e => ({
            ...e,
            start: new Date(e.start),
            end: new Date(e.end),
        })));
        setIsLoading(false);
    }, []);

    useEffect(() => {
        onAuthStateChanged(auth, (user) => {
            if (user) {
                setUserEmail(user.email);
            }
        });
        fetchEvents();
    }, [fetchEvents]);
    
    const eventDates = useMemo(() => {
        return events.map(event => startOfDay(event.start));
    }, [events]);

    const modifiers = { hasEvent: eventDates };
    const modifiersClassNames = { hasEvent: 'has-event' };
    
    const eventsOnSelectedDate = useMemo(() => {
        return events
            .filter(event => isSameDay(event.start, selectedDate))
            .sort((a, b) => a.start.getTime() - b.start.getTime());
    }, [events, selectedDate]);
    
    const roomAvailability = useMemo(() => {
        const availability: Record<string, { title: string; time: string; event: Evento }[]> = {};
        allRooms.forEach(room => {
            const eventsForRoom = eventsOnSelectedDate.filter(e => {
                const isRoomInEvent = Array.isArray(e.rooms) && e.rooms.includes(room);
                const isEventFinished = new Date(e.end) < now;
                return isRoomInEvent && !isEventFinished;
            });
            availability[room] = eventsForRoom.map(event => ({
                title: event.title,
                time: `${format(event.start, 'p', { locale: es })} - ${format(event.end, 'p', { locale: es })}`,
                event: event,
            }));
        });
        return availability;
    }, [eventsOnSelectedDate, now]);


    const handleOpenDialog = (eventToEdit: Evento | null = null) => {
      setEditingEvent(eventToEdit);
      if (eventToEdit) {
        form.reset({
            ...eventToEdit,
            start: new Date(eventToEdit.start),
            end: new Date(eventToEdit.end),
        });
      } else {
        const start = setMinutes(setHours(selectedDate, 8), 0);
        const end = setMinutes(setHours(selectedDate, 9), 0);
        form.reset({
            title: '',
            observation: '',
            rooms: [],
            user: userEmail || '',
            start: start,
            end: end,
        });
      }
      setIsDialogOpen(true);
    };

    const onSubmit = async (data: TelepresenciaEventData) => {
        const result = editingEvent 
            ? await updateTelepresenciaEvent(editingEvent.id, data)
            : await saveTelepresenciaEvent(data);

        if (result.success) {
            toast({ title: 'Éxito', description: `La sala ha sido ${editingEvent ? 'actualizada' : 'agendada'} correctamente.` });
            setIsDialogOpen(false);
            setEditingEvent(null);
            fetchEvents();
        } else {
            toast({ title: 'Error al Agendar', description: result.error || 'No se pudo agendar la sala.', variant: 'destructive' });
        }
    };
    
    const handleDelete = async (id: string) => {
      const result = await deleteTelepresenciaEvent(id);
      if (result.success) {
        toast({ title: 'Éxito', description: 'El agendamiento ha sido eliminado.' });
        fetchEvents();
      } else {
        toast({ title: 'Error', description: result.error || 'No se pudo eliminar el agendamiento.', variant: 'destructive' });
      }
    };

    const handleDownloadIcs = async (event: Evento) => {
      const result = await generateIcsFile(event);
      if (result.value) {
        const blob = new Blob([result.value], { type: 'text/calendar;charset=utf-8' });
        saveAs(blob, `${event.title.replace(/ /g, '_')}.ics`);
      } else {
        toast({ title: 'Error', description: result.error, variant: 'destructive' });
      }
    };

    if (isLoading) {
      return <AgendaLoading />;
    }

    return (
        <div className="space-y-6">
            <div className="flex justify-end">
                <Button onClick={() => handleOpenDialog()}>
                    <PlusCircle className="mr-2 h-4 w-4"/>
                    Agendar en {format(selectedDate, 'PPP', { locale: es })}
                </Button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <style>{`.has-event:not(.rdp-day_selected) { background-color: hsl(var(--primary) / 0.1); color: hsl(var(--primary)); }`}</style>
                <Card className="md:col-span-2">
                    <CardContent className="p-2">
                        <Calendar
                            mode="single"
                            selected={selectedDate}
                            onSelect={(date) => date && setSelectedDate(date)}
                            locale={es}
                            className="w-full"
                            modifiers={modifiers}
                            modifiersClassNames={modifiersClassNames}
                            components={{
                                DayContent: ({ date }) => {
                                    const hasEvent = eventDates.some(eventDate => isSameDay(eventDate, date));
                                    return (
                                        <div className="relative w-full h-full flex items-center justify-center">
                                            {date.getDate()}
                                            {hasEvent && <div className="absolute bottom-1 w-1.5 h-1.5 bg-blue-500 rounded-full"></div>}
                                        </div>
                                    );
                                }
                            }}
                        />
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>Agendamientos para <br/> {format(selectedDate, 'PPP', { locale: es })}</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <ScrollArea className="h-80 pr-4">
                            <div className="space-y-4">
                                {eventsOnSelectedDate.length > 0 ? (
                                    eventsOnSelectedDate.map(event => (
                                        <div key={event.id} className="p-3 bg-muted rounded-lg text-sm relative group">
                                            <p className="font-semibold">{event.title}</p>
                                            <p className="text-xs text-muted-foreground">{Array.isArray(event.rooms) ? event.rooms.map(r => roomTranslations[r as keyof typeof roomTranslations] || r).join(', ') : ''} | {event.user}</p>
                                            {event.observation && <p className="text-xs mt-1 italic">"{event.observation}"</p>}
                                            <p className="text-xs mt-1">{`${format(event.start, 'p', { locale: es })} - ${format(event.end, 'p', { locale: es })}`}</p>
                                            <div className="absolute top-1 right-1 opacity-0 group-hover:opacity-100 transition-opacity flex gap-1">
                                                <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => handleOpenDialog(event)}>
                                                    <Pencil className="h-4 w-4" />
                                                </Button>
                                                <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => handleDelete(event.id)}>
                                                    <Trash2 className="h-4 w-4 text-destructive" />
                                                </Button>
                                                <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => handleDownloadIcs(event)} title="Agregar a Outlook">
                                                    <CalendarIconLucide className="h-4 w-4 text-blue-600" />
                                                </Button>
                                            </div>
                                        </div>
                                    ))
                                ) : (
                                    <p className="text-sm text-muted-foreground">No hay salas agendadas para esta fecha.</p>
                                )}
                            </div>
                        </ScrollArea>
                    </CardContent>
                </Card>
            </div>

             <Card>
                <CardHeader>
                    <CardTitle>Disponibilidad de Salas para el {format(selectedDate, 'PPP', { locale: es })}</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                        {allRooms.map(room => {
                            const availability = roomAvailability[room];
                            const isOccupied = availability && availability.length > 0;
                            return (
                                <div key={room} className={`flex flex-col gap-3 p-3 rounded-md border ${isOccupied ? 'bg-red-50 border-red-200' : 'bg-green-50 border-green-200'}`}>
                                    <div className="flex items-start gap-3">
                                        <Video className={`h-5 w-5 mt-0.5 shrink-0 ${isOccupied ? 'text-red-500' : 'text-green-500'}`} />
                                        <div>
                                            <span className="text-sm font-medium">{roomTranslations[room]}</span>
                                        </div>
                                    </div>
                                    {isOccupied && (
                                        <ScrollArea className="h-40 pr-3">
                                            <div className="space-y-2">
                                            {availability.map((event, index) => (
                                                <div key={index} className="text-xs text-red-700 bg-red-100 p-2 rounded-md">
                                                    <p className="font-semibold truncate" title={event.event.title}>{event.event.title}</p>
                                                    <p className="flex items-center gap-1"><Clock className="h-3 w-3" />{event.time}</p>
                                                    <MeetingProgress start={event.event.start} end={event.event.end} />
                                                </div>
                                            ))}
                                            </div>
                                        </ScrollArea>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                </CardContent>
            </Card>

            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>{editingEvent ? 'Editar Agendamiento' : 'Agendar Sala de Telepresencia'}</DialogTitle>
                        <DialogDescription>Para el {format(selectedDate, 'PPP', { locale: es })}</DialogDescription>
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
                                render={() => (
                                    <FormItem>
                                        <div className="mb-4">
                                            <FormLabel className="text-base">Salas</FormLabel>
                                            <FormDescription>Selecciona una o más salas para agendar.</FormDescription>
                                        </div>
                                        <div className="grid grid-cols-2 gap-2">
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
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />

                            <div className="grid grid-cols-2 gap-4">
                                <FormField control={form.control} name="start" render={({ field }) => (
                                    <FormItem><FormLabel>Hora de Inicio</FormLabel><FormControl><Input type="time" {...field} value={format(new Date(field.value), 'HH:mm')} onChange={e => field.onChange(setMinutes(setHours(new Date(field.value), parseInt(e.target.value.split(':')[0])), parseInt(e.target.value.split(':')[1])))} /></FormControl><FormMessage /></FormItem>
                                )} />
                                <FormField control={form.control} name="end" render={({ field }) => (
                                    <FormItem><FormLabel>Hora de Fin</FormLabel><FormControl><Input type="time" {...field} value={format(new Date(field.value), 'HH:mm')} onChange={e => field.onChange(setMinutes(setHours(new Date(field.value), parseInt(e.target.value.split(':')[0])), parseInt(e.target.value.split(':')[1])))} /></FormControl><FormMessage /></FormItem>
                                )} />
                            </div>
                            <FormField control={form.control} name="user" render={({ field }) => (
                                <FormItem><FormLabel>Agendado por</FormLabel><FormControl><Input {...field} disabled /></FormControl><FormMessage /></FormItem>
                            )} />
                            <DialogFooter>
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
        </div>
    );
}
