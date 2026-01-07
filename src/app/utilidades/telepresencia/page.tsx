"use client";
import React, { useState, useEffect, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { format, addMonths, subMonths, startOfWeek, endOfWeek, startOfMonth, endOfMonth, eachDayOfInterval, isSameMonth, isSameDay, getDay } from 'date-fns';
import { es } from 'date-fns/locale';
import { ChevronLeft, ChevronRight, PlusCircle, Video, Download, Info } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogTrigger, DialogClose } from '@/components/ui/dialog';
import { saveTelepresenciaEvent, getTelepresenciaEvents, deleteTelepresenciaEvent, generateIcsFile } from '@/lib/actions/telepresencia';
import type { TelepresenciaEventData } from '@/lib/schema';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { TelepresenciaEventSchema, TelepresenciaRoomEnum } from '@/lib/schema';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/use-auth';
import { Checkbox } from '@/components/ui/checkbox';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { saveAs } from 'file-saver';
import AgendaLoading from './loading';
import { PageHeader } from '@/components/page-header';
import { AppShell } from '@/components/app-shell';

type Evento = TelepresenciaEventData & { id: string };

const roomLabels: Record<typeof TelepresenciaRoomEnum[number], string> = {
    'SALA_TI': 'Sala TI',
    'SALA_GERENCIA': 'Sala Gerencia',
    'SALA_MAGANGUE': 'Sala Magangué',
    'SALA_EL_CARMEN': 'Sala El Carmen',
    'SALA_RONDA_REAL': 'Sala Ronda Real',
    'SALA_CONCEPCION': 'Sala Concepción',
    'SALA_BARRANQUILLA': 'Sala Barranquilla',
    'SALA_SANTA_MARTA': 'Sala Santa Marta',
    'SALA_SINCELEJO': 'Sala Sincelejo',
    'SALA_MONTERIA': 'Sala Montería',
    'OTRA': 'Otra',
    'TODAS': 'Todas',
};

const EventForm = ({ event, onSave, onCancel, userEmail }: { event?: Partial<TelepresenciaEventData>, onSave: (data: TelepresenciaEventData) => Promise<void>, onCancel: () => void, userEmail: string }) => {
    const form = useForm<TelepresenciaEventData>({
        resolver: zodResolver(TelepresenciaEventSchema),
        defaultValues: {
            title: event?.title || '',
            observation: event?.observation || '',
            start: event?.start ? new Date(event.start) : new Date(),
            end: event?.end ? new Date(event.end) : new Date(new Date().getTime() + 60 * 60 * 1000),
            rooms: event?.rooms || [],
            user: event?.user || userEmail,
        },
    });

    const onSubmit = (data: TelepresenciaEventData) => {
        onSave(data);
    };

    return (
        <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField control={form.control} name="title" render={({ field }) => (<FormItem><FormLabel>Título del Evento</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>)} />
                <FormField control={form.control} name="observation" render={({ field }) => (<FormItem><FormLabel>Observación</FormLabel><FormControl><Textarea {...field} /></FormControl><FormMessage /></FormItem>)} />
                <div className="grid grid-cols-2 gap-4">
                    <FormField control={form.control} name="start" render={({ field }) => (<FormItem><FormLabel>Inicio</FormLabel><FormControl><Input type="datetime-local" value={field.value ? format(new Date(field.value), "yyyy-MM-dd'T'HH:mm") : ''} onChange={e => field.onChange(new Date(e.target.value))} /></FormControl><FormMessage /></FormItem>)} />
                    <FormField control={form.control} name="end" render={({ field }) => (<FormItem><FormLabel>Fin</FormLabel><FormControl><Input type="datetime-local" value={field.value ? format(new Date(field.value), "yyyy-MM-dd'T'HH:mm") : ''} onChange={e => field.onChange(new Date(e.target.value))} /></FormControl><FormMessage /></FormItem>)} />
                </div>
                <FormField name="rooms" control={form.control} render={() => (
                    <FormItem>
                        <FormLabel>Salas</FormLabel>
                        <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                        {TelepresenciaRoomEnum.map(room => (
                            <FormField key={room} control={form.control} name="rooms" render={({ field }) => (
                                <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                                    <FormControl><Checkbox checked={field.value?.includes(room)} onCheckedChange={(checked) => {
                                        return checked ? field.onChange([...(field.value || []), room]) : field.onChange((field.value || []).filter(value => value !== room))
                                    }} /></FormControl>
                                    <FormLabel className="text-sm font-normal">{roomLabels[room]}</FormLabel>
                                </FormItem>
                            )} />
                        ))}
                        </div>
                         <FormMessage />
                    </FormItem>
                )} />
                <DialogFooter>
                    <Button type="button" variant="ghost" onClick={onCancel}>Cancelar</Button>
                    <Button type="submit">Guardar Evento</Button>
                </DialogFooter>
            </form>
        </Form>
    );
};

