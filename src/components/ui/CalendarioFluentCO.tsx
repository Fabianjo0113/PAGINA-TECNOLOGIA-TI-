"use client";
import * as React from "react";
import { createPortal } from "react-dom";
import { format } from "date-fns";
import { es } from 'date-fns/locale';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight } from "lucide-react";
import type { Matcher } from "react-day-picker";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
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
  const [open, setOpen] = React.useState(false);
  const [displayMonth, setDisplayMonth] = React.useState(value || new Date());
  const triggerRef = React.useRef<HTMLButtonElement>(null);
  const popupRef = React.useRef<HTMLDivElement>(null);
  const [position, setPosition] = React.useState({ top: 0, left: 0 });

  React.useEffect(() => {
    if (open && triggerRef.current) {
      const rect = triggerRef.current.getBoundingClientRect();
      setPosition({
        top: rect.bottom, // Position below the trigger
        left: rect.left,
      });
    }
  }, [open]);

  React.useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        popupRef.current &&
        !popupRef.current.contains(event.target as Node) &&
        triggerRef.current &&
        !triggerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };
    if (open) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [open]);

  const year = displayMonth.getFullYear();
  const holidays = React.useMemo(() => {
    const holidaysMap = buildFestivosCO(year);
    return Object.entries(holidaysMap).map(([dateStr, names]) => ({
      date: new Date(dateStr + 'T12:00:00'),
      name: names.join(', ')
    }));
  }, [year]);

  const handleSelectDate = (date: Date | undefined) => {
    onChange?.(date || null);
    setOpen(false);
  };

  const handleMonthChange = (monthIndex: number) => {
    setDisplayMonth(new Date(displayMonth.getFullYear(), monthIndex, 1));
  };
  const handleYearChange = (year: number) => {
    setDisplayMonth(new Date(year, displayMonth.getMonth(), 1));
  };
  
  const disabledMatchers: Matcher[] = [];
  if (minDate) disabledMatchers.push({ before: minDate });
  if (maxDate) disabledMatchers.push({ after: maxDate });
  
  const styles = {
    popup: {
      position: "fixed",
      top: position.top,
      left: position.left,
      background: "#fff",
      border: "1px solid #cbd5e1",
      borderRadius: 12,
      boxShadow: "0 8px 28px rgba(0,0,0,.15)",
      zIndex: 50,
    } as React.CSSProperties,
    cal: {
      display: "grid",
      gridTemplateColumns: "1fr 220px",
      gap: 16,
      padding: 16,
    } as React.CSSProperties,
  };

  return (
    <>
      {label && <label className="text-xs font-semibold text-gray-600 block mb-1">{label}</label>}
      <Button
        ref={triggerRef}
        type="button"
        variant={"outline"}
        className={cn(
          "w-full justify-start text-left font-normal h-11 rounded-xl",
          !value && "text-muted-foreground"
        )}
        onClick={() => setOpen(!open)}
        disabled={disabled}
      >
        <CalendarIcon className="mr-2 h-4 w-4" />
        {value ? format(new Date(value), "PPP", { locale: es }) : <span>{placeholder}</span>}
      </Button>

      {open && createPortal(
        <div ref={popupRef} className="fluent-cal-popup" style={styles.popup}>
          <div className="fluent-cal-grid" style={styles.cal}>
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
              <Button variant="ghost" size="sm" className="w-full mt-2" onClick={() => { setDisplayMonth(new Date()); onChange?.(new Date()); setOpen(false); }}>Hoy</Button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </>
  );
}
