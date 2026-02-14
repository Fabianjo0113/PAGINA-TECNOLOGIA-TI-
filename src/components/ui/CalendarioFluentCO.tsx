
"use client";
import * as React from "react";
import { format } from "date-fns";
import { es } from 'date-fns/locale';
import { Calendar as CalendarIcon } from "lucide-react";
import type { Matcher } from "react-day-picker";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { buildFestivosCO } from "@/lib/calendario/festivosCO";

type Props = {
  value?: Date | null;
  onChange?: (d: Date | null) => void;
  label?: string;
  placeholder?: string;
  minDate?: Date;
  maxDate?: Date;
  disabled?: boolean;
};

export default function CalendarioFluentCO({
  value,
  onChange,
  label,
  placeholder = "Selecciona una fecha",
  minDate,
  maxDate,
  disabled,
}: Props) {
  const [isOpen, setIsOpen] = React.useState(false);
  const [displayMonth, setDisplayMonth] = React.useState(value || new Date());
  
  const year = displayMonth.getFullYear();
  const holidays = React.useMemo(() => {
    const holidaysMap = buildFestivosCO(year);
    return Object.entries(holidaysMap).map(([dateStr, names]) => ({
        date: new Date(dateStr + 'T12:00:00'), // Use noon to avoid timezone issues
        name: names.join(', ')
    }));
  }, [year]);
  
  const handleSelectDate = (date: Date | undefined) => {
    onChange?.(date || null);
    setIsOpen(false);
  }

  const disabledMatchers: Matcher[] = [];
  if (minDate) disabledMatchers.push({ before: minDate });
  if (maxDate) disabledMatchers.push({ after: maxDate });

  return (
    <div className="w-full">
      {label && <label className="text-xs font-semibold text-gray-600 block mb-1">{label}</label>}
      <Popover open={isOpen} onOpenChange={setIsOpen}>
        <PopoverTrigger asChild>
          <Button
            variant={"outline"}
            className={cn(
              "w-full justify-start text-left font-normal h-11 rounded-xl",
              !value && "text-muted-foreground"
            )}
            disabled={disabled}
          >
            <CalendarIcon className="mr-2 h-4 w-4" />
            {value ? format(new Date(value), "PPP", { locale: es }) : <span>{placeholder}</span>}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0">
          <Calendar
            mode="single"
            selected={value ? new Date(value) : undefined}
            onSelect={handleSelectDate}
            month={displayMonth}
            onMonthChange={setDisplayMonth}
            initialFocus
            locale={es}
            disabled={disabledMatchers}
            holidays={holidays}
          />
        </PopoverContent>
      </Popover>
    </div>
  );
}