function AgendaTelepresenciaPageComponent() {
    const { user } = useAuth();
    const { toast } = useToast();
    const [currentDate, setCurrentDate] = useState(new Date());
    const [events, setEvents] = useState<Evento[]>([]);
    const [loading, setLoading] = useState(true);
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [selectedEvent, setSelectedEvent] = useState<Evento | null>(null);

    const start = startOfWeek(startOfMonth(currentDate), { weekStartsOn: 1 });
    const end = endOfWeek(endOfMonth(currentDate), { weekStartsOn: 1 });
    const days = eachDayOfInterval({ start, end });
    const weekdays = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];

    const fetchEvents = async () => {
        setLoading(true);
        const fetchedEvents = await getTelepresenciaEvents();
        setEvents(fetchedEvents);
        setLoading(false);
    };

    useEffect(() => {
        fetchEvents();
    }, []);

    const handleSaveEvent = async (data: TelepresenciaEventData) => {
        const result = await saveTelepresenciaEvent(data);
        if (result.success) {
            toast({ title: "Éxito", description: "Evento guardado correctamente." });
            setIsFormOpen(false);
            fetchEvents();
        } else {
            toast({ title: "Error", description: result.error, variant: "destructive" });
        }
    };
    
    const handleDownloadIcs = async (event: Evento) => {
        const { value, error } = await generateIcsFile(event);
        if (error) {
            toast({ title: 'Error', description: error, variant: 'destructive' });
        } else if (value) {
            const blob = new Blob([value], { type: 'text/calendar;charset=utf-8;' });
            saveAs(blob, `${event.title}.ics`);
        }
    };

    const changeMonth = (amount: number) => setCurrentDate(prev => addMonths(prev, amount));

    if (loading) {
        return <AgendaLoading />;
    }

    return (
        <div className="w-full space-y-4">
             <PageHeader title="Agenda de Telepresencia" description="Consulta la disponibilidad y agenda las salas de telepresencia.">
                <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
                    <DialogTrigger asChild><Button><PlusCircle className="mr-2 h-4 w-4" /> Nuevo Evento</Button></DialogTrigger>
                    <DialogContent><EventForm userEmail={user?.email || ''} onSave={handleSaveEvent} onCancel={() => setIsFormOpen(false)} /></DialogContent>
                </Dialog>
            </PageHeader>
            <Card>
                <CardHeader>
                    <div className="flex justify-between items-center">
                        <h2 className="text-xl font-semibold capitalize">{format(currentDate, 'MMMM yyyy', { locale: es })}</h2>
                        <div className="flex items-center gap-2">
                            <Button variant="outline" size="icon" onClick={() => changeMonth(-1)}><ChevronLeft className="h-4 w-4" /></Button>
                            <Button variant="outline" onClick={() => setCurrentDate(new Date())}>Hoy</Button>
                            <Button variant="outline" size="icon" onClick={() => changeMonth(1)}><ChevronRight className="h-4 w-4" /></Button>
                        </div>
                    </div>
                </CardHeader>
                <CardContent>
                    <div className="grid grid-cols-7 border-t border-l">
                        {weekdays.map(day => <div key={day} className="text-center font-semibold text-sm p-2 border-b border-r bg-muted">{day}</div>)}
                        {days.map(day => {
                            const isCurrentMonth = isSameMonth(day, currentDate);
                            const isToday = isSameDay(day, new Date());
                            const dayEvents = events.filter(e => isSameDay(new Date(e.start), day));
                            return (
                                <div key={day.toString()} className={cn("h-32 border-b border-r p-1 flex flex-col gap-1 overflow-y-auto", !isCurrentMonth && "bg-gray-50 text-muted-foreground")}>
                                    <span className={cn("font-medium", isToday && "bg-primary text-primary-foreground rounded-full w-6 h-6 flex items-center justify-center")}>{format(day, 'd')}</span>
                                    <div className="space-y-1">
                                        {dayEvents.map(evento => (
                                            <Dialog key={evento.id}>
                                                <DialogTrigger asChild>
                                                    <div className="p-1 rounded-md text-xs cursor-pointer truncate bg-blue-100 text-blue-800 border border-blue-200">
                                                        <p className="font-semibold truncate">{evento.title}</p>
                                                        <p className="truncate">{format(new Date(evento.start), 'HH:mm')} - {format(new Date(evento.end), 'HH:mm')}</p>
                                                    </div>
                                                </DialogTrigger>
                                                <DialogContent>
                                                    <DialogHeader>
                                                        <DialogTitle className="flex items-center gap-2"><Video className="h-5 w-5 text-primary" /> {evento.title}</DialogTitle>
                                                        <DialogDescription>Solicitado por: {evento.user}</DialogDescription>
                                                    </DialogHeader>
                                                    <div className="space-y-2 py-4 text-sm">
                                                        <p><strong>Inicio:</strong> {format(new Date(evento.start), 'PPPp', { locale: es })}</p>
                                                        <p><strong>Fin:</strong> {format(new Date(evento.end), 'PPPp', { locale: es })}</p>
                                                        <p><strong>Salas:</strong> {evento.rooms.map(r => roomLabels[r]).join(', ')}</p>
                                                        {evento.observation && <p><strong>Observación:</strong> {evento.observation}</p>}
                                                    </div>
                                                    <DialogFooter>
                                                        <Button variant="outline" onClick={() => handleDownloadIcs(evento)}><Download className="mr-2 h-4 w-4" />Descargar .ics</Button>
                                                        <DialogClose asChild><Button>Cerrar</Button></DialogClose>
                                                    </DialogFooter>
                                                </DialogContent>
                                            </Dialog>
                                        ))}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}


export default function AgendaTelepresenciaPage() {
    return (
        <AppShell>
            <AgendaTelepresenciaPageComponent />
        </AppShell>
    )
}
