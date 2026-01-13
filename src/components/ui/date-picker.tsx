

"use client"

import * as React from "react"
import { format } from "date-fns"
import { Calendar as CalendarIcon } from "lucide-react"
import { es } from 'date-fns/locale';

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { getColombianHolidays } from "@/lib/holidays";

interface DatePickerProps {
    date: Date | undefined;
    setDate: (date: Date | undefined) => void;
    disabled?: boolean;
}

export function DatePicker({ date, setDate, disabled }: DatePickerProps) {
  const [isOpen, setIsOpen] = React.useState(false);
  const year = date ? date.getFullYear() : new Date().getFullYear();
  const holidays = React.useMemo(() => getColombianHolidays(year), [year]);

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className={cn(
            "input-redondo w-full justify-between text-left font-normal flex items-center rounded-full",
            !date && "text-muted-foreground"
          )}
          disabled={disabled}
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
          disabled={disabled}
          holidays={holidays}
        />
      </PopoverContent>
    </Popover>
  )
}

    

    