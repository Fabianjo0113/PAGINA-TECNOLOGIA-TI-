
"use client";

import { useState, useEffect, useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";

export function WeeklyPlanner() {
    const [week, setWeek] = useState('');
    const [calendarDays, setCalendarDays] = useState<any[]>([]);

    const getWeekNumber = (d: Date) => {
        d = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
        d.setUTCDate(d.getUTCDate() + 4 - (d.getUTCDay() || 7));
        const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
        const weekNo = Math.ceil((((d.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
        return [d.getUTCFullYear(), weekNo];
    }
    
    useEffect(() => {
        const now = new Date();
        const [year, weekNo] = getWeekNumber(now);
        setWeek(`${year}-W${String(weekNo).padStart(2, '0')}`);
    }, []);

    useEffect(() => {
        if (!week) return;

        const [year, weekNo] = week.split('-W').map(Number);
        const simple = new Date(year, 0, 1 + (weekNo - 1) * 7);
        const dayOfWeek = simple.getDay();
        const weekStart = new Date(simple.setDate(simple.getDate() - dayOfWeek + (dayOfWeek === 0 ? -6 : 1)));

        const days = Array.from({ length: 7 }).map((_, i) => {
            const date = new Date(weekStart);
            date.setDate(date.getDate() + i);
            return {
                date: date.toISOString().slice(0, 10),
                dayName: date.toLocaleDateString('es-CO', { weekday: 'short' }),
                tasks: [], // Placeholder for actual tasks
            };
        });
        setCalendarDays(days);
    }, [week]);

    return (
        <Card>
            <CardHeader>
                <CardTitle>🗓️ Planeador Semanal</CardTitle>
            </CardHeader>
            <CardContent>
                <div className="grid grid-cols-2 gap-4">
                    <div>
                        <label className="text-xs text-muted-foreground">Semana</label>
                        <Input type="week" value={week} onChange={(e) => setWeek(e.target.value)} />
                    </div>
                    <div>
                        <label className="text-xs text-muted-foreground">Equipo / Grupo</label>
                        <Select>
                            <SelectTrigger>
                                <SelectValue placeholder="Todos" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="Todos">Todos</SelectItem>
                                <SelectItem value="Auxiliares TI">Auxiliares TI</SelectItem>
                                <SelectItem value="Técnicos">Técnicos</SelectItem>
                                <SelectItem value="Mixto">Mixto</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                </div>
                <Separator className="my-4" />
                <div className="grid grid-cols-1 sm:grid-cols-7 gap-2">
                    {calendarDays.map((day, index) => (
                        <div key={index} className="p-2 border rounded-lg bg-muted/30 min-h-[100px]">
                            <div className="text-xs font-semibold text-muted-foreground">{day.dayName} {new Date(day.date).getDate()}</div>
                            {day.tasks.length > 0 ? (
                                day.tasks.map((task: any, i: number) => <div key={i} className="text-xs p-1 bg-primary/10 rounded mt-1">{task.title}</div>)
                            ) : (
                                <div className="text-xs text-muted-foreground italic mt-1">Sin tareas</div>
                            )}
                        </div>
                    ))}
                </div>
            </CardContent>
        </Card>
    );
}

