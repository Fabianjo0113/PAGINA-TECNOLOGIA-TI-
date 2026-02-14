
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

  const isOpen = controlledIsOpen !== undefined ? controlledIsOpen : internalIsOpen;
  const setIsOpen = setControlledIsOpen !== undefined ? setControlledIsOpen : setInternalIsOpen;

  const year = date ? date.getFullYear() : new Date().getFullYear();
  const holidays = React.useMemo(() => {
    const holidaysMap = buildFestivosCO(year);
    return Object.entries(holidaysMap).map(([dateStr, names]) => ({
        // Ensure date is parsed correctly, assuming local timezone for the date string
        date: new Date(dateStr + 'T12:00:00'),
        name: names.join(', ')
    }));
  }, [year]);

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
      <PopoverContent className="w-auto p-0">
        <Calendar
          mode="single"
          selected={date}
          onSelect={(selectedDate) => {
            setDate(selectedDate);
            setIsOpen(false);
          }}
          initialFocus
          defaultMonth={date}
          locale={es}
          disabled={typeof disabled === 'boolean' ? disabled : disabled as Matcher | Matcher[]}
          holidays={holidays}
        />
      </PopoverContent>
    </Popover>
  )
}
