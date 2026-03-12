"use client"

import * as React from "react"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { DayPicker, type Matcher } from "react-day-picker"
import { es } from 'date-fns/locale';

import { cn } from "@/lib/utils"
import { buttonVariants } from "@/components/ui/button"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "./tooltip";
import { format } from "date-fns"
import { Button } from "./button";

export type CalendarProps = React.ComponentProps<typeof DayPicker> & {
  holidays?: { date: Date; name: string }[];
};

const months_es_short = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];

function CalendarFooter({ currentMonth, onMonthChange }: { currentMonth: Date, onMonthChange: (date: Date) => void }) {
    const year = currentMonth.getFullYear();

    return (
        <div className="flex flex-col gap-1 border-l pl-4 py-3">
            {months_es_short.map((month, index) => {
                const isSelected = currentMonth.getMonth() === index;
                return (
                    <Button
                        key={month}
                        variant={isSelected ? "default" : "ghost"}
                        size="sm"
                        className={cn("text-xs h-7 w-full justify-start", isSelected && "font-bold")}
                        onClick={() => {
                            const newMonth = new Date(year, index, 1);
                            onMonthChange(newMonth);
                        }}
                    >
                        {month}
                    </Button>
                )
            })}
        </div>
    );
}

function Calendar({
  className,
  classNames,
  showOutsideDays = true,
  holidays = [],
  month,
  onMonthChange,
  ...props
}: CalendarProps) {
  
  const holidayDates = holidays.map(h => h.date);
  const holidayNames = new Map(holidays.map(h => [format(h.date, 'yyyy-MM-dd'), h.name]));

  return (
    <TooltipProvider>
      <div className="flex">
        <DayPicker
          locale={es}
          showOutsideDays={showOutsideDays}
          weekStartsOn={1} // Lunes como primer día de la semana
          className={cn("p-3", className)}
          classNames={{
            months: "flex flex-col sm:flex-row space-y-4 sm:space-x-4 sm:space-y-0",
            month: "space-y-4",
            caption: "flex justify-center pt-1 relative items-center",
            caption_label: "text-sm font-medium",
            nav: "space-x-1 flex items-center",
            nav_button: cn(
              buttonVariants({ variant: "outline" }),
              "h-7 w-7 bg-transparent p-0 opacity-50 hover:opacity-100"
            ),
            nav_button_previous: "absolute left-1",
            nav_button_next: "absolute right-1",
            table: "w-full min-w-0 border-collapse space-y-1",
            head_row: "flex w-full mt-2",
            head_cell:
              "text-muted-foreground rounded-md w-9 font-normal text-[0.8rem]",
            row: "flex w-full mt-2",
            cell: "h-9 w-9 text-center text-sm p-0 relative [&:has([aria-selected])]:bg-accent first:[&:has([aria-selected])]:rounded-l-md last:[&:has([aria-selected])]:rounded-r-md focus-within:relative focus-within:z-20",
            day: cn(
              buttonVariants({ variant: "ghost" }),
              "h-9 w-9 p-0 font-normal aria-selected:opacity-100 rounded-full"
            ),
            day_selected:
              "bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground focus:bg-primary focus:text-primary-foreground",
            day_today: "bg-accent text-accent-foreground",
            day_outside: "text-muted-foreground opacity-50",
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
            holiday: 'text-red-500 font-bold',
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
          }}
          month={month}
          onMonthChange={onMonthChange}
          captionLayout="dropdown-nav"
          fromYear={new Date().getFullYear() - 80}
          toYear={new Date().getFullYear() + 5}
          {...props}
        />
         {onMonthChange && month && <CalendarFooter currentMonth={month} onMonthChange={onMonthChange} />}
      </div>
    </TooltipProvider>
  )
}
Calendar.displayName = "Calendar"

export { Calendar }
