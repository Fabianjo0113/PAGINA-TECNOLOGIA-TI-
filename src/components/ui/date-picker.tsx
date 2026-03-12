"use client"

import * as React from "react"
import { format } from "date-fns"
import { Calendar as CalendarIcon } from "lucide-react"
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
  const [month, setMonth] = React.useState(date || new Date());

  const isOpen = controlledIsOpen !== undefined ? controlledIsOpen : internalIsOpen;
  const setIsOpen = setControlledIsOpen !== undefined ? setControlledIsOpen : setInternalIsOpen;
  
  const currentYear = month ? month.getFullYear() : new Date().getFullYear();
  const holidays = React.useMemo(() => {
    const holidaysMap = buildFestivosCO(currentYear);
    return Object.entries(holidaysMap).map(([dateStr, names]) => ({
        date: new Date(dateStr + 'T12:00:00'),
        name: names.join(', ')
    }));
  }, [currentYear]);

  React.useEffect(() => {
    if (date && !isOpen) {
        setMonth(date);
    }
  }, [date, isOpen]);

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className={cn(
            "input-redondo w-full justify-start text-left font-normal flex items-center",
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
      <PopoverContent className="w-auto p-0">
        <Calendar
          mode="single"
          selected={date}
          onSelect={(selectedDate) => {
            setDate(selectedDate);
            if(selectedDate) setMonth(selectedDate);
            setIsOpen(false);
          }}
          month={month}
          onMonthChange={setMonth}
          initialFocus
          locale={es}
          disabled={disabled as Matcher | Matcher[] | undefined}
          holidays={holidays}
          captionLayout="dropdown-nav"
          fromYear={new Date().getFullYear() - 80}
          toYear={new Date().getFullYear() + 5}
        />
      </PopoverContent>
    </Popover>
  )
}
