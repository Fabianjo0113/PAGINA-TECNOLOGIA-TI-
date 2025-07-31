"use client";

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Calendar as CalendarIcon, PlusCircle } from "lucide-react";
import { Calendar } from "@/components/ui/calendar";
import { useState } from "react";

export default function CronogramaPage() {
  const [date, setDate] = useState<Date | undefined>(new Date());

  return (
    <div className="w-full space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">Cronograma de Mantenimiento Preventivo</h1>
        <Button>
          <PlusCircle className="mr-2 h-4 w-4" />
          Programar Mantenimiento
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Calendario de Mantenimientos</CardTitle>
          <CardDescription>
            Visualiza y gestiona los mantenimientos programados por año.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="md:col-span-2">
              <Calendar
                mode="single"
                selected={date}
                onSelect={setDate}
                className="rounded-md border"
                numberOfMonths={3}
              />
            </div>
            <div>
              <h3 className="font-semibold mb-2">Mantenimientos para {date ? date.toLocaleDateString('es-ES', { month: 'long', day: 'numeric' }) : '...'}</h3>
              <div className="space-y-2">
                 <p className="text-sm text-muted-foreground">No hay mantenimientos programados para esta fecha.</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
