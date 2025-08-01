
"use client";

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Calendar as CalendarIcon, PlusCircle, Loader2 } from "lucide-react";
import { Calendar as CalendarComponent } from "@/components/ui/calendar";
import { useState, useEffect, useMemo } from "react";
import { Dialog, DialogTrigger, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { MantenimientoProgramadoSchema, type MantenimientoProgramadoData } from "@/lib/schema";
import { saveMantenimientoProgramado, getMantenimientosProgramados } from "@/app/actions";
import { useToast } from "@/hooks/use-toast";
import { format, isSameDay } from "date-fns";
import { es } from "date-fns/locale";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";


export default function CronogramaPage() {
  const [date, setDate] = useState<Date | undefined>(new Date());
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [events, setEvents] = useState<(MantenimientoProgramadoData & { id: string })[]>([]);
  const { toast } = useToast();

  const form = useForm<MantenimientoProgramadoData>({
    resolver: zodResolver(MantenimientoProgramadoSchema),
    defaultValues: {
      title: "",
      date: new Date(),
    },
  });

  const { formState: { isSubmitting }, handleSubmit, reset, control } = form;

  const fetchEvents = async () => {
    const fetchedEvents = await getMantenimientosProgramados();
    setEvents(fetchedEvents);
  };

  useEffect(() => {
    fetchEvents();
  }, []);

  const onSubmit = async (data: MantenimientoProgramadoData) => {
    const result = await saveMantenimientoProgramado(data);
    if (result.success) {
      toast({
        title: "Éxito",
        description: "El mantenimiento ha sido programado correctamente.",
      });
      setIsDialogOpen(false);
      reset();
      fetchEvents(); // Refresh events after saving
    } else {
      toast({
        title: "Error",
        description: result.error || "No se pudo programar el mantenimiento.",
        variant: "destructive",
      });
    }
  };

  const todaysEvents = useMemo(() => 
    events.filter(event => isSameDay(new Date(event.date), date || new Date()))
  , [events, date]);

  const scheduledDays = useMemo(() => 
    events.map(event => new Date(event.date))
  , [events]);

  return (
    <div className="w-full space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">Cronograma de Mantenimiento Preventivo</h1>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={() => reset({ title: "", date: date || new Date() })}>
              <PlusCircle className="mr-2 h-4 w-4" />
              Programar Mantenimiento
            </Button>
          </DialogTrigger>
          <DialogContent>
            <form onSubmit={handleSubmit(onSubmit)}>
              <DialogHeader>
                <DialogTitle>Programar Nuevo Mantenimiento</DialogTitle>
                <DialogDescription>
                  Rellena los detalles para agendar un nuevo mantenimiento preventivo.
                </DialogDescription>
              </DialogHeader>
              <div className="grid gap-4 py-4">
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label htmlFor="title" className="text-right">
                    Título
                  </Label>
                  <Controller
                    control={control}
                    name="title"
                    render={({ field }) => (
                      <Input id="title" {...field} placeholder="Ej: Mantenimiento Sede Ronda Real" className="col-span-3" />
                    )}
                  />
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label htmlFor="date" className="text-right">
                    Fecha
                  </Label>
                  <Controller
                    control={control}
                    name="date"
                    render={({ field }) => (
                       <Popover>
                        <PopoverTrigger asChild>
                          <Button variant="outline" className={cn("col-span-3 font-normal", !field.value && "text-muted-foreground")}>
                             <CalendarIcon className="mr-2 h-4 w-4" />
                             {field.value ? format(field.value, "PPP", { locale: es }) : <span>Seleccionar fecha</span>}
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0">
                           <CalendarComponent
                              mode="single"
                              selected={field.value}
                              onSelect={(d) => field.onChange(d)}
                              initialFocus
                              locale={es}
                              fromYear={2015}
                              toYear={2040}
                              captionLayout="dropdown-nav"
                           />
                        </PopoverContent>
                       </Popover>
                    )}
                  />
                </div>
              </div>
              <DialogFooter>
                <Button type="submit" disabled={isSubmitting}>
                  {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Guardar
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Calendario Anual de Mantenimientos</CardTitle>
          <CardDescription>
            Visualiza y gestiona los mantenimientos programados. Los días con eventos están resaltados.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
            <div className="xl:col-span-2 flex justify-center border rounded-md p-4">
              <CalendarComponent
                mode="single"
                selected={date}
                onSelect={setDate}
                className="w-full max-w-md"
                modifiers={{ scheduled: scheduledDays }}
                modifiersClassNames={{ scheduled: 'bg-primary/20 rounded-full' }}
                locale={es}
                fromYear={2015}
                toYear={2040}
                captionLayout="dropdown-nav"
              />
            </div>
            <div className="xl:col-span-1">
              <h3 className="font-semibold mb-4 text-center xl:text-left">
                Mantenimientos para {date ? format(date, "PPP", { locale: es }) : '...'}
              </h3>
              <div className="space-y-2 border rounded-lg p-3 min-h-[150px] bg-muted/50">
                 {todaysEvents.length > 0 ? (
                    todaysEvents.map(event => (
                      <div key={event.id} className="text-sm p-2 bg-background rounded-md shadow-sm">
                        {event.title}
                      </div>
                    ))
                 ) : (
                    <p className="text-sm text-muted-foreground text-center pt-10">No hay mantenimientos programados para esta fecha.</p>
                 )}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
