
"use client"

import * as React from "react"
import { format } from "date-fns"
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight } from "lucide-react"
import { es } from 'date-fns/locale';
import { type Matcher } from "react-day-picker";

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { buildFestivosCO } from "@/lib/calendario/festivosCO";

interface DatePickerProps {
    date: Date | undefined;
    setDate: (date: Date | undefined) => void;
    disabled?: Matcher | Matcher[] | boolean;
    isOpen?: boolean;
    setIsOpen?: (open: boolean) => void;
}

export function DatePicker({ date, setDate, disabled, isOpen: controlledIsOpen, setIsOpen: setControlledIsOpen }: DatePickerProps) {
  const [internalIsOpen, setInternalIsOpen] = React.useState(false);

  const isOpen = controlledIsOpen !== undefined ? controlledIsOpen : internalIsOpen;
  const setIsOpen = setControlledIsOpen !== undefined ? setControlledIsOpen : setInternalIsOpen;

  const [displayMonth, setDisplayMonth] = React.useState(date || new Date());

  const year = displayMonth.getFullYear();
  const holidays = React.useMemo(() => {
    const holidaysMap = buildFestivosCO(year);
    return Object.entries(holidaysMap).map(([dateStr, names]) => ({
        date: new Date(dateStr + 'T12:00:00'),
        name: names.join(', ')
    }));
  }, [year]);

  const handleMonthChange = (monthIndex: number) => {
      const newDate = new Date(displayMonth);
      newDate.setMonth(monthIndex);
      setDisplayMonth(newDate);
  };
  const handleYearChange = (year: number) => {
    const newDate = new Date(displayMonth);
    newDate.setFullYear(year);
    setDisplayMonth(newDate);
  };

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className={cn(
            "input-redondo w-full justify-between text-left font-normal flex items-center",
            !date && "text-muted-foreground"
          )}
          disabled={disabled === true}
        >
          <div className="flex items-center">
            <CalendarIcon className="mr-2 h-4 w-4" />
            {date ? format(date, "PPP", { locale: es }) : <span>Selecciona una fecha</span>}
          </div>
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0 flex">
        <Calendar
          mode="single"
          selected={date}
          onSelect={(selectedDate) => {
            setDate(selectedDate);
            setIsOpen(false);
          }}
          month={displayMonth}
          onMonthChange={setDisplayMonth}
          initialFocus
          locale={es}
          disabled={typeof disabled === 'boolean' ? disabled : disabled as Matcher | Matcher[]}
          holidays={holidays}
        />
         <div className="p-2 border-l">
          <div className="flex items-center justify-between mb-2">
            <Button variant="outline" size="icon" className="h-7 w-7" onClick={() => handleYearChange(displayMonth.getFullYear() - 1)}><ChevronLeft className="h-4 w-4" /></Button>
            <span className="font-semibold text-sm">{displayMonth.getFullYear()}</span>
            <Button variant="outline" size="icon" className="h-7 w-7" onClick={() => handleYearChange(displayMonth.getFullYear() + 1)}><ChevronRight className="h-4 w-4" /></Button>
          </div>
          <div className="grid grid-cols-3 gap-1">
            {Array.from({ length: 12 }).map((_, i) => (
              <Button
                key={i}
                variant={displayMonth.getMonth() === i ? "default" : "ghost"}
                size="sm"
                className="h-8 text-xs"
                onClick={() => handleMonthChange(i)}
              >
                {format(new Date(0, i), "MMM", { locale: es })}
              </Button>
            ))}
          </div>
           <Button variant="ghost" size="sm" className="w-full mt-2" onClick={() => setDisplayMonth(new Date())}>Hoy</Button>
        </div>
      </PopoverContent>
    </Popover>
  )
}
