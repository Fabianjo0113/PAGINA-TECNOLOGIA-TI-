
"use client"

import * as React from "react"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { DayPicker, useDayPicker, useNavigation, type Matcher } from "react-day-picker"
import { es } from 'date-fns/locale';

import { cn } from "@/lib/utils"
import { buttonVariants } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "./select"
import { format } from "date-fns"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "./tooltip";

export type CalendarProps = React.ComponentProps<typeof DayPicker> & {
  holidays?: { date: Date; name: string }[];
};


function Calendar({
  className,
  classNames,
  showOutsideDays = true,
  holidays = [],
  ...props
}: CalendarProps) {
  
  const holidayDates = holidays.map(h => h.date);
  const holidayNames = new Map(holidays.map(h => [format(h.date, 'yyyy-MM-dd'), h.name]));

  return (
    <TooltipProvider>
      <DayPicker
        locale={es}
        showOutsideDays={showOutsideDays}
        className={cn("p-3", className)}
        classNames={{
          months: "flex flex-col sm:flex-row space-y-4 sm:space-x-4 sm:space-y-0",
          month: "space-y-2",
          caption: "flex justify-center pt-1 relative items-center",
          caption_label: "text-sm font-medium",
          caption_dropdowns: "flex justify-center gap-1",
          nav: "space-x-1 flex items-center",
          nav_button: cn(
            buttonVariants({ variant: "outline" }),
            "h-7 w-7 bg-transparent p-0 opacity-50 hover:opacity-100"
          ),
          nav_button_previous: "absolute left-1",
          nav_button_next: "absolute right-1",
          table: "w-full border-collapse space-y-1",
          head_row: "flex",
          head_cell:
            "text-muted-foreground rounded-md w-8 font-normal text-[0.75rem]",
          row: "flex w-full mt-1",
          cell: "h-8 w-8 text-center text-xs p-0 relative [&:has([aria-selected].day-range-end)]:rounded-r-md [&:has([aria-selected].day-outside)]:bg-accent/50 [&:has([aria-selected])]:bg-accent first:[&:has([aria-selected])]:rounded-l-md last:[&:has([aria-selected])]:rounded-r-md focus-within:relative focus-within:z-20",
          day: cn(
            buttonVariants({ variant: "ghost" }),
            "h-8 w-8 p-0 font-normal aria-selected:opacity-100"
          ),
          day_range_end: "day-range-end",
          day_selected:
            "bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground focus:bg-primary focus:text-primary-foreground",
          day_today: "bg-accent text-accent-foreground",
          day_outside:
            "day-outside text-muted-foreground opacity-50",
          day_disabled: "text-muted-foreground opacity-50",
          day_range_middle:
            "aria-selected:bg-accent aria-selected:text-accent-foreground",
          day_hidden: "invisible",
          ...classNames,
        }}
        modifiers={{
          sunday: { dayOfWeek: [0] },
          holiday: holidayDates,
          ...props.modifiers
        }}
        modifiersClassNames={{
          sunday: 'text-red-500',
          holiday: 'text-red-500',
          ...props.modifiersClassNames
        }}
        components={{
          DayContent: (dayProps) => {
            const holidayName = holidayNames.get(format(dayProps.date, 'yyyy-MM-dd'));
            if (holidayName) {
              return (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <span className="relative flex h-full w-full items-center justify-center">
                      {dayProps.date.getDate()}
                    </span>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>{holidayName}</p>
                  </TooltipContent>
                </Tooltip>
              );
            }
            return <>{dayProps.date.getDate()}</>;
          },
          IconLeft: ({ ...props }) => <ChevronLeft className="h-4 w-4" />,
          IconRight: ({ ...props }) => <ChevronRight className="h-4 w-4" />,
          Caption: ({ ...props }) => {
            const { goToMonth, nextMonth, previousMonth, currentMonth } = useNavigation();
            const { fromYear, toYear } = useDayPicker();
          
            const handleYearChange = (value: string) => {
              const newYear = parseInt(value, 10);
              const newDate = new Date(currentMonth);
              newDate.setFullYear(newYear);
              goToMonth(newDate);
            };
          
            const handleMonthChange = (value: string) => {
              const newMonth = parseInt(value, 10);
              const newDate = new Date(currentMonth);
              newDate.setMonth(newMonth);
              goToMonth(newDate);
            };

            const years = Array.from({ length: (toYear || new Date().getFullYear() + 1) - (fromYear || 1970) + 1 }, (_, i) => (fromYear || 1970) + i);
            const months = Array.from({ length: 12 }, (_, i) => i);
          
            return (
              <div className="flex justify-between items-center px-2">
                <button onClick={() => previousMonth && goToMonth(previousMonth)} disabled={!previousMonth} className={cn(buttonVariants({ variant: 'outline' }), 'h-7 w-7 p-0')}>
                    <ChevronLeft className="h-4 w-4" />
                </button>
                <div className="flex items-center gap-1">
                    <Select value={currentMonth.getFullYear().toString()} onValueChange={handleYearChange}>
                        <SelectTrigger className="w-auto h-7 text-xs font-semibold border-none bg-transparent focus:ring-0">
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            {years.map((year) => <SelectItem key={year} value={year.toString()}>{year}</SelectItem>)}
                        </SelectContent>
                    </Select>
                    <Select value={currentMonth.getMonth().toString()} onValueChange={handleMonthChange}>
                        <SelectTrigger className="w-auto h-7 text-xs font-semibold border-none bg-transparent focus:ring-0 capitalize">
                             <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            {months.map((month) => (
                                <SelectItem key={month} value={month.toString()}>
                                    {format(new Date(currentMonth.getFullYear(), month, 1), "LLLL", { locale: es })}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>
                <button onClick={() => nextMonth && goToMonth(nextMonth)} disabled={!nextMonth} className={cn(buttonVariants({ variant: 'outline' }), 'h-7 w-7 p-0')}>
                    <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            );
          },
        }}
        {...props}
      />
    </TooltipProvider>
  )
}
Calendar.displayName = "Calendar"

export { Calendar }
