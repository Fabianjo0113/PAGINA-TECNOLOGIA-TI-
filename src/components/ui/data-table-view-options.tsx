
"use client"

import { type Table } from "@tanstack/react-table"
import { Checkbox } from "@/components/ui/checkbox"
import { Label } from "@/components/ui/label"
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area"

interface DataTableViewOptionsProps<TData> {
  table: Table<TData>
  columnNames?: Record<string, string>;
}

export function DataTableViewOptions<TData>({
  table,
  columnNames = {},
}: DataTableViewOptionsProps<TData>) {
  return (
    <div className="w-full">
        <ScrollArea className="w-full whitespace-nowrap rounded-md">
            <div className="flex items-center gap-2 p-1">
            {table
            .getAllColumns()
            .filter(
                (column) =>
                typeof column.accessorFn !== "undefined" && column.getCanHide()
            )
            .map((column) => {
                const displayName = columnNames[column.id] || column.id;
                return (
                <Label
                    key={column.id}
                    className="flex items-center gap-1.5 cursor-pointer select-none rounded-full border bg-background px-3 py-1.5 text-xs font-medium transition-colors hover:bg-muted/50 data-[state=checked]:bg-primary/10 data-[state=checked]:text-primary data-[state=checked]:border-primary"
                    data-state={column.getIsVisible() ? "checked" : "unchecked"}
                >
                    <Checkbox
                        className="h-3.5 w-3.5"
                        checked={column.getIsVisible()}
                        onCheckedChange={(value) => column.toggleVisibility(!!value)}
                        aria-label={`Toggle column ${displayName}`}
                    />
                    {displayName}
                </Label>
                )
            })}
            </div>
            <ScrollBar orientation="horizontal" />
        </ScrollArea>
    </div>
  )
}
